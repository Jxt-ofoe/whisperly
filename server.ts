import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@libsql/client";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Turso Client
const isRemote = !!process.env.TURSO_DATABASE_URL && process.env.TURSO_DATABASE_URL.startsWith("libsql://");
console.log(`Using ${isRemote ? "remote" : "local"} database: ${process.env.TURSO_DATABASE_URL || "file:local.db"}`);

const turso = createClient({
  url: process.env.TURSO_DATABASE_URL || "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// Initialize DB
async function initDB() {
  console.log("Initializing database...");
  try {
    await turso.execute(`
      CREATE TABLE IF NOT EXISTS confessions (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        category TEXT NOT NULL,
        mood TEXT,
        createdAt INTEGER NOT NULL,
        likes INTEGER DEFAULT 0,
        funny INTEGER DEFAULT 0,
        shock INTEGER DEFAULT 0,
        reportCount INTEGER DEFAULT 0,
        isHidden INTEGER DEFAULT 0,
        authorId TEXT NOT NULL
      )
    `);

    await turso.execute(`
      CREATE TABLE IF NOT EXISTS reactions (
        id TEXT PRIMARY KEY,
        confessionId TEXT NOT NULL,
        userId TEXT NOT NULL,
        type TEXT NOT NULL,
        UNIQUE(confessionId, userId)
      )
    `);

    await turso.execute(`
      CREATE TABLE IF NOT EXISTS replies (
        id TEXT PRIMARY KEY,
        confessionId TEXT NOT NULL,
        text TEXT NOT NULL,
        authorId TEXT NOT NULL,
        createdAt INTEGER NOT NULL
      )
    `);
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
}

const EXPIRATION_TIME = 24 * 60 * 60 * 1000; // 24 hours

// API Routes
app.get("/api/confessions", async (req, res) => {
  const userId = req.query.userId as string;
  const now = Date.now();
  const cutoff = now - EXPIRATION_TIME;

  try {
    const result = await turso.execute({
      sql: "SELECT * FROM confessions WHERE isHidden = 0 AND createdAt > ? ORDER BY createdAt DESC",
      args: [cutoff],
    });
    
    let userReactions: Record<string, string> = {};
    if (userId) {
      const reactionsResult = await turso.execute({
        sql: "SELECT confessionId, type FROM reactions WHERE userId = ?",
        args: [userId],
      });
      reactionsResult.rows.forEach(row => {
        userReactions[row.confessionId as string] = row.type as string;
      });
    }

    // Get reaction counts
    const reactionCountsResult = await turso.execute({
      sql: "SELECT confessionId, type, COUNT(*) as count FROM reactions GROUP BY confessionId, type",
      args: [],
    });
    const reactionCounts: Record<string, Record<string, number>> = {};
    reactionCountsResult.rows.forEach(row => {
      const cid = row.confessionId as string;
      if (!reactionCounts[cid]) reactionCounts[cid] = {};
      reactionCounts[cid][row.type as string] = Number(row.count);
    });

    // Get reply counts
    const replyCountsResult = await turso.execute({
      sql: "SELECT confessionId, COUNT(*) as count FROM replies GROUP BY confessionId",
      args: [],
    });
    const replyCounts: Record<string, number> = {};
    replyCountsResult.rows.forEach(row => {
      replyCounts[row.confessionId as string] = Number(row.count);
    });

    // Map to frontend format
    const confessions = result.rows.map(row => ({
      id: row.id,
      text: row.text,
      category: row.category,
      mood: row.mood,
      createdAt: row.createdAt,
      reactions: reactionCounts[row.id as string] || {},
      userReaction: userReactions[row.id as string] || null,
      replyCount: replyCounts[row.id as string] || 0,
      reportCount: row.reportCount,
      isHidden: row.isHidden === 1,
      authorId: row.authorId
    }));
    
    res.json(confessions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch confessions" });
  }
});

app.get("/api/confessions/:id", async (req, res) => {
  const { id } = req.params;
  const userId = req.query.userId as string;

  try {
    const result = await turso.execute({
      sql: "SELECT * FROM confessions WHERE id = ?",
      args: [id],
    });

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Confession not found" });
    }

    const row = result.rows[0];
    
    // Get user reaction
    let userReaction = null;
    if (userId) {
      const reactionResult = await turso.execute({
        sql: "SELECT type FROM reactions WHERE confessionId = ? AND userId = ?",
        args: [id, userId],
      });
      if (reactionResult.rows.length > 0) {
        userReaction = reactionResult.rows[0].type;
      }
    }

    // Get reaction counts
    const reactionCountsResult = await turso.execute({
      sql: "SELECT type, COUNT(*) as count FROM reactions WHERE confessionId = ? GROUP BY type",
      args: [id],
    });
    const reactionCounts: Record<string, number> = {};
    reactionCountsResult.rows.forEach(row => {
      reactionCounts[row.type as string] = Number(row.count);
    });

    // Get replies
    const repliesResult = await turso.execute({
      sql: "SELECT * FROM replies WHERE confessionId = ? ORDER BY createdAt ASC",
      args: [id],
    });

    const confession = {
      id: row.id,
      text: row.text,
      category: row.category,
      mood: row.mood,
      createdAt: row.createdAt,
      reactions: reactionCounts,
      userReaction,
      replies: repliesResult.rows.map(r => ({
        id: r.id,
        text: r.text,
        authorId: r.authorId,
        createdAt: r.createdAt
      })),
      reportCount: row.reportCount,
      isHidden: row.isHidden === 1,
      authorId: row.authorId
    };

    res.json(confession);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch confession detail" });
  }
});

app.post("/api/confessions/:id/replies", async (req, res) => {
  const { id } = req.params;
  const { text, authorId } = req.body;
  const replyId = Math.random().toString(36).substring(2, 15);
  const createdAt = Date.now();

  try {
    await turso.execute({
      sql: "INSERT INTO replies (id, confessionId, text, authorId, createdAt) VALUES (?, ?, ?, ?, ?)",
      args: [replyId, id, text, authorId, createdAt],
    });
    res.json({ id: replyId, success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to post reply" });
  }
});

app.post("/api/confessions", async (req, res) => {
  const { text, category, mood, authorId } = req.body;
  const id = Math.random().toString(36).substring(2, 15);
  const createdAt = Date.now();

  try {
    await turso.execute({
      sql: "INSERT INTO confessions (id, text, category, mood, createdAt, authorId) VALUES (?, ?, ?, ?, ?, ?)",
      args: [id, text, category, mood, createdAt, authorId],
    });
    res.json({ id, success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to create confession" });
  }
});

app.post("/api/confessions/:id/react", async (req, res) => {
  const { id } = req.params;
  const { type, userId } = req.body; // Any emoji or string
  
  if (!userId) return res.status(400).json({ error: "userId is required" });
  if (!type) return res.status(400).json({ error: "type is required" });

  try {
    // Check if user already reacted
    const existing = await turso.execute({
      sql: "SELECT type FROM reactions WHERE confessionId = ? AND userId = ?",
      args: [id, userId],
    });

    if (existing.rows.length > 0) {
      const oldType = existing.rows[0].type as string;
      if (oldType === type) {
        // Toggle off if same type
        await turso.execute({
          sql: "DELETE FROM reactions WHERE confessionId = ? AND userId = ?",
          args: [id, userId],
        });
        return res.json({ success: true, action: 'removed' });
      } else {
        // Change reaction type
        await turso.execute({
          sql: "UPDATE reactions SET type = ? WHERE confessionId = ? AND userId = ?",
          args: [type, id, userId],
        });
        return res.json({ success: true, action: 'changed' });
      }
    }

    // New reaction
    const reactionId = Math.random().toString(36).substring(2, 15);
    await turso.execute({
      sql: "INSERT INTO reactions (id, confessionId, userId, type) VALUES (?, ?, ?, ?)",
      args: [reactionId, id, userId, type],
    });
    res.json({ success: true, action: 'added' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to react" });
  }
});

app.post("/api/confessions/:id/report", async (req, res) => {
  const { id } = req.params;

  try {
    await turso.execute({
      sql: "UPDATE confessions SET reportCount = reportCount + 1 WHERE id = ?",
      args: [id],
    });
    
    // Auto-hide if reports >= 5
    await turso.execute({
      sql: "UPDATE confessions SET isHidden = 1 WHERE id = ? AND reportCount >= 5",
      args: [id],
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to report" });
  }
});

// Admin Routes
app.get("/api/admin/confessions", async (req, res) => {
  const secret = req.headers["x-admin-secret"];
  if (secret !== (process.env.ADMIN_SECRET || "whisper-admin-123")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const result = await turso.execute("SELECT * FROM confessions ORDER BY createdAt DESC");
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch admin confessions" });
  }
});

app.post("/api/admin/confessions/:id/delete", async (req, res) => {
  const secret = req.headers["x-admin-secret"];
  if (secret !== (process.env.ADMIN_SECRET || "whisper-admin-123")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { id } = req.params;
  try {
    await turso.execute({
      sql: "DELETE FROM confessions WHERE id = ?",
      args: [id],
    });
    await turso.execute({
      sql: "DELETE FROM reactions WHERE confessionId = ?",
      args: [id],
    });
    await turso.execute({
      sql: "DELETE FROM replies WHERE confessionId = ?",
      args: [id],
    });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete confession" });
  }
});

app.post("/api/admin/confessions/:id/toggle-hide", async (req, res) => {
  const secret = req.headers["x-admin-secret"];
  if (secret !== (process.env.ADMIN_SECRET || "whisper-admin-123")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { id } = req.params;
  try {
    const current = await turso.execute({
      sql: "SELECT isHidden FROM confessions WHERE id = ?",
      args: [id],
    });
    if (current.rows.length === 0) return res.status(404).json({ error: "Not found" });
    
    const newHidden = current.rows[0].isHidden === 1 ? 0 : 1;
    await turso.execute({
      sql: "UPDATE confessions SET isHidden = ? WHERE id = ?",
      args: [newHidden, id],
    });
    res.json({ success: true, isHidden: newHidden === 1 });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to toggle hide" });
  }
});

// Catch-all for API routes to prevent falling through to Vite/HTML
app.all("/api/*", (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.url}` });
});

async function startServer() {
  try {
    await initDB();
  } catch (error) {
    console.error("Failed to start server due to DB error:", error);
    process.exit(1);
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
