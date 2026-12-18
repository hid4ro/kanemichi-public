import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { displayName, downloadBackup, listBackups, onAuthStateChange, signOut, supabase, uploadBackup } from './lib/supabase';
import { DemoSheet } from './DemoSheet';
import { LoginSheet } from './LoginSheet';
import { appUrl, isDemo, storagePrefix } from './app-mode';
import { parseBackup, type BackupData } from './backup-data';
import { offlineMessage } from './ai-consent';
import { needsBackupConsent } from './backup-account';

const autoKey = storagePrefix + 'backup-interval';
const accountKey = storagePrefix + 'last-backup-account';
const accountPrompt = 'この端末のデータは別のアカウントのものです。このアカウントに保存しますか？';
const intervals = [0, 5, 15, 30, 60, 120];

export function useCloudAccount(data: BackupData, restore: (data: BackupData) => void) {
  const [{ user, aiGeneration }, setAuth] = useState<{ user: User | null | undefined; aiGeneration: number }>({
    user: supabase ? undefined : null, aiGeneration: 0,
  });
  const account = useRef<string | null | undefined>(supabase ? undefined : null);
  const generation = useRef(0);
  const getAiAccount = () => account.current;
  const getAiGeneration = () => generation.current;
  const [panel, setPanel] = useState<'login' | 'backup'>();
  const [interval, setIntervalMinutes] = useState(() => Number(localStorage.getItem(autoKey)) || 0);
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const consent = useRef<{ from: string; to: string }>(undefined);
  const current = useRef(data);
  const saving = useRef(false);
  const saved = useRef({ id: '', payload: '' });
  current.current = data;

  useEffect(() => isDemo ? undefined : onAuthStateChange(next => {
    const nextAccount = next?.id ?? null;
    // Invalidate pending requests immediately, even if React batches multiple auth events.
    if (account.current !== nextAccount) generation.current += 1;
    account.current = nextAccount;
    setAuth({ user: next, aiGeneration: generation.current });
  }), []);
  useEffect(() => {
    consent.current = undefined;
    if (isDemo || !user) return;
    confirmAccount(user.id);
  }, [user?.id]);

  useEffect(() => {
    if (isDemo || !user || !interval) return;
    const timer = window.setInterval(() => void save(user, true), interval * 60000);
    return () => window.clearInterval(timer);
  }, [user?.id, interval]);

  function confirmAccount(account: string, automatic = false) {
    const previous = localStorage.getItem(accountKey);
    if (!previous || !needsBackupConsent(previous, account, consent.current)) return true;
    if (automatic || !window.confirm(accountPrompt)) return false;
    consent.current = { from: previous, to: account };
    return true;
  }

  async function save(account: User, automatic: boolean) {
    if (saving.current) return;
    if (!navigator.onLine) { if (!automatic) setNotice(offlineMessage); return; }
    if (!confirmAccount(account.id, automatic)) return;
    const payload = JSON.stringify(current.current);
    if (automatic && saved.current.id === account.id && saved.current.payload === payload) return;
    saving.current = true;
    setPending(true);
    try {
      const result = await uploadBackup(account.id, JSON.parse(payload), () => {
        localStorage.setItem(accountKey, account.id);
      });
      if (result.error) throw result.error;
      saved.current = { id: account.id, payload };
      setNotice('バックアップしました。');
      if (!automatic) setFiles((await listBackups(account.id)).map(file => file.name));
    } catch {
      setNotice('バックアップを保存できませんでした。');
    } finally {
      setPending(false);
      saving.current = false;
    }
  }

  async function run(action: () => Promise<void>) {
    if (!navigator.onLine) { setNotice(offlineMessage); return; }
    setPending(true);
    setNotice('');
    try {
      await action();
    } catch {
      setNotice('処理に失敗しました。入力内容や接続を確認してください。');
    } finally {
      setPending(false);
    }
  }

  function open(next: typeof panel) {
    setNotice('');
    setPanel(next);
    setFiles([]);
    if (next === 'backup' && user && !isDemo) {
      void run(async () => setFiles((await listBackups(user.id)).map(file => file.name)));
    }
  }

  const close = () => setPanel(undefined);
  const sheet = panel && (!isDemo && supabase && !user
    ? <LoginSheet close={close} notice={notice} />
    : <DemoSheet title={panel === 'login' ? 'ログイン' : 'クラウド同期'} close={close}>
      {isDemo ? <p>デモではログインしません。<a href={appUrl()} target="_blank" rel="noopener">アプリを開く</a>と使えます。</p>
        : !supabase ? <p>同期は準備中です</p>
        : user && (panel === 'login' ? <>
          <p>{displayName(user)}</p><button className="pill" disabled={pending} onClick={() => void run(async () => {
            const result = await signOut();
            if (result?.error) throw result.error;
            setNotice('ログアウトしました。');
          })}>ログアウト</button>
        </> : <div className="setting-form">
          <button className="pill primary" disabled={pending} onClick={() => void save(user, false)}>今すぐバックアップ</button>
          <label>自動バックアップの間隔<select value={interval} onChange={event => {
            const minutes = Number(event.target.value);
            setIntervalMinutes(minutes);
            localStorage.setItem(autoKey, String(minutes));
          }}>{intervals.map(minutes => <option key={minutes} value={minutes}>{minutes ? minutes + '分' : 'オフ'}</option>)}</select></label>
          <h3>クラウドから復元</h3>
          {!files.length && <p className="quiet">バックアップはありません。</p>}
          {files.map(name => <button key={name} className="pill" disabled={pending} onClick={() => {
            if (!window.confirm('選択したバックアップで端末の家計データを置き換えますか？')) return;
            void run(async () => {
              const result = await downloadBackup(user.id, name);
              if (result.error) throw result.error;
              const snapshot = parseBackup(await result.data.text());
              localStorage.setItem(accountKey, user.id);
              restore(snapshot);
              saved.current = { id: user.id, payload: JSON.stringify(snapshot) };
              setNotice('バックアップから復元しました。');
            });
          }}>{name.replace(/^backup_/, '').replace(/\.json$/, '')} を復元</button>)}
        </div>)}
      {notice && <p role="status">{notice}</p>}
    </DemoSheet>);

  return { open, sheet, signedIn: !!user, aiAccount: user?.id ?? (user === null ? null : undefined), getAiAccount, aiGeneration, getAiGeneration };
}
