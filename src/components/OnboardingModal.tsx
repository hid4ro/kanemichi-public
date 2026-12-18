import React from 'react';
import { LayoutDashboard, TableProperties, Bot, Settings, X } from 'lucide-react';
import { motion } from 'motion/react';

interface OnboardingModalProps {
  isPlainMode: boolean;
  onboardingStep: number;
  setOnboardingStep: (step: number) => void;
  tempUserName: string;
  setTempUserName: (name: string) => void;
  tempAiName: string;
  setTempAiName: (name: string) => void;
  setUserName: (name: string) => void;
  setAiName: (name: string) => void;
  setActiveTab: (tab: 'dashboard' | 'plan' | 'settings') => void;
  setShowOnboarding: (show: boolean) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isPlainMode,
  onboardingStep,
  setOnboardingStep,
  tempUserName,
  setTempUserName,
  tempAiName,
  setTempAiName,
  setUserName,
  setAiName,
  setActiveTab,
  setShowOnboarding
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-500 ${onboardingStep >= 2 ? 'pointer-events-none' : 'bg-background-glass backdrop-blur-md'}`}
    >
      {onboardingStep < 2 && (
        <div className={`w-full max-w-md p-8 rounded-3xl shadow-2xl text-center pointer-events-auto relative ${'bg-card text-primary'}`}>
          <button
            onClick={() => {
              localStorage.setItem('kane_onboarded_flag', 'true');
              setShowOnboarding(false);
            }}
            className="absolute top-4 right-4 p-2 text-muted hover:text-primary transition-colors"
            title="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        
        {/* Step 0: User Name */}
        {onboardingStep === 0 && (
          <div className="space-y-6 pt-2">
            <h2 className="text-3xl font-bold mb-2">{'ようこそ！'}</h2>
            <p className="text-lg mb-6">
              {'まずはあなたの名前を教えてください。'}
            </p>
            <input
              type="text"
              value={tempUserName || ''}
              onChange={(e) => setTempUserName(e.target.value)}
              placeholder={'お名前'}
              className={`w-full px-4 py-3 rounded-xl text-center font-bold outline-none mb-4 ${
                'bg-background border-2 border-border focus:border-accent text-primary'
              }`}
            />
            <button
              onClick={() => {
                if (tempUserName.trim()) {
                  setUserName(tempUserName.trim());
                  localStorage.setItem('kane_userName', tempUserName.trim());
                  setOnboardingStep(1);
                }
              }}
              disabled={!tempUserName.trim()}
              className={`w-full py-3 rounded-xl font-bold transition-all disabled:opacity-50 ${
                'bg-accent hover:bg-accent/80 text-white'
              }`}
            >
              次へ
            </button>
          </div>
        )}

        {/* Step 1: Assistant Name */}
        {onboardingStep === 1 && (
          <div className="space-y-6 pt-2">
            <h2 className="text-2xl font-bold mb-2">{'AIの名前'}</h2>
            <p className="text-lg mb-6">
              {'私（AIアシスタント）の名前を設定してください。'}
            </p>
            <input
              type="text"
              value={tempAiName || ''}
              onChange={(e) => setTempAiName(e.target.value)}
              placeholder={'AIの名前'}
              className={`w-full px-4 py-3 rounded-xl text-center font-bold outline-none mb-4 ${
                'bg-background border-2 border-border focus:border-accent text-primary'
              }`}
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (tempAiName.trim()) {
                    setAiName(tempAiName.trim());
                    localStorage.setItem('kane_aiName', tempAiName.trim());
                    localStorage.setItem('kane_onboarded_flag', 'true');
                    setShowOnboarding(false);
                  }
                }}
                disabled={!tempAiName.trim()}
                className="flex-1 py-3 rounded-xl font-bold transition-all disabled:opacity-50 bg-background border border-border hover:bg-card-hover text-muted text-xs"
              >
                チュートリアルをスキップ
              </button>
              <button
                onClick={() => {
                  if (tempAiName.trim()) {
                    setAiName(tempAiName.trim());
                    localStorage.setItem('kane_aiName', tempAiName.trim());
                    setOnboardingStep(2);
                  }
                }}
                disabled={!tempAiName.trim()}
                className="flex-1 py-3 rounded-xl font-bold transition-all disabled:opacity-50 bg-accent hover:bg-accent/80 text-white"
              >
                次へ
              </button>
            </div>
          </div>
        )}
      </div>
    )}

        {/* Step 2: Dashboard Tutorial */}
        {onboardingStep === 2 && (
          <div className="fixed bottom-24 left-4 right-4 z-[100] flex justify-center pointer-events-none">
            <div className={`w-full max-w-md p-6 rounded-3xl shadow-2xl pointer-events-auto ${'bg-card text-primary border-2 border-accent'}`}>
              <div className="flex items-center gap-4 mb-4">
                <LayoutDashboard className={`w-10 h-10 ${'text-accent'}`} />
                <h2 className="text-xl font-bold">{'ダッシュボード'}</h2>
              </div>
              <p className="text-sm leading-relaxed mb-6">
                {'ここでは、今月の収支状況を一目で確認できます。日々の支出を入力すると、自動的にグラフや残高に反映されます。'}
              </p>
              <button
                onClick={() => {
                  setOnboardingStep(3);
                  setActiveTab('plan');
                }}
                className={`w-full py-3 rounded-xl font-bold transition-all ${
                  'bg-accent hover:bg-accent/80 text-white'
                }`}
              >
                次へ
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Plan Tutorial */}
        {onboardingStep === 3 && (
          <div className="fixed bottom-24 left-4 right-4 z-[100] flex justify-center pointer-events-none">
            <div className={`w-full max-w-md p-6 rounded-3xl shadow-2xl pointer-events-auto ${'bg-card text-primary border-2 border-accent'}`}>
              <div className="flex items-center gap-4 mb-4">
                <TableProperties className={`w-10 h-10 ${'text-accent'}`} />
                <h2 className="text-xl font-bold">{'返済計画'}</h2>
              </div>
              <p className="text-sm leading-relaxed mb-6">
                {'将来の収支予測や、借金の返済スケジュールを表形式で確認できます。毎月の目標限度額を設定して、計画的に返済しましょう。'}
              </p>
              <button
                onClick={() => {
                  setOnboardingStep(4);
                  setActiveTab('dashboard');
                }}
                className={`w-full py-3 rounded-xl font-bold transition-all ${
                  'bg-accent hover:bg-accent/80 text-white'
                }`}
              >
                次へ
              </button>
            </div>
          </div>
        )}

        {/* Step 4: AI Advice Tutorial */}
        {onboardingStep === 4 && (
          <div className="fixed bottom-24 left-4 right-4 z-[100] flex justify-center pointer-events-none">
            <div className={`w-full max-w-md p-6 rounded-3xl shadow-2xl pointer-events-auto ${'bg-card text-primary border-2 border-accent'}`}>
              <div className="flex items-center gap-4 mb-4">
                <Bot className={`w-10 h-10 ${'text-accent'}`} />
                <h2 className="text-xl font-bold">{'AIアドバイス'}</h2>
              </div>
              <p className="text-sm leading-relaxed mb-6">
                {'AIがあなたの家計状況を分析し、的確なアドバイスを提供します。困ったときは相談してみましょう。'}
              </p>
              <button
                onClick={() => {
                  setOnboardingStep(5);
                  setActiveTab('settings');
                }}
                className={`w-full py-3 rounded-xl font-bold transition-all ${
                  'bg-accent hover:bg-accent/80 text-white'
                }`}
              >
                次へ
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Settings & Reset Tutorial */}
        {onboardingStep === 5 && (
          <div className="fixed bottom-24 left-4 right-4 z-[100] flex justify-center pointer-events-none">
            <div className={`w-full max-w-md p-6 rounded-3xl shadow-2xl pointer-events-auto ${'bg-card text-primary border-2 border-accent'}`}>
              <div className="flex items-center gap-4 mb-4">
                <Settings className={`w-10 h-10 ${'text-accent'}`} />
                <h2 className="text-xl font-bold">{'設定・リセット'}</h2>
              </div>
              <p className="text-sm leading-relaxed mb-6">
                {'設定画面では、名前の変更やデータのインポート/エクスポートが可能です。また、一番下には「リセットボタン」があり、全てのデータを初期化できます。'}
              </p>
              <button
                onClick={() => {
                  localStorage.setItem('kane_onboarded_flag', 'true');
                  setShowOnboarding(false);
                  setActiveTab('dashboard');
                }}
                className={`w-full py-3 rounded-xl font-bold transition-all ${
                  'bg-accent hover:bg-accent/80 text-white'
                }`}
              >
                {'始める'}
              </button>
            </div>
          </div>
        )}

    </motion.div>
  );
};
