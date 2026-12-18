import { useState, useEffect, useMemo } from 'react';
import { Debt } from '../types/finance';

export const useRewardState = (computedPlanData: any[]) => {
  const [rewardHistory, setRewardHistory] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('kane_rewardHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [showReward, setShowReward] = useState(false);
  const [showRewardHistory, setShowRewardHistory] = useState(false);

  useEffect(() => {
    localStorage.setItem('kane_rewardHistory', JSON.stringify(rewardHistory));
  }, [rewardHistory]);

  const isDebtFree = useMemo(() => computedPlanData.some(row => row.balance >= 0), [computedPlanData]);

  useEffect(() => {
    if (isDebtFree && !showReward && !sessionStorage.getItem('rewardShown')) {
      setShowReward(true);
      sessionStorage.setItem('rewardShown', 'true');
    }
  }, [isDebtFree, showReward]);

  const addRewardHistory = (type: 'near' | 'cleared' | 'debt-paid', debtName?: string) => {
    const newItem = {
      type,
      debtName,
      date: new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric' })
    };
    setRewardHistory(prev => [newItem, ...prev]);
  };

  return {
    rewardHistory,
    setRewardHistory,
    showReward,
    setShowReward,
    showRewardHistory,
    setShowRewardHistory,
    addRewardHistory
  };
};
