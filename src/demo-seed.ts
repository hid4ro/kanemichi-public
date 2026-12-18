import { isDemo, storagePrefix as prefix } from './app-mode';
const versionKey = prefix + 'seedVersion';
const version = 2;

export function resetDemoSeed() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(prefix)) localStorage.removeItem(key);
  }
  localStorage.setItem(versionKey, String(version));
}

// Load before the ledger reads any saved demo data.
try {
  if (isDemo && !localStorage.getItem(versionKey)) {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('debt-demo:')) localStorage.setItem(prefix + key.slice('debt-demo:'.length), localStorage.getItem(key)!);
    }
  }
  if (isDemo && !(Number(localStorage.getItem(versionKey)) >= version)) resetDemoSeed();
} catch {
  // Storage access may be blocked by the browser.
}
