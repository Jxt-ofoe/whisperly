import React, { useEffect, useState } from 'react';
import { Plus, TrendingUp, Clock, Ghost, Shield } from 'lucide-react';
import { Confession, Category, Mood } from './types';
import { ConfessionCard } from './components/ConfessionCard';
import { ConfessionDetail } from './components/ConfessionDetail';
import { CreateConfessionModal } from './components/CreateConfessionModal';
import { ReportModal } from './components/ReportModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminDashboard } from './components/AdminDashboard';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [sortBy, setSortBy] = useState<'Latest' | 'Trending'>('Latest');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [selectedConfessionId, setSelectedConfessionId] = useState<string | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [logoClicks, setLogoClicks] = useState(0);

  const COOLDOWN_MS = 60000; // 60 seconds

  // Cooldown timer
  useEffect(() => {
    if (cooldownRemaining > 0) {
      const timer = setTimeout(() => setCooldownRemaining(prev => Math.max(0, prev - 1000)), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldownRemaining]);

  // Auth (Local Anonymous ID)
  useEffect(() => {
    let id = localStorage.getItem('whisperly_user_id');
    if (!id) {
      id = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('whisperly_user_id', id);
    }
    setUserId(id);

    // Initial cooldown check
    const lastPost = localStorage.getItem('whisperly_last_post');
    if (lastPost) {
      const elapsed = Date.now() - parseInt(lastPost);
      if (elapsed < COOLDOWN_MS) {
        setCooldownRemaining(COOLDOWN_MS - elapsed);
      }
    }

    setIsLoading(false);
  }, []);

  // Fetch Confessions
  const fetchConfessions = async () => {
    if (!userId) return;
    try {
      const res = await fetch(`/api/confessions?userId=${userId}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch: ${res.status}`);
      }
      const data = await res.json();
      setConfessions(data);
    } catch (error: any) {
      console.error('Fetch confessions error:', error);
      // Don't show alert for polling errors to avoid spamming
    }
  };

  useEffect(() => {
    if (userId) {
      fetchConfessions();
      // Poll for updates since we lost real-time Firestore
      const interval = setInterval(fetchConfessions, 5000);
      return () => clearInterval(interval);
    }
  }, [userId]);

  const sortedConfessions = React.useMemo(() => {
    if (sortBy === 'Latest') {
      return [...confessions].sort((a, b) => b.createdAt - a.createdAt);
    } else {
      return [...confessions].sort((a, b) => {
        const aTotal = Object.values(a.reactions).reduce((acc, val) => acc + val, 0);
        const bTotal = Object.values(b.reactions).reduce((acc, val) => acc + val, 0);
        return bTotal - aTotal;
      });
    }
  }, [confessions, sortBy]);

  const handleCreate = async (text: string, category: Category, mood: Mood) => {
    if (!userId) return;

    // Check cooldown
    if (cooldownRemaining > 0) {
      alert(`Please wait ${Math.ceil(cooldownRemaining / 1000)}s before posting again.`);
      return;
    }

    // Basic moderation filter
    const bannedWords = ['offensive', 'badword', 'spam'];
    const containsBanned = bannedWords.some(word => text.toLowerCase().includes(word));
    if (containsBanned) {
      alert("Your confession contains words that are not allowed. Please keep it safe!");
      return;
    }

    try {
      const res = await fetch('/api/confessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, category, mood, authorId: userId }),
      });
      if (res.ok) {
        localStorage.setItem('whisperly_last_post', Date.now().toString());
        setCooldownRemaining(COOLDOWN_MS);
        fetchConfessions();
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || `Failed to create confession: ${res.status}`);
      }
    } catch (error: any) {
      console.error('Create confession error:', error);
      alert('Network error while creating confession');
    }
  };

  const handleReact = async (id: string, type: string) => {
    if (!userId) return;
    try {
      const res = await fetch(`/api/confessions/${id}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, userId }),
      });
      if (res.ok) {
        fetchConfessions();
      } else {
        const errorData = await res.json().catch(() => ({}));
        console.error('React error:', errorData.error || res.status);
      }
    } catch (error: any) {
      console.error('React network error:', error);
    }
  };

  const handleReport = async (reason: string) => {
    if (!userId || !reportPostId) return;
    try {
      const res = await fetch(`/api/confessions/${reportPostId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        fetchConfessions();
        alert('Report submitted. Thank you for keeping Whisperly safe.');
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || `Failed to report: ${res.status}`);
      }
    } catch (error: any) {
      console.error('Report error:', error);
      alert('Network error while reporting');
    }
  };

  const handleLogoClick = () => {
    const newClicks = logoClicks + 1;
    setLogoClicks(newClicks);
    if (newClicks >= 5) {
      setIsAdminOpen(true);
      setLogoClicks(0);
    }
    // Reset clicks after 2 seconds of inactivity
    setTimeout(() => setLogoClicks(0), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-purple-600/20 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white selection:bg-purple-500/30">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0f0f0f]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer select-none active:scale-95 transition-transform"
            onClick={handleLogoClick}
          >
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-purple-600/20">
              <Ghost size={20} className="text-white" />
            </div>
            <h1 className="text-xl font-black tracking-tight">Whisperly</h1>
          </div>
          
          <div className="flex bg-white/5 p-1 rounded-full border border-white/5">
            <button
              onClick={() => setSortBy('Latest')}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                sortBy === 'Latest' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60"
              )}
            >
              <Clock size={14} />
              Latest
            </button>
            <button
              onClick={() => setSortBy('Trending')}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5",
                sortBy === 'Trending' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60"
              )}
            >
              <TrendingUp size={14} />
              Trending
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-6 pb-32">
        <AnimatePresence mode="wait">
          {isAdminOpen ? (
            <AdminDashboard
              key="admin"
              onBack={() => setIsAdminOpen(false)}
            />
          ) : selectedConfessionId && userId ? (
            <ConfessionDetail
              key="detail"
              confessionId={selectedConfessionId}
              userId={userId}
              onBack={() => setSelectedConfessionId(null)}
              onReact={handleReact}
              onReport={(id) => setReportPostId(id)}
            />
          ) : (
            <motion.div
              key="feed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <AnimatePresence mode="popLayout">
                {sortedConfessions.length > 0 ? (
                  sortedConfessions.map((confession) => (
                    <ConfessionCard
                      key={confession.id}
                      confession={confession}
                      onReact={handleReact}
                      onReport={(id) => setReportPostId(id)}
                      onClick={(id) => setSelectedConfessionId(id)}
                    />
                  ))
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center justify-center py-20 text-center space-y-4"
                  >
                    <div className="text-6xl grayscale opacity-50">🤫</div>
                    <h2 className="text-xl font-bold text-white/40">No confessions yet...</h2>
                    <p className="text-white/20 max-w-xs">Be the first to share a secret with the world anonymously.</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FAB */}
      {!isAdminOpen && (
        <button
          onClick={() => setIsCreateOpen(true)}
          className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 w-14 h-14 sm:w-16 sm:h-16 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl shadow-2xl shadow-purple-600/40 flex items-center justify-center transition-all duration-300 active:scale-90 hover:rotate-12 z-50 group"
        >
          <Plus size={28} className="sm:w-8 sm:h-8 group-hover:scale-110 transition-transform" />
        </button>
      )}

      {/* Footer / Hidden Admin Access */}
      <footer className="max-w-2xl mx-auto px-4 py-10 border-t border-white/5 text-center">
        <p className="text-white/10 text-[10px] uppercase tracking-widest font-bold mb-2">Whisperly Anonymous Feed</p>
        <button 
          onClick={() => setIsAdminOpen(true)}
          className="text-white/5 hover:text-white/20 transition-colors"
        >
          <Shield size={12} />
        </button>
      </footer>

      {/* Modals */}
      <CreateConfessionModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
        cooldownRemaining={cooldownRemaining}
      />

      <ReportModal
        isOpen={!!reportPostId}
        onClose={() => setReportPostId(null)}
        onConfirm={handleReport}
      />
    </div>
  );
}

export default function AppWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
