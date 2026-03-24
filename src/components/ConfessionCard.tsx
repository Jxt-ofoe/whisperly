import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { MoreHorizontal, Flag, MessageCircle, Plus } from 'lucide-react';
import { Confession } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ConfessionCardProps {
  confession: Confession;
  onReact: (id: string, type: string) => void;
  onReport: (id: string) => void;
  onClick?: (id: string) => void;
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

export const ConfessionCard: React.FC<ConfessionCardProps> = ({ confession, onReact, onReport, onClick }) => {
  const [showMenu, setShowMenu] = React.useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = React.useState(false);

  const date = React.useMemo(() => {
    return new Date(confession.createdAt);
  }, [confession.createdAt]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onClick?.(confession.id)}
      className={cn(
        "bg-[#1a1a1a] border border-white/5 rounded-2xl p-4 sm:p-5 mb-4 shadow-xl relative group transition-all duration-200",
        onClick && "cursor-pointer hover:border-white/10 hover:bg-[#1e1e1e]"
      )}
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-2 items-center">
          <span className={cn(
            "px-3 py-1 rounded-full text-xs font-semibold border",
            CATEGORY_COLORS[confession.category] || 'bg-gray-500/20 text-gray-500 border-gray-500/30'
          )}>
            {confession.category}
          </span>
          {confession.mood && confession.mood !== 'None' && (
            <span className="text-lg">{MOOD_EMOJIS[confession.mood]}</span>
          )}
        </div>
        <div className="relative">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white"
          >
            <MoreHorizontal size={20} />
          </button>
          
          <AnimatePresence>
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                  }} 
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  className="absolute right-0 mt-2 w-40 bg-[#2a2a2a] border border-white/10 rounded-xl shadow-2xl z-20 overflow-hidden"
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onReport(confession.id);
                      setShowMenu(false);
                    }}
                    className="w-full px-4 py-3 text-left text-red-400 hover:bg-red-400/10 flex items-center gap-2 transition-colors text-sm font-medium"
                  >
                    <Flag size={16} />
                    Report Post
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      <p className="text-white/90 text-base sm:text-lg leading-relaxed mb-4 break-words">
        {confession.text}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-2 sm:gap-3 items-center">
          {Object.entries(confession.reactions).map(([type, count]) => (
            <ReactionButton
              key={type}
              label={REACTION_MAP[type] || type}
              count={count}
              onClick={() => onReact(confession.id, type)}
              isActive={confession.userReaction === type}
            />
          ))}
          
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowEmojiPicker(!showEmojiPicker);
              }}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all border border-transparent"
            >
              <Plus size={16} />
            </button>

            <AnimatePresence>
              {showEmojiPicker && (
                <>
                  <div 
                    className="fixed inset-0 z-10" 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowEmojiPicker(false);
                    }} 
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
                        onClick={(e) => {
                          e.stopPropagation();
                          onReact(confession.id, emoji);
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

          <div className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-white/20 bg-white/5 border border-transparent">
            <MessageCircle size={16} className="sm:w-[18px] sm:h-[18px]" />
            <span className="text-xs sm:text-sm font-bold">{confession.replyCount || 0}</span>
          </div>
        </div>
        <span className="text-white/30 text-[10px] sm:text-xs font-medium">
          {formatDistanceToNow(date, { addSuffix: true })}
        </span>
      </div>
    </motion.div>
  );
};

interface ReactionButtonProps {
  label: string;
  count: number;
  onClick: () => void;
  isActive?: boolean;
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
