import { useEffect, useState } from 'react';
import { isDemo, storagePrefix } from './app-mode';

export const consentIntro = 'AIを使うときだけ、次の内容を Cloudflare Workers AI に送ります。';
export const consentItems: [string, string][] = [
  ['AI相談', '対象月、収入・支払い・残高、カテゴリ別の合計。独自カテゴリの名前は「独自カテゴリ1」などに置き換えます。続けて質問するときは、質問文と直近12件までのやりとりも送ります。'],
  ['月のメモ', '対象月、収入・支払い・残高。'],
  ['CSVの照合', 'CSVの行（日付・名称・金額）と、明細の各行の日付から前後3日に入る、現金払い以外の支出（日付・メモ・金額）、標準カテゴリのID。支出のIDは仮の番号に置き換えます。'],
];
export const consentClosing = 'Cloudflare は送った内容を保存せず、AIの学習にも使いません。';
export const consentExplanation = [consentIntro, ...consentItems.map(([name, sent]) => name + '：' + sent), consentClosing].join('\n');
const legacyConsentKey = storagePrefix + 'ai-consent';
export const workersYes = 'workers-v2-yes';
export const workersNo = 'workers-v2-no';
type ConsentAnswer = '' | typeof workersYes | typeof workersNo;
export type AiAccount = string | null | undefined;
const consentKey = (account: string | null) => legacyConsentKey + ':' + (account === null ? 'guest' : 'user:' + account);

function removeLegacyAiConsent() {
  try {
    localStorage.removeItem(legacyConsentKey);
    localStorage.removeItem(consentKey(null));
  } catch { /* Storage may be disabled. */ }
}

export const offlineMessage = 'オフラインでは使えません。';
export const aiOffMessage = 'AIは今は使えません。端末の中の機能はそのまま使えます。';
export const unavailableMessage = isDemo
  ? 'AIが混み合っているか、利用上限に達しています。時間をおいてもう一度お試しください。'
  : 'AIを利用できませんでした。';
export const aiNotConfigured = 'このサイトでは、AIの準備がまだできていません。AI相談・月のメモ・CSVの照合は、この端末の中で見直しのヒントや下書きを出します。';

class AiRequestError extends Error {
  constructor(readonly reason: unknown) { super(unavailableMessage); }
}

export function aiErrorMessage(error: unknown, fallback = '') {
  if (error instanceof AiRequestError) {
    if (error.reason === 'no-key') return aiOffMessage + fallback;
    if (error.reason === 'quota') return '今日の無料のAI枠を使い切りました。朝9時にまた使えます。' + fallback;
    if (error.reason === 'busy') return 'AIが混み合っていました。' + fallback;
  }
  return unavailableMessage + fallback;
}

let statusRequest: Promise<boolean> | undefined;

export function usePersonalAi() {
  const [personal, setPersonal] = useState(false);
  useEffect(() => {
    if (isDemo) return;
    removeLegacyAiConsent();
    statusRequest ??= fetch('/api/ai-status', { signal: AbortSignal.timeout(5000) })
      .then(async response => response.ok && (await response.json())?.personal === true)
      .catch(() => false);
    let active = true;
    void statusRequest.then(enabled => { if (active) setPersonal(enabled); });
    return () => { active = false; };
  }, []);
  return personal;
}

export const noAiReason = (personal: boolean) => personal ? 'AIを使わない設定になっています。' : 'このサイトでは、AIの準備がまだできていません。';

export function storedAiConsent(account: AiAccount): ConsentAnswer {
  if (isDemo || account === undefined) return '';
  removeLegacyAiConsent();
  try {
    const storage = account === null ? sessionStorage : localStorage;
    const answer = storage.getItem(consentKey(account));
    return answer === workersYes || answer === workersNo ? answer : '';
  } catch {
    return '';
  }
}

export function setAiConsent(account: AiAccount, answer: string) {
  if (isDemo || account === undefined) return;
  removeLegacyAiConsent();
  const key = consentKey(account);
  const storage = account === null ? sessionStorage : localStorage;
  if (answer === workersYes || answer === workersNo) storage.setItem(key, answer);
  else storage.removeItem(key);
}

export function allowPersonalAi(personal: boolean, account: AiAccount) {
  if (isDemo || !personal || account === undefined || !navigator.onLine) return false;
  try {
    const answer = storedAiConsent(account);
    if (answer) return answer === workersYes;
    const accepted = window.confirm(consentExplanation + '\nAIへの送信を許可しますか？ 許可しない場合も端末内の機能を使えます。');
    setAiConsent(account, accepted ? workersYes : workersNo);
    return accepted;
  } catch {
    return false;
  }
}

export async function requestAi(path: string, payload: unknown, signal?: AbortSignal) {
  if (isDemo !== (path === '')) throw new AiRequestError('no-key');
  const response = await fetch('/api/ai' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload), signal: signal ?? AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new AiRequestError(!isDemo || response.status === 503 ? body?.reason : undefined);
  }
  if (response.headers.get('X-Reconcile-Mode') === 'fallback') throw new Error(unavailableMessage);
  return response;
}
