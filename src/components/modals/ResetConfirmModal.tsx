import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { initialPlanData, initialFixedCosts, initialDebts, initialIncomes, initialCategories } from '../../constants';

interface ResetConfirmModalProps {
  isOpen: boolean;
  isPlainMode: boolean;
  onClose: () => void;
  setPlanData: (data: any) => void;
  setFixedCosts: (costs: any) => void;
  setDebts: (debts: any) => void;
  setIncomes: (incomes: any) => void;
  setCategories: (cats: any) => void;
  setUserName: (name: string) => void;
  setAiName: (name: string) => void;
  setShowOnboarding: (show: boolean) => void;
  setOnboardingStep: (step: number) => void;
}

export default function ResetConfirmModal({
  isOpen,
  isPlainMode,
  onClose,
  setPlanData,
  setFixedCosts,
  setDebts,
  setIncomes,
  setCategories,
  setUserName,
  setAiName,
  setShowOnboarding,
  setOnboardingStep
}: ResetConfirmModalProps) {

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background-glass backdrop-blur-md p-4"
    >
      <div className={`w-full max-w-md p-8 rounded-3xl shadow-2xl text-center ${'bg-card text-primary'}`}>
        <div className="flex justify-center mb-6">
          <AlertTriangle className={`w-16 h-16 ${'text-destructive'}`} />
        </div>
        <h2 className="text-2xl font-bold mb-4">{'本当にリセットしますか？'}</h2>
        <p className="text-sm leading-relaxed mb-8">
          {'この操作を行うと、すべてのデータ（収支記録、設定、名前など）が完全に削除され、初期状態に戻ります。この操作は取り消せません。'}
        </p>
        <div className="flex gap-4">
          <button
            onClick={onClose}
            className={`flex-1 py-3 rounded-xl font-bold transition-all ${
              'bg-secondary/20 hover:bg-secondary/30 text-secondary'
            }`}
          >
            {'キャンセル'}
          </button>
          <button
            onClick={() => {
              localStorage.clear();
              setPlanData(initialPlanData);
              setFixedCosts(initialFixedCosts);
              setDebts(initialDebts);
              setIncomes(initialIncomes);
              setCategories(initialCategories);
              setUserName('');
              setAiName('アドバイザー');
              setShowOnboarding(true);
              setOnboardingStep(0);
              onClose();
              window.location.reload();
            }}
            className={`flex-1 py-3 rounded-xl font-bold transition-all ${
              'bg-destructive hover:bg-destructive/80 text-white'
            }`}
          >
            {'リセットする'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
