import React, { useState, useEffect } from 'react';
import { Database, Download, Upload, Trash2, RefreshCw, Cloud, CheckCircle2, LogOut } from 'lucide-react';
import { displayName, listBackups, supabase } from '../../../lib/supabase';
import { LoginSheet } from '../../../LoginSheet';

interface DataManagementSettingsProps {
  isPlainMode: boolean;
  exportData: (isAuto?: boolean) => void;
  importData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoBackupEnabled: boolean;
  setAutoBackupEnabled: (enabled: boolean) => void;
  autoBackupInterval: number;
  setAutoBackupInterval: (interval: number) => void;
  supabaseUser: any;
  handleLogout: () => Promise<void>;
  lastBackupTime: string | null;
  restoreFromSupabaseStorage: (filename?: string) => void;
  setShowResetConfirm: (show: boolean) => void;
}

export default function DataManagementSettings({
  isPlainMode,
  exportData,
  importData,
  autoBackupEnabled,
  setAutoBackupEnabled,
  autoBackupInterval,
  setAutoBackupInterval,
  supabaseUser,
  handleLogout,
  lastBackupTime,
  restoreFromSupabaseStorage,
  setShowResetConfirm
}: DataManagementSettingsProps) {
  const [showLogin, setShowLogin] = useState(false);
  const [backups, setBackups] = useState<any[]>([]);
  const [isFetchingBackups, setIsFetchingBackups] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<string>('');

  useEffect(() => {
    if (supabaseUser) {
      setIsFetchingBackups(true);
      listBackups(supabaseUser.id)
        .then(data => {
          setBackups(data || []);
          if (data && data.length > 0) {
            setSelectedBackup(data[0].name);
          }
        })
        .catch(console.error)
        .finally(() => setIsFetchingBackups(false));
    }
  }, [supabaseUser, lastBackupTime]); // Refetch when lastBackupTime changes (new backup uploaded)

  return (
    <div className={`kane-card relative `}>
      <div className="flex flex-row justify-between items-center mb-6 gap-2">
        <h3 className="text-lg font-bold flex items-center gap-1.5 text-primary shrink-0">
          <Database className="w-5 h-5 text-accent shrink-0" />
          <span className="truncate">{'データ管理'}</span>
        </h3>
      </div>
      
      <div className="grid grid-cols-1 gap-4 items-start">
        <div className="space-y-4">
          <div className="flex gap-2">
            <button onClick={() => exportData(false)} className={`flex-1 ${'bg-accent hover:bg-accent/80 text-white font-bold py-2 px-4 rounded-xl transition-all text-sm flex items-center justify-center gap-2'}`}>
              <Download className="w-4 h-4" /> {'エクスポート'}
            </button>
            <label className={`flex-1 ${'bg-card hover:bg-card/80 text-primary border border-border font-bold py-2 px-4 rounded-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer overflow-hidden'}`}>
              <Upload className="w-4 h-4" /> {'インポート'}
              <input type="file" accept=".json" className="hidden" onChange={importData} />
            </label>
          </div>

          {/* Supabase Cloud Backup */}
          <div className={`p-4 rounded-2xl ${'bg-card'}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-accent" />
              <span className="font-semibold text-sm text-primary">{'クラウドバックアップ'}</span>
            </div>
            {supabaseUser && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-success flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {displayName(supabaseUser)}
                </span>
                <button 
                  onClick={handleLogout}
                  className="text-[10px] font-bold text-destructive/80 hover:underline flex items-center gap-1"
                >
                  <LogOut className="w-3 h-3" />
                  {'ログアウト'}
                </button>
              </div>
            )}
          </div>

          {!supabaseUser ? (
            supabase ? <>
              <button type="button" className="pill" onClick={() => setShowLogin(true)}>ログイン</button>
              {showLogin && <LoginSheet close={() => setShowLogin(false)} />}
            </> : <p>同期は準備中です</p>
          ) : (
            <div className="mb-4 space-y-3">
              <div className="flex flex-col gap-2 bg-background/50 p-2.5 rounded-lg border border-border/50">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${'text-muted'}`}>{'最終バックアップ:'}</span>
                  <span className={`text-xs font-mono font-bold ${'text-primary'}`}>{lastBackupTime || ('なし')}</span>
                </div>
                {backups.length > 0 && (
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                    <span className={`text-xs font-bold ${'text-muted'}`}>{'復元データ:'}</span>
                    <select
                      value={selectedBackup}
                      onChange={(e) => setSelectedBackup(e.target.value)}
                      className={`text-xs bg-card border rounded p-1 max-w-[150px] truncate ${'border-border text-primary'}`}
                    >
                      {backups.map(b => {
                        let label = b.name;
                        if (b.name === 'backup.json') {
                          label = '初期バックアップ (backup.json)';
                        } else {
                          // Extract time from 'backup_2026-04-23T05-56-00-000Z.json'
                          const match = b.name.match(/backup_(.*?)\.json/);
                          if (match) {
                            const rawTime = match[1];
                            // Parse the ISO string with hyphens replaced back to original format
                            const parts = rawTime.split('T');
                            if (parts.length === 2) {
                              const timeParts = parts[1].split('-');
                              if (timeParts.length >= 3) {
                                let reconstructedTime = `${timeParts[0]}:${timeParts[1]}:${timeParts[2]}`;
                                if (timeParts[3]) {
                                  reconstructedTime += `.${timeParts[3]}`;
                                } else if (!reconstructedTime.endsWith('Z')) {
                                  reconstructedTime += 'Z';
                                }
                                const isoString = `${parts[0]}T${reconstructedTime}`;
                                
                                try {
                                  const date = new Date(isoString);
                                  if (!isNaN(date.getTime())) {
                                    // Use format like "2026/04/23 14:56:00"
                                    label = date.toLocaleString('ja-JP', {
                                      year: 'numeric',
                                      month: '2-digit',
                                      day: '2-digit',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      second: '2-digit'
                                    });
                                  }
                                } catch(e) {
                                  // Fallback below
                                }
                              }
                            }
                            // Fallback if parsing failed
                            if (label === b.name) {
                              label = rawTime.replace('T', ' ').replace(/-/g, '/').replace(/\/(?=\d\d$)/, ':').replace(/\/(?=\d\d$)/, ':');
                            }
                          }
                        }
                        return (
                          <option key={b.name} value={b.name}>{label}</option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>
              <button
                onClick={() => restoreFromSupabaseStorage(selectedBackup)}
                disabled={isFetchingBackups || backups.length === 0}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  'bg-card hover:bg-card/80 text-primary border border-border disabled:opacity-50'
                }`}
              >
                <Upload className="w-4 h-4 rotate-180" />
                {'クラウドから復元'}
              </button>
            </div>
          )}

          <p className={`text-[10px] leading-relaxed mt-4 font-semibold ${'text-muted'}`}>
            {'自動バックアップ時にクラウドへデータを保存します。'}
          </p>
        </div>

        {/* Auto Backup Settings */}
        <div className={`p-4 rounded-2xl ${'bg-card'}`}>
          <div className={`flex items-center justify-between ${autoBackupEnabled ? 'mb-4' : 'mb-0'}`}>
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-accent-secondary" />
              <span className="font-semibold text-sm text-primary">{'自動バックアップ'}</span>
            </div>
            <button
              onClick={() => setAutoBackupEnabled(!autoBackupEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                autoBackupEnabled ? 'bg-accent' : 'bg-card border border-border'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${autoBackupEnabled ? 'bg-white translate-x-6' : 'bg-muted translate-x-1'}`} />
            </button>
          </div>

          {autoBackupEnabled && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 animate-in fade-in slide-in-from-top-2">
              <span className={`text-xs font-semibold whitespace-nowrap ${'text-muted'}`}>{'間隔:'}</span>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 30, 60].map((interval) => (
                  <button
                    key={interval}
                    onClick={() => setAutoBackupInterval(interval)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      autoBackupInterval === interval
                        ? 'bg-accent text-white shadow-[0_0_8px_var(--accent)]'
                        : `bg-card text-secondary border hover:border-accent ${'border-border'}`
                    }`}
                  >
                    {interval}{'分'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      <div className={`mt-4 pt-4 border-t ${'border-border'}`}>
        <h4 className="text-xs font-bold mb-3 text-destructive">
          {'危険な操作'}
        </h4>
        <button 
          onClick={() => setShowResetConfirm(true)} 
          className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${'bg-destructive hover:bg-destructive/90 text-white'}`}
        >
          <Trash2 className="w-5 h-5" />
          {'すべてのデータをリセット'}
        </button>
      </div>
      </div>
    </div>
  );
}
