import React from 'react';
import { Trophy, AlertTriangle, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface AiAdviceStatusCardProps {
  isPlainMode: boolean;
  remainingLimit: number;
  currentMonthStr: string;
  handleAiAdvice: (month: string) => void;
  aiAdviceRef: React.RefObject<any>;
}

export default function AiAdviceStatusCard({
  remainingLimit,
  currentMonthStr,
  handleAiAdvice,
  aiAdviceRef
}: AiAdviceStatusCardProps) {
  const isSafe = remainingLimit >= 0;

  return (
    <motion.button 
      ref={aiAdviceRef}
      className="kane-card w-full text-left"
      onClick={() => handleAiAdvice(currentMonthStr)}
    >
      <div className="relative z-10 flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className={`w-4 h-4 ${'text-muted'}`} />
            <span className="text-xs font-bold text-muted">
              {'AIによる評価'}
            </span>
          </div>
          
          <h3 className={`text-2xl font-black mb-1 ${'text-primary'}`}>
            {isSafe ? ('良好な状態です') : ('改善が必要です')}
          </h3>
          
          <p className={`text-sm font-bold mt-2 flex items-center gap-1 ${'text-secondary'}`}>
            {'タップしてAIアドバイスを確認'}
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${
            isSafe 
              ? ('bg-success text-white') 
              : 'bg-destructive text-white'
          }`}>
            {isSafe ? <Trophy className="w-7 h-7" /> : <AlertTriangle className="w-7 h-7" />}
          </div>
        </div>
      </div>
    </motion.button>
  );
}
