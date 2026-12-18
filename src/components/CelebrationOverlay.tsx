import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trophy, Sparkles, TrendingUp, Heart } from 'lucide-react';
import Markdown from 'react-markdown';
import { Debt } from '../types/finance';

interface Props {
  type: 'near' | 'cleared' | 'debt-paid' | 'all-type-cleared' | 'all-debts-cleared';
  isPlainMode: boolean;
  debt?: Debt;
  debtType?: string;
  userName: string;
  aiName?: string;
  debts: Debt[];
  onClose: () => void;
}

const CelebrationOverlay: React.FC<Props> = ({ type, debt, debtType, userName, aiName, debts, onClose }) => {
  const [message, setMessage] = useState('');
  const [subMessage, setSubMessage] = useState('');
  const [aiMessage, setAiMessage] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    let title = "";
    let sub = "";

    switch (type) {
      case 'near':
        title = "完済まであと少し！";
        sub = "この調子で頑張りましょう！";
        break;
      case 'cleared':
        title = "完済おめでとうございます！";
        sub = "素晴らしい努力の成果です。";
        break;
      case 'debt-paid':
        title = "借金完済おめでとうございます！";
        sub = `「${debt?.name}」を完済しました！`;
        break;
      case 'all-type-cleared':
        title = "カテゴリ完済おめでとうございます！";
        sub = "素晴らしい資産管理能力です！";
        break;
      case 'all-debts-cleared':
        title = "全額完済おめでとうございます！";
        sub = "すべての負債を完済しました！素晴らしいです！";
        break;
    }

    setMessage(title);
    setSubMessage(sub);

  }, [type, debt, debtType, userName, aiName, debts]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex flex-col items-center justify-center p-4 bg-background-glass backdrop-blur-md"
      >
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
          {/* Confetti can go here */}
        </div>

        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", bounce: 0.5, duration: 0.8 }}
          className="relative z-10 max-w-lg w-full bg-card border border-border shadow-2xl rounded-3xl p-8 text-center"
        >
          <div className="flex justify-center mb-6 relative">
            <Trophy className="w-24 h-24 text-accent" />
          </div>

          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6 text-primary">
            {message}
          </h2>

          <p className="text-lg md:text-xl font-bold text-muted mb-8 whitespace-pre-wrap leading-relaxed">
            {subMessage}
          </p>

          <button
            onClick={onClose}
            className="w-full py-4 rounded-xl font-bold transition-all text-lg bg-accent hover:bg-accent/80 text-white"
          >
            閉じる
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CelebrationOverlay;
