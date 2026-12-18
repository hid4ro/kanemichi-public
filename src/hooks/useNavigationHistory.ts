import { useEffect, useRef, useCallback } from 'react';

interface UseNavigationHistoryProps {
  activeTab: string;
  breakdownModal: any;
  editingFixedCost: any;
  editingDebt: any;
  isAiModalOpen: boolean;
  showRecapModal: boolean;
  showImageHistory: boolean;
  showRewardHistory: boolean;
  isAiChatOpen: boolean;
  showOnboarding: boolean;
  showResetConfirm: boolean;
  
  setActiveTab: (tab: string) => void;
  setBreakdownModal: (modal: any) => void;
  setEditingFixedCost: (cost: any) => void;
  setEditingDebt: (debt: any) => void;
  setAiModalData: (updater: (prev: any) => any) => void;
  setShowRecapModal: (show: boolean) => void;
  setShowImageHistory: (show: boolean) => void;
  setShowRewardHistory: (show: boolean) => void;
  setIsAiChatOpen: (show: boolean) => void;
  setShowOnboarding: (show: boolean) => void;
  setShowResetConfirm: (show: boolean) => void;
}

export const useNavigationHistory = (props: UseNavigationHistoryProps) => {
  const propsRef = useRef(props);
  
  useEffect(() => {
    propsRef.current = props;
  }, [props]);

  const getNavigationState = useCallback(() => {
    const p = propsRef.current;
    return {
      activeTab: p.activeTab,
      breakdownModal: p.breakdownModal,
      editingFixedCost: p.editingFixedCost,
      editingDebt: p.editingDebt,
      isAiModalOpen: p.isAiModalOpen,
      showRecapModal: p.showRecapModal,
      showImageHistory: p.showImageHistory,
      showRewardHistory: p.showRewardHistory,
      isAiChatOpen: p.isAiChatOpen,
      showOnboarding: p.showOnboarding,
      showResetConfirm: p.showResetConfirm
    };
  }, []);

  const isHandlingPopState = useRef(false);
  const prevState = useRef(getNavigationState());

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state) {
        isHandlingPopState.current = true;
        const p = propsRef.current;
        if (state.activeTab) p.setActiveTab(state.activeTab);
        p.setBreakdownModal(state.breakdownModal || null);
        p.setEditingFixedCost(state.editingFixedCost || null);
        p.setEditingDebt(state.editingDebt || null);
        p.setAiModalData(prev => ({ ...prev, isOpen: !!state.isAiModalOpen }));
        p.setShowRecapModal(!!state.showRecapModal);
        p.setShowImageHistory(!!state.showImageHistory);
        p.setShowRewardHistory(!!state.showRewardHistory);
        p.setIsAiChatOpen(!!state.isAiChatOpen);
        p.setShowOnboarding(!!state.showOnboarding);
        p.setShowResetConfirm(!!state.showResetConfirm);
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.history.replaceState(getNavigationState(), '', window.location.hash);

    return () => window.removeEventListener('popstate', handlePopState);
  }, [getNavigationState]);

  useEffect(() => {
    const currentState = getNavigationState();
    
    if (isHandlingPopState.current) {
      isHandlingPopState.current = false;
      prevState.current = currentState;
      return;
    }

    const prev = prevState.current;
    const opened = 
      (currentState.activeTab !== prev.activeTab) ||
      (!!currentState.breakdownModal && !prev.breakdownModal) ||
      (!!currentState.editingFixedCost && !prev.editingFixedCost) ||
      (!!currentState.editingDebt && !prev.editingDebt) ||
      (currentState.isAiModalOpen && !prev.isAiModalOpen) ||
      (currentState.showRecapModal && !prev.showRecapModal) ||
      (currentState.showImageHistory && !prev.showImageHistory) ||
      (currentState.showRewardHistory && !prev.showRewardHistory) ||
      (currentState.isAiChatOpen && !prev.isAiChatOpen) ||
      (currentState.showOnboarding && !prev.showOnboarding) ||
      (currentState.showResetConfirm && !prev.showResetConfirm);

    let hash = '';
    if (currentState.showOnboarding) hash = '#onboarding';
    else if (currentState.showRecapModal) hash = '#recap';
    else if (currentState.isAiModalOpen) hash = '#ai-advice';
    else if (currentState.breakdownModal) hash = '#breakdown';
    else if (currentState.editingFixedCost) hash = '#fixed-cost';
    else if (currentState.editingDebt) hash = '#debt';
    else if (currentState.showImageHistory) hash = '#image-history';
    else if (currentState.showRewardHistory) hash = '#reward-history';
    else if (currentState.isAiChatOpen) hash = '#ai-chat';
    else if (currentState.showResetConfirm) hash = '#reset-confirm';
    else hash = currentState.activeTab === 'dashboard' ? '' : `#${currentState.activeTab}`;

    if (opened) {
      window.history.pushState(currentState, '', hash);
    } else {
      window.history.replaceState(currentState, '', hash);
    }
    
    prevState.current = currentState;
  }, [
    props.activeTab, props.breakdownModal, props.editingFixedCost, props.editingDebt,
    props.isAiModalOpen, props.showRecapModal, props.showImageHistory, props.showRewardHistory,
    props.isAiChatOpen, props.showOnboarding, props.showResetConfirm, getNavigationState
  ]);
};
