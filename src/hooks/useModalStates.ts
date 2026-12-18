import { useState } from 'react';
import { FixedCost, Debt } from '../types/finance';

export const useModalStates = () => {
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [recapStep, setRecapStep] = useState<'select' | 'loading' | 'result'>('select');
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [editingFixedCost, setEditingFixedCost] = useState<FixedCost | null>(null);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [breakdownModal, setBreakdownModal] = useState<{ type: 'fixed' | 'debt' | 'income' | 'prevCc' | 'prediction' | 'total' | 'cash', month: string } | null>(null);
  const [showImageHistory, setShowImageHistory] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [csvModalMonth, setCsvModalMonth] = useState<string | null>(null);

  return {
    showRecapModal, setShowRecapModal,
    recapStep, setRecapStep,
    isAiChatOpen, setIsAiChatOpen,
    showOnboarding, setShowOnboarding,
    onboardingStep, setOnboardingStep,
    showResetConfirm, setShowResetConfirm,
    editingFixedCost, setEditingFixedCost,
    editingDebt, setEditingDebt,
    breakdownModal, setBreakdownModal,
    showImageHistory, setShowImageHistory,
    showSettingsPanel, setShowSettingsPanel,
    csvModalMonth, setCsvModalMonth
  };
};
