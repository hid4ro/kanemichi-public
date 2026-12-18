import React from 'react';
import { Settings, Sparkles } from 'lucide-react';

interface ProfileSettingsProps {
  isPlainMode: boolean;
  userName: string;
  setUserName: (name: string) => void;
  aiName: string;
  setAiName: (name: string) => void;
  onOpenOnboarding?: () => void;
}

export default function ProfileSettings({
  isPlainMode,
  userName,
  setUserName,
  aiName,
  setAiName,
  onOpenOnboarding
}: ProfileSettingsProps) {
  return (
    <div className={`bg-card border-border border rounded-3xl p-6`}>
      <div className="flex flex-row justify-between items-center mb-6 gap-2">
        <h3 className="text-lg font-bold flex items-center gap-1.5 text-primary shrink-0">
          <Settings className="w-5 h-5 text-accent shrink-0" />
          <span className="truncate">{"プロフィール設定"}</span>
        </h3>
      </div>
      <div className="grid grid-cols-1 gap-6">
        <div>
          <label className={`block text-[10px] font-semibold mb-2 ${'text-muted'}`}>
            {"あなたの名前"}
          </label>
          <input 
            type="text" 
            value={userName || ''} 
            onChange={(e) => {
              setUserName(e.target.value);
              localStorage.setItem('kane_userName', e.target.value);
            }}
            placeholder="名前を入力"
            className={`w-full ${'bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent'}`} 
          />
        </div>
        <div>
          <label className={`block text-[10px] font-semibold mb-2 ${'text-muted'}`}>
            {"AIの名前"}
          </label>
          <input 
            type="text" 
            value={aiName || ''} 
            onChange={(e) => {
              setAiName(e.target.value);
              localStorage.setItem('kane_aiName', e.target.value);
            }}
            placeholder="AIの名前を入力"
            className={`w-full ${'bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent'}`} 
          />
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              if (onOpenOnboarding) {
                onOpenOnboarding();
              } else {
                localStorage.removeItem('kane_onboarded_flag');
                window.location.reload();
              }
            }}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold border border-accent/40 text-accent hover:bg-accent/10 transition-colors flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>最初の名前入力・チュートリアルを開く</span>
          </button>
        </div>
      </div>
    </div>
  );
}
