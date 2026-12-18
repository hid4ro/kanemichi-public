import { useState, useCallback } from 'react';
import { Debt } from '../types/finance';

export const useFinanceEffects = () => {
  const [effectData, setEffectData] = useState<{
    quote: string, 
    oldRemaining: number, 
    newRemaining: number, 
    limit: number,
    spentAmount: number,
    category: string,
    isBusiness: boolean
  } | null>(null);
  const [celebration, setCelebration] = useState<{ type: 'near' | 'cleared' | 'debt-paid' | 'all-type-cleared' | 'all-debts-cleared', debt?: Debt, debtType?: string } | null>(null);

  const triggerExpenseEffect = useCallback((oldRemaining: number, newRemaining: number, limit: number, spentAmount: number, category: string, isBusiness: boolean) => {
    setEffectData({
      quote: '',
      oldRemaining,
      newRemaining,
      limit,
      spentAmount,
      category,
      isBusiness
    });
    setTimeout(() => setEffectData(null), 8000);
  }, []);

  const triggerCelebration = useCallback((type: 'near' | 'cleared' | 'debt-paid' | 'all-type-cleared' | 'all-debts-cleared', debt?: Debt, debtType?: string) => {
    setCelebration({ type, debt, debtType });
    setTimeout(() => setCelebration(null), 5000);
  }, []);

  return {
    effectData,
    setEffectData,
    celebration,
    setCelebration,
    triggerExpenseEffect,
    triggerCelebration
  };
};
