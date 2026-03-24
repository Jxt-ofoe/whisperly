import React, { useEffect, useState } from 'react';
import { ArrowLeft, Send, MessageCircle, Flag, Plus } from 'lucide-react';
import { Confession, Reply } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ConfessionDetailProps {
  confessionId: string;
  userId: string;
  onBack: () => void;
  onReact: (id: string, type: string) => void;
  onReport: (id: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Love: 'bg-pink-500/20 text-pink-500 border-pink-500/30',
  School: 'bg-blue-500/20 text-blue-500 border-blue-500/30',
  Secrets: 'bg-purple-500/20 text-purple-500 border-purple-500/30',
  Funny: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30',
};

const MOOD_EMOJIS: Record<string, string> = {
  Happy: '😄',
  Sad: '😢',
  Angry: '😡',
  None: '',
};

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😲', '😢', '🔥', '👏', '🙌'];

const REACTION_MAP: Record<string, string> = {
  like: '👍',
  funny: '😂',
  shock: '😲'
};

export const ConfessionDetail: React.FC<ConfessionDetailProps> = ({ 
  confessionId, 
  userId, 
  onBack, 
  onReact, 
  onReport 
}) => {
  const [confession, setConfession] = useState<Confession | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fetchDetail = async () => {
    try {
      const res = await fetch(`/api/confessions/${confessionId}?userId=${userId}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch detail: ${res.status}`);
      }
      const data = await res.json();
      setConfession(data);
    } catch (error: any) {
      console.error('Fetch detail error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [confessionId]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/confessions/${confessionId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: replyText.trim(), authorId: userId }),
      });
      if (res.ok) {
        setReplyText('');
        fetchDetail();
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(errorData.error || `Failed to post reply: ${res.status}`);
      }
    } catch (error: any) {
      console.error('Reply error:', error);
      alert('Network error while replying');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReactionClick = (type: string) => {
    onReact(confessionId, type);
    
    // Optimistic update
    setConfession(prev => {
      if (!prev) return null;
      
      const newReactions = { ...prev.reactions };
      let newUserReaction = prev.userReaction;

      if (prev.userReaction === type) {
        // Toggle off
        newReactions[type] = Math.max(0, (newReactions[type] || 0) - 1);
        newUserReaction = null;
      } else {
        // If changing from another reaction
        if (prev.userReaction) {
          newReactions[prev.userReaction] = Math.max(0, (newReactions[prev.userReaction] || 0) - 1);
        }
        // Add new reaction
        newReactions[type] = (newReactions[type] || 0) + 1;
        newUserReaction = type;
      }

      // Clean up zero counts
      Object.keys(newReactions).forEach(key => {
        if (newReactions[key] === 0) delete newReactions[key];
      });

      return {
        ...prev,
        reactions: newReactions,
        userReaction: newUserReaction
      };
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-purple-600/20 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!confession) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-4 group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        <span className="font-bold text-sm">Back to feed</span>
      </button>

      <div className="bg-[#1a1a1a] border border-white/5 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl">
        <div className="flex justify-between items-start mb-4">
          <div className="flex gap-2 items-center">
            <span className={cn(
              "px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold border",
              CATEGORY_COLORS[confession.category] || 'bg-gray-500/20 text-gray-500 border-gray-500/30'
            )}>
              {confession.category}
            </span>
            {confession.mood && confession.mood !== 'None' && (
              <span className="text-lg sm:text-xl">{MOOD_EMOJIS[confession.mood]}</span>
            )}
          </div>
          <button 
            onClick={() => onReport(confession.id)}
            className="p-2 hover:bg-red-500/10 rounded-full transition-colors text-white/20 hover:text-red-400"
          >
            <Flag size={18} />
          </button>
        </div>

        <p className="text-white text-lg sm:text-xl leading-relaxed mb-6 break-words font-medium">
          {confession.text}
        </p>

        <div className="flex items-center justify-between pt-4 border-t border-white/5">
          <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
            {Object.entries(confession.reactions).map(([type, count]) => (
              <ReactionButton
                key={type}
                label={REACTION_MAP[type] || type}
                count={count}
                onClick={() => handleReactionClick(type)}
                isActive={confession.userReaction === type}
              />
            ))}

            <div className="relative">
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="flex items-center justify-center w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all border border-transparent"
              >
                <Plus size={16} />
              </button>

              <AnimatePresence>
                {showEmojiPicker && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setShowEmojiPicker(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: 10 }}
                      className="absolute bottom-full mb-2 left-0 bg-[#2a2a2a] border border-white/10 rounded-2xl p-2 shadow-2xl z-20 flex gap-1"
                    >
                      {QUICK_EMOJIS.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => {
                            handleReactionClick(emoji);
                            setShowEmojiPicker(false);
                          }}
                          className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-lg transition-colors text-lg"
                        >
                          {emoji}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
          <span className="text-white/20 text-[10px] sm:text-xs font-medium">
            {formatDistanceToNow(new Date(confession.createdAt), { addSuffix: true })}
          </span>
        </div>
      </div>

      <div className="space-y-4 pb-24 sm:pb-0">
        <h3 className="text-xs sm:text-sm font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
          <MessageCircle size={16} />
          Replies ({confession.replies?.length || 0})
        </h3>

        <div className="fixed sm:relative bottom-0 left-0 right-0 p-4 sm:p-0 bg-[#0f0f0f] sm:bg-transparent border-t sm:border-t-0 border-white/5 z-30">
          <form onSubmit={handleReply} className="relative group max-w-2xl mx-auto">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value.slice(0, 200))}
              placeholder="Write an anonymous reply..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 pr-12 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 transition-all resize-none h-16 sm:h-24"
            />
            <button
              type="submit"
              disabled={!replyText.trim() || isSubmitting}
              className="absolute bottom-3 right-3 p-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-xl transition-all shadow-lg shadow-purple-600/20"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </form>
        </div>

        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {confession.replies?.map((reply) => (
              <motion.div
                key={reply.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/5 border border-white/5 rounded-2xl p-4"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-tighter bg-purple-400/10 px-2 py-0.5 rounded-full">
                    Anonymous {reply.authorId === confession.authorId ? '(OP)' : ''}
                  </span>
                  <span className="text-[10px] text-white/20">
                    {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-white/80 text-sm leading-relaxed break-words">
                  {reply.text}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {(!confession.replies || confession.replies.length === 0) && (
            <div className="text-center py-10 text-white/20">
              <p className="text-sm italic">No replies yet. Be the first to respond!</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

interface ReactionButtonProps {
  label: string;
  count: number;
  onClick: () => void;
  isActive: boolean;
}

const ReactionButton: React.FC<ReactionButtonProps> = ({ label, count, onClick, isActive }) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className={cn(
      "flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full transition-all duration-200 text-white/40 bg-white/5 active:scale-90 border border-transparent",
      isActive ? "text-purple-400 bg-purple-400/10 border-purple-400/20" : "hover:text-white hover:bg-white/10"
    )}
  >
    <span className="text-sm sm:text-base">{label}</span>
    <span className="text-xs sm:text-sm font-bold">{count > 0 ? count : ''}</span>
  </button>
);
