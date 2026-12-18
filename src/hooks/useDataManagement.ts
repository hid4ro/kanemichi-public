import { downloadBackup } from '../lib/supabase';
import { saveBgImageHistory, saveLikedImages } from '../store/imageStore';

interface UseDataManagementProps {
  planData: any[];
  fixedCosts: any[];
  debts: any[];
  incomes: any[];
  monthlyDashboardExpenses: Record<string, any>;
  categories: Record<string, { name: string; icon: string; }>;
  isPlainMode: boolean;
  bgImageUrl: string;
  bgImageLink: string;
  bgImageHistory: any[];
  likedImages: any[];
  blockedImages: any[];
  userName: string;
  aiName: string;
  aiMemory: string;
  rewardHistory: any[];
  showOnboarding: boolean;
  includeTags: string;
  excludeTags: string;
  dashboardOrder: string[];
  settingsOrder: string[];
  
  setPlanData: (data: any) => void;
  setFixedCosts: (data: any) => void;
  setDebts: (data: any) => void;
  setIncomes: (data: any) => void;
  setMonthlyDashboardExpenses: (data: any) => void;
  setCategories: (data: any) => void;
  setIsPlainMode: (data: any) => void;
  setBgImageUrl: (data: any) => void;
  setBgImageLink: (data: any) => void;
  setBgImageHistory: (data: any) => void;
  setLikedImages: (data: any) => void;
  setBlockedImages: (data: any) => void;
  setUserName: (data: any) => void;
  setAiName: (data: any) => void;
  setAiMemory: (data: any) => void;
  setRewardHistory: (data: any) => void;
  setShowOnboarding: (data: any) => void;
  setIncludeTags: (data: any) => void;
  setExcludeTags: (data: any) => void;
  setDashboardOrder: (data: any) => void;
  setSettingsOrder: (data: any) => void;
  
  supabaseUser: any;
  manualBackup: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  showConfirm: (config: { title: string; message: string; onConfirm: () => void; isDanger?: boolean }) => void;
}

export const useDataManagement = (props: UseDataManagementProps) => {
  const {
    planData, fixedCosts, debts, incomes, monthlyDashboardExpenses, categories,
    isPlainMode, bgImageUrl, bgImageLink, bgImageHistory, likedImages, blockedImages,
    userName, aiName, aiMemory, rewardHistory, showOnboarding, includeTags, excludeTags, dashboardOrder, settingsOrder,
    setPlanData, setFixedCosts, setDebts, setIncomes, setMonthlyDashboardExpenses, setCategories,
    setIsPlainMode, setBgImageUrl, setBgImageLink, setBgImageHistory, setLikedImages, setBlockedImages,
    setUserName, setAiName, setAiMemory, setRewardHistory, setShowOnboarding, setIncludeTags, setExcludeTags, setDashboardOrder, setSettingsOrder,
    supabaseUser, manualBackup, showToast, showConfirm
  } = props;

  const exportData = (isAuto: boolean = false) => {
    const data = {
      planData, fixedCosts, debts, incomes, monthlyDashboardExpenses, categories,
      isPlainMode, bgImageUrl, bgImageLink, bgImageHistory, likedImages, blockedImages,
      userName, aiName, aiMemory, rewardHistory, showOnboarding, includeTags, excludeTags,
      dashboardOrder, settingsOrder
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    if (isAuto) {
      if (supabaseUser) {
        manualBackup();
      }
      URL.revokeObjectURL(url);
      return;
    }
    
    a.download = `kane-plan-data-${year}-${month}-${day}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const applyRestoredData = (data: any) => {
    if (data.planData) setPlanData(data.planData);
    if (data.fixedCosts) setFixedCosts(data.fixedCosts);
    if (data.debts) setDebts(data.debts);
    if (data.incomes) setIncomes(data.incomes);
    if (data.monthlyDashboardExpenses) setMonthlyDashboardExpenses(data.monthlyDashboardExpenses);
    if (data.categories) setCategories(data.categories);
    
    if (data.isPlainMode !== undefined) setIsPlainMode(data.isPlainMode);
    if (data.bgImageUrl) setBgImageUrl(data.bgImageUrl);
    if (data.bgImageLink) setBgImageLink(data.bgImageLink);
    if (data.bgImageHistory) {
      setBgImageHistory(data.bgImageHistory);
      saveBgImageHistory(data.bgImageHistory);
    }
    if (data.likedImages) {
      setLikedImages(data.likedImages);
      saveLikedImages(data.likedImages);
    }
    if (data.blockedImages) setBlockedImages(data.blockedImages);
    
    if (data.userName) {
      setUserName(data.userName);
      localStorage.setItem('kane_userName', data.userName);
    }
    if (data.aiName) {
      setAiName(data.aiName);
      localStorage.setItem('kane_aiName', data.aiName);
    }
    if (data.aiMemory) {
      setAiMemory(data.aiMemory);
      localStorage.setItem('kane_aiMemory', data.aiMemory);
    }
    
    if (data.rewardHistory) setRewardHistory(data.rewardHistory);
    if (data.showOnboarding !== undefined) setShowOnboarding(data.showOnboarding);
    
    if (data.includeTags) {
      setIncludeTags(data.includeTags);
      localStorage.setItem('kane_includeTags', data.includeTags);
    }
    if (data.excludeTags) {
      setExcludeTags(data.excludeTags);
      localStorage.setItem('kane_excludeTags', data.excludeTags);
    }
    if (data.dashboardOrder) {
      setDashboardOrder(data.dashboardOrder);
      localStorage.setItem('kane_dashboardOrder', JSON.stringify(data.dashboardOrder));
    }
    if (data.settingsOrder) {
      setSettingsOrder(data.settingsOrder);
      localStorage.setItem('kane_settingsOrder', JSON.stringify(data.settingsOrder));
    }
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        applyRestoredData(data);
        showToast('データをインポートしました');
      } catch (error) {
        console.error(error);
        showToast('エラーが発生しました', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const restoreFromSupabaseStorage = async (filename?: string) => {
    if (!supabaseUser) return;
    
    try {
      const { data: fileData, error } = await downloadBackup(supabaseUser.id, filename);
      
      if (error) {
        if (error.message.includes('Object not found') || (error as any).name === 'StorageApiError') {
          showToast('バックアップが見つかりません。', 'error');
          return;
        }
        throw error;
      }

      const confirmMsg = 'クラウドからデータを復元しますか？現在のデータは上書きされます。';
      
      showConfirm({
        title: 'データ復元',
        message: confirmMsg,
        onConfirm: async () => {
          try {
            const text = await fileData.text();
            const data = JSON.parse(text);
            applyRestoredData(data);
            showToast('復元が完了しました。');
          } catch (e) {
            console.error(e);
            showToast('復元に失敗しました。', 'error');
          }
        }
      });
    } catch (error) {
      console.error('Supabase Restore failed:', error);
      showToast('復元に失敗しました。', 'error');
    }
  };

  return {
    exportData,
    importData,
    restoreFromSupabaseStorage
  };
};
