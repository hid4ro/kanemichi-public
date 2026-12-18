import { useState } from 'react';

export const useTabState = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [planViewMode, setPlanViewMode] = useState<'card' | 'table'>(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) return 'table';
    return 'card';
  });

  return {
    activeTab,
    setActiveTab,
    planViewMode,
    setPlanViewMode
  };
};
