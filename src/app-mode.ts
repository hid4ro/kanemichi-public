const explicitDemo = new URLSearchParams(globalThis.location?.search).get('mode') === 'demo';

function detectDemo() {
  try {
    if (explicitDemo) sessionStorage.setItem('app-mode', 'demo');
    return explicitDemo || sessionStorage.getItem('app-mode') === 'demo';
  } catch {
    return explicitDemo;
  }
}

export const isDemo = detectDemo();
export const storagePrefix = isDemo ? 'demo:kanemichi:' : 'kanemichi:';

export function appUrl() {
  return import.meta.env.VITE_KAKEIRO_URL || new URL('./', location.href).href;
}
