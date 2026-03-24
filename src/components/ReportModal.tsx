import React from 'react';
import { X, Flag } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

const REASONS = ['Bullying', 'Hate Speech', 'Spam', 'Other'];

export const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const [selectedReason, setSelectedReason] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleConfirm = async () => {
    if (!selectedReason || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onConfirm(selectedReason);
      onClose();
    } catch (error) {
      console.error('Failed to report:', error);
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
            className="relative w-full max-w-sm bg-[#1a1a1a] rounded-t-3xl sm:rounded-3xl border-t sm:border border-white/10 p-6 shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Report Post</h2>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="space-y-2 mb-8">
              {REASONS.map((reason) => (
                <button
                  key={reason}
                  onClick={() => setSelectedReason(reason)}
                  className={cn(
                    "w-full px-5 py-4 rounded-2xl text-left font-semibold transition-all duration-200 border",
                    selectedReason === reason
                      ? "bg-red-500/20 border-red-500 text-red-400 shadow-lg shadow-red-500/10"
                      : "bg-white/5 border-transparent text-white/60 hover:bg-white/10"
                  )}
                >
                  {reason}
                </button>
              ))}
            </div>

            <button
              onClick={handleConfirm}
              disabled={!selectedReason || isSubmitting}
              className="w-full py-4 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]"
            >
              {isSubmitting ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Flag size={20} />
                  Submit Report
                </>
              )}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
