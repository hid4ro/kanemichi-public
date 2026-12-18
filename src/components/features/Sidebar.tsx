// src/components/features/Sidebar.tsx
import React from 'react';
import { LayoutDashboard, TableProperties, Settings, Clock, Monitor, Smartphone, RefreshCw } from 'lucide-react';

interface SidebarProps {
  isPlainMode: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  planViewMode: 'card' | 'table';
  setPlanViewMode: (mode: 'card' | 'table') => void;
  isLandscape?: boolean;
}

export default function Sidebar({
  isPlainMode,
  activeTab,
  setActiveTab,
  planViewMode,
  setPlanViewMode,
  isLandscape,
}: SidebarProps) {
  return (
    <aside className={`${isLandscape ? 'flex' : 'hidden'} md:flex flex-col ${isLandscape ? 'w-[68px]' : 'w-20'} border-r border-nav-border z-10 transition-all duration-500 bg-nav backdrop-blur-md shadow-default h-[100dvh] overflow-y-auto custom-scrollbar`}>
      <div className={`flex-1 flex flex-col items-center ${isLandscape ? 'py-2 gap-0.5' : 'py-6 gap-4'}`}>
        <button 
          onClick={() => setActiveTab('dashboard')} 
          className={`${isLandscape ? 'p-2' : 'p-3'} rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-accent text-white shadow-[0_0_10px_var(--accent-primary)]' : 'text-secondary hover:text-primary'}`}
          title="ダッシュボード"
        >
          <LayoutDashboard className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('plan')} 
          className={`${isLandscape ? 'p-2' : 'p-3'} rounded-xl transition-all ${activeTab === 'plan' ? 'bg-accent text-white shadow-[0_0_10px_var(--accent-primary)]' : 'text-secondary hover:text-primary'}`}
          title="返済計画"
        >
          <TableProperties className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setActiveTab('settings')} 
          className={`${isLandscape ? 'p-2' : 'p-3'} rounded-xl transition-all ${activeTab === 'settings' ? 'bg-accent text-white shadow-[0_0_10px_var(--accent-primary)]' : 'text-secondary hover:text-primary'}`}
          title="設定"
        >
          <Settings className="w-6 h-6" />
        </button>

        {activeTab === 'plan' && (
          <button 
            onClick={() => setPlanViewMode(planViewMode === 'card' ? 'table' : 'card')}
            className={`p-2 rounded-lg border ${isLandscape ? 'mt-1' : 'mt-2'} transition-all bg-accent-secondary/20 border-accent-secondary/50 text-accent`}
            title="表示切替"
          >
            {planViewMode === 'card' ? <Monitor className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
          </button>
        )}
      </div>

    </aside>
  );
}
