import React from 'react';
import { Monitor, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../../theme/useTheme';

interface ThemeSettingsProps {
  isPlainMode: boolean;
  isDark: boolean;
}

export default function ThemeSettings({ isPlainMode, isDark }: ThemeSettingsProps) {
  const { theme, setTheme } = useTheme();

  const options = [
    { id: 'system', label: '端末設定に合わせる', icon: Monitor },
    { id: 'light', label: 'ライト', icon: Sun },
    { id: 'dark', label: 'ダーク', icon: Moon },
  ] as const;

  return (
    <div className={`kane-card relative `}>
      <div className="flex flex-row justify-between items-center mb-6 gap-2">
        <h3 className="text-lg font-bold flex items-center gap-1.5 text-primary shrink-0">
          <Monitor className="w-5 h-5 text-accent shrink-0" />
          <span className="truncate">テーマ</span>
        </h3>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {options.map((option) => {
          const Icon = option.icon;
          const isActive = theme === option.id;
          return (
            <button
              key={option.id}
              onClick={() => setTheme(option.id)}
              className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                isActive
                  ? ('border-accent bg-accent/5 text-accent')
                  : ('border-border bg-card text-muted hover:border-accent/50 hover:text-primary')
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'animate-pulse' : ''}`} />
              <span className="text-[10px] font-bold">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
