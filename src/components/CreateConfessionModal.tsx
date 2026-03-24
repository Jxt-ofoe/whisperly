import React from 'react';
import { X, Send } from 'lucide-react';
import { Category, Mood } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface CreateConfessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (text: string, category: Category, mood: Mood) => Promise<void>;
  cooldownRemaining: number;
}

const CATEGORIES: Category[] = ['Love', 'School', 'Secrets', 'Funny'];
const MOODS: { type: Mood; emoji: string }[] = [
  { type: 'Happy', emoji: '😄' },
  { type: 'Sad', emoji: '😢' },
  { type: 'Angry', emoji: '😡' },
  { type: 'None', emoji: '😶' },
];

export const CreateConfessionModal: React.FC<CreateConfessionModalProps> = ({ isOpen, onClose, onSubmit, cooldownRemaining }) => {
  const [text, setText] = React.useState('');
  const [category, setCategory] = React.useState<Category>('Secrets');
  const [mood, setMood] = React.useState<Mood>('None');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSubmit(text.trim(), category, mood);
      setText('');
      setCategory('Secrets');
      setMood('None');
      onClose();
    } catch (error) {
      console.error('Failed to post confession:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-lg bg-[#121212] rounded-t-3xl sm:rounded-3xl border-t sm:border border-white/10 p-6 shadow-2xl overflow-hidden"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">New Confession</h2>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="relative">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, 300))}
                  placeholder="Write your confession..."
                  className="w-full h-40 bg-[#1a1a1a] border border-white/10 rounded-2xl p-4 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 transition-colors resize-none text-lg"
                  required
                />
                <div className="absolute bottom-3 right-4 text-xs font-medium text-white/20">
                  {text.length} / 300
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-white/30">Category</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        "px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border",
                        category === cat 
                          ? "bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-600/20" 
                          : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-white/30">Mood</label>
                <div className="flex gap-2">
                  {MOODS.map((m) => (
                    <button
                      key={m.type}
                      type="button"
                      onClick={() => setMood(m.type)}
                      className={cn(
                        "flex-1 py-3 rounded-2xl text-xl transition-all duration-200 border flex flex-col items-center gap-1",
                        mood === m.type
                          ? "bg-white/10 border-white/20 scale-105"
                          : "bg-white/5 border-transparent opacity-40 hover:opacity-100"
                      )}
                    >
                      <span>{m.emoji}</span>
                      <span className="text-[10px] font-bold uppercase tracking-tighter">{m.type}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!text.trim() || isSubmitting || cooldownRemaining > 0}
                className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:hover:bg-purple-600 text-white rounded-2xl font-bold text-lg flex flex-col items-center justify-center gap-1 transition-all duration-200 shadow-xl shadow-purple-600/10 active:scale-[0.98]"
              >
                {isSubmitting ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : cooldownRemaining > 0 ? (
                  <>
                    <span className="text-sm opacity-60">Cooldown Active</span>
                    <span className="text-xs font-medium">Wait {Math.ceil(cooldownRemaining / 1000)}s</span>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <Send size={20} />
                    Post Confession
                  </div>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
