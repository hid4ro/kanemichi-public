import { isDemo } from './app-mode';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

let installEvent: InstallEvent | undefined;
if (!isDemo) {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event as InstallEvent;
  });
  const manifest = document.createElement('link');
  manifest.rel = 'manifest';
  manifest.href = new URL('manifest.webmanifest', document.baseURI).href;
  document.head.append(manifest);
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI)).catch(console.warn);
  }
}

export async function promptInstall() {
  if (!installEvent) return false;
  const event = installEvent;
  installEvent = undefined;
  await event.prompt();
  return true;
}

export function installHelp(userAgent: string, platform: string, touchPoints: number) {
  const ios = /iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && touchPoints > 1);
  const safari = /Version\/[\d.]+.*Safari\//.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
  return ios && safari
    ? 'Safari の共有メニューから「ホーム画面に追加」を選んでください。'
    : 'ブラウザーのメニューから「アプリをインストール」または「ホーム画面に追加」を選んでください。';
}
