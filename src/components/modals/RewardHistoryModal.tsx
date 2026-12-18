import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, X, PartyPopper, Sparkles } from 'lucide-react';

interface RewardHistoryItem {
  date: string;
  type: string;
  debtName?: string;
}

interface RewardHistoryModalProps {
  isPlainMode: boolean;
  rewardHistory: RewardHistoryItem[];
  onClose: () => void;
}

export const RewardHistoryModal: React.FC<RewardHistoryModalProps> = ({
  isPlainMode,
  rewardHistory,
  onClose
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md p-4 bg-background-glass`}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className={`w-full max-w-lg max-h-[80vh] rounded-3xl shadow-2xl flex flex-col ${'bg-card text-primary'}`}
        onClick={e => e.stopPropagation()}
      >
        <div className={`p-6 border-b flex justify-between items-center ${'border-border'}`}>
          <h3 className={`text-xl font-bold flex items-center gap-2 ${'text-primary'}`}>
            <Trophy className="w-6 h-6" />
            {'達成履歴'}
          </h3>
          <button onClick={onClose} className={`p-2 rounded-full transition-colors ${'hover:bg-accent/10 text-muted'}`}>
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {rewardHistory.length === 0 ? (
            <div className={`text-center py-10 ${'text-muted'}`}>
              <p>{'まだ履歴がありません'}</p>
            </div>
          ) : (
            rewardHistory.map((item, i) => (
              <div key={i} className={`p-4 rounded-xl flex items-start gap-4 ${'bg-card border border-border'}`}>
                <div className={`mt-1 p-2 rounded-full ${
                  item.type === 'debt-paid' ? ('bg-warning/20 text-warning') :
                  item.type === 'cleared' ? ('bg-accent/20 text-accent') :
                  ('bg-success/20 text-success')
                }`}>
                  {item.type === 'debt-paid' ? <PartyPopper className="w-5 h-5" /> : 
                   item.type === 'cleared' ? <Trophy className="w-5 h-5" /> : 
                   <Sparkles className="w-5 h-5" />}
                </div>
                <div>
                  <p className={`text-xs font-bold mb-1 ${'text-muted'}`}>{item.date}</p>
                  <p className={`font-bold ${'text-primary'}`}>
                    {item.type === 'debt-paid' ? `「${item.debtName}」完済！` :
                     item.type === 'cleared' ? '借金完済！' :
                     '完済目前！'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
