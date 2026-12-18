import { useRef, useState } from 'react';
import { DemoSheet } from './DemoSheet';
import { signInWith, type LoginProvider } from './lib/supabase';

const providers = [
  { provider: 'google', label: 'Google でログイン' },
  { provider: 'github', label: 'GitHub でログイン' },
] as const;

export function LoginSheet({ close, notice }: { close: () => void; notice?: string }) {
  const [pending, setPending] = useState<LoginProvider>();
  const [error, setError] = useState('');
  const redirecting = useRef(false);

  async function start(provider: LoginProvider) {
    if (redirecting.current) return;
    if (!navigator.onLine) {
      setError('オフラインではログインできません。');
      return;
    }
    redirecting.current = true;
    setPending(provider);
    setError('');
    try {
      await signInWith(provider);
    } catch {
      redirecting.current = false;
      setPending(undefined);
      setError('ログインを始められませんでした。少し時間をおいてもう一度お試しください。');
    }
  }

  return <DemoSheet title="ログインして同期" close={() => { if (!redirecting.current) close(); }} hideClose>
    <p>家計簿のデータをクラウドにバックアップして、ほかの端末で復元できます。</p>
    <div className="login-providers">
      {providers.map(({ provider, label }) => (
        <button key={provider} type="button" className="pill" disabled={Boolean(pending)}
          onClick={() => void start(provider)}>
          {pending === provider ? '移動しています…' : label}
        </button>
      ))}
    </div>
    {notice && !pending && !error && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    <button type="button" className="login-cancel quiet" disabled={Boolean(pending)} onClick={close}>キャンセル</button>
  </DemoSheet>;
}
