import React, { useEffect, useState } from 'react';
import { ArrowLeft, Trash2, Eye, EyeOff, Shield, ShieldAlert, Search } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface AdminConfession {
  id: string;
  text: string;
  category: string;
  mood: string;
  createdAt: number;
  reportCount: number;
  isHidden: number;
  authorId: string;
}

interface AdminDashboardProps {
  onBack: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBack }) => {
  const [confessions, setConfessions] = useState<AdminConfession[]>([]);
  const [secret, setSecret] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchAdminConfessions = async (adminSecret: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/confessions', {
        headers: { 'x-admin-secret': adminSecret }
      });
      if (res.ok) {
        const data = await res.json();
        setConfessions(data);
        setIsLoggedIn(true);
        localStorage.setItem('whisperly_admin_secret', adminSecret);
      } else {
        alert('Invalid admin secret');
        localStorage.removeItem('whisperly_admin_secret');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const savedSecret = localStorage.getItem('whisperly_admin_secret');
    if (savedSecret) {
      setSecret(savedSecret);
      fetchAdminConfessions(savedSecret);
    }
  }, []);

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/confessions/${id}/delete`, {
        method: 'POST',
        headers: { 'x-admin-secret': secret }
      });
      if (res.ok) {
        setConfessions(prev => prev.filter(c => c.id !== id));
        setDeleteId(null);
      } else {
        const err = await res.json();
        alert(`Delete failed: ${err.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error(error);
      alert('Network error while deleting');
    }
  };

  const handleToggleHide = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/confessions/${id}/toggle-hide`, {
        method: 'POST',
        headers: { 'x-admin-secret': secret }
      });
      if (res.ok) {
        const { isHidden } = await res.json();
        setConfessions(prev => prev.map(c => c.id === id ? { ...c, isHidden: isHidden ? 1 : 0 } : c));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const filteredConfessions = confessions.filter(c => 
    c.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto py-20 px-4">
        <div className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-16 h-16 bg-purple-600/20 rounded-2xl flex items-center justify-center mb-2">
              <Shield size={32} className="text-purple-500" />
            </div>
            <h2 className="text-2xl font-black">Admin Access</h2>
            <p className="text-white/40 text-sm">Enter the secret key to manage confessions.</p>
          </div>

          <div className="space-y-4">
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Enter admin secret..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-purple-500 transition-all"
              onKeyDown={(e) => e.key === 'Enter' && fetchAdminConfessions(secret)}
            />
            <button
              onClick={() => fetchAdminConfessions(secret)}
              disabled={isLoading}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-purple-600/20 disabled:opacity-50"
            >
              {isLoading ? 'Verifying...' : 'Login to Dashboard'}
            </button>
            <button
              onClick={onBack}
              className="w-full text-white/40 hover:text-white text-sm font-bold transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-4">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-white/40 hover:text-white transition-colors group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold text-sm">Exit Admin</span>
        </button>
        <div className="flex items-center gap-2 text-purple-400 font-bold text-sm uppercase tracking-widest">
          <Shield size={16} />
          Admin Mode
        </div>
      </div>

      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-purple-500 transition-colors" size={20} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search confessions, categories..."
          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pl-12 text-white focus:outline-none focus:border-purple-500 transition-all"
        />
      </div>

      <div className="grid gap-4">
        <AnimatePresence mode="popLayout">
          {filteredConfessions.map((c) => (
            <motion.div
              key={c.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={cn(
                "bg-[#1a1a1a] border rounded-2xl p-4 sm:p-6 transition-all",
                c.isHidden ? "border-red-500/30 opacity-60" : "border-white/5"
              )}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-2 items-center">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/5 text-white/40 border border-white/10 uppercase">
                    {c.category}
                  </span>
                  {c.reportCount > 0 && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-500 border border-red-500/30">
                      <ShieldAlert size={10} />
                      {c.reportCount} Reports
                    </span>
                  )}
                  {c.isHidden === 1 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-500/20 text-gray-500 border border-gray-500/30 uppercase">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleHide(c.id)}
                    className="p-2 hover:bg-white/10 rounded-xl transition-colors text-white/40 hover:text-white"
                    title={c.isHidden ? "Unhide" : "Hide"}
                  >
                    {c.isHidden ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                  <button
                    onClick={() => setDeleteId(c.id)}
                    className="p-2 hover:bg-red-500/10 rounded-xl transition-colors text-white/40 hover:text-red-400"
                    title="Delete Permanently"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-4 line-clamp-3">
                {c.text}
              </p>

              <div className="flex justify-between items-center text-[10px] text-white/20 font-medium">
                <span>ID: {c.id}</span>
                <span>{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {filteredConfessions.length === 0 && (
          <div className="text-center py-20 text-white/20">
            <p className="text-sm italic">No confessions found matching your search.</p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-8 max-w-sm w-full space-y-6 shadow-2xl"
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center mb-2">
                  <Trash2 size={32} className="text-red-500" />
                </div>
                <h3 className="text-xl font-black">Delete Confession?</h3>
                <p className="text-white/40 text-sm">This action is permanent and cannot be undone.</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteId(null)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-4 rounded-2xl transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteId && handleDelete(deleteId)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-red-600/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
