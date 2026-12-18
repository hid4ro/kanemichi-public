import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Bot, SendHorizontal, X } from 'lucide-react';
import { monthLabel } from '../DemoSheet';
import { isDemo } from '../app-mode';
import { useBackClose } from '../back-close';
import type { useCloudAccount } from '../DemoAuth';
import { aiErrorMessage, allowPersonalAi, noAiReason, offlineMessage, requestAi, unavailableMessage } from '../ai-consent';

import { aiMonth, demoQuestions, type DemoQuestion } from '../demo-questions';

import { requestMonthAdvice, type AiTurn as Message, type MonthlyAmounts } from '../personal-ai-requests';
import type { Expense } from '../types/finance';
const localAdvice = '今月の支出履歴を開いて、固定費と日々の買い物を見比べてみましょう。';
// Hints used when AI is not available, picked by what the question is about.
const localReply = (message: string) => /カード|引き落とし/.test(message) ? 'カード払いは翌月の口座収支に反映されます。返済計画で翌月の「前月のカード」を開いて確認しましょう。'
  : /借入|借金|返済/.test(message) ? '返済計画の「毎月の追加返済」を動かすと、完済予定がどれだけ変わるかを比べられます。'
    : '分析で月を切り替え、金額の大きいジャンルから記録を見直してみましょう。';

export function useMonthAdvice(personal: boolean,
  { aiGeneration, getAiGeneration, getAiAccount }: Pick<ReturnType<typeof useCloudAccount>, 'aiGeneration' | 'getAiGeneration' | 'getAiAccount'>,
  context: (month: string) => { amounts: MonthlyAmounts; expenses: Expense[] },
) {
  const [month, setMonth] = useState('');
  const [history, setHistory] = useState<Message[]>([]);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState('');
  const request = useRef<AbortController>(null);
  useEffect(() => () => request.current?.abort(), []);
  function close() {
    request.current?.abort();
    setMonth('');
    setPending(false);
    setDraft('');
    setNotice('');
  }

  useLayoutEffect(() => {
    if (!isDemo) close();
  }, [aiGeneration]);

  async function send(key: string, message: string, previous: Message[], question?: DemoQuestion) {
    const generation = getAiGeneration();
    if (generation !== aiGeneration) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
    const conversation: Message[] = [...previous, { role: 'user', text: message }];
    setMonth(key);
    setHistory(conversation);
    setPending(true);
    setNotice('');
    setDraft('');
    let text = localAdvice;
    let status = '';
    try {
      if (!navigator.onLine) {
        status = offlineMessage + '代わりに見直しのヒントを出しました。';
        text = question || previous.length ? localReply(message) : localAdvice;
      } else if (isDemo) {
        const month = aiMonth(key);
        const response = await requestAi('', question
          ? { task: 'p14-ask', input: { month, question } }
          : { task: 'p14-advice', input: { month } }, signal);
        const result = await response.json();
        if (result.mode !== 'ai' || typeof result.text !== 'string' || !result.text.trim()) throw new Error(unavailableMessage);
        text = result.text;
      } else if (!allowPersonalAi(personal, getAiAccount())) {
        status = noAiReason(personal) + '代わりに見直しのヒントを出しました。';
        if (previous.length) text = localReply(message);
      } else {
        const { amounts, expenses } = context(key);
        const response = await requestMonthAdvice(amounts, expenses, message, previous, signal);
        const stream = await response.text();
        if (stream.includes('data: {"error":')) throw new Error(unavailableMessage);
        text = stream.split('\n').filter(line => line.startsWith('data: {')).map(line => JSON.parse(line.slice(6)).text ?? '').join('').trim();
        if (!text) throw new Error(unavailableMessage);
      }
    } catch (error) {
      text = previous.length ? localReply(message) : localAdvice;
      status = aiErrorMessage(error, '代わりに見直しのヒントを出しました。');
    }
    if (!controller.signal.aborted && generation === getAiGeneration()) {
      setHistory([...conversation, { role: 'model', text }]);
      setNotice(status);
      setPending(false);
    }
  }

  const ask = (key: string) => void send(key, monthLabel(key) + 'の家計について教えてください。', []);
  const sheet = month && <AdviceChat title={monthLabel(month)} history={history.slice(1)} pending={pending} notice={notice}
    draft={draft} setDraft={setDraft} close={close}
    selectQuestion={question => { if (!pending) void send(month, demoQuestions[question], history, question); }}
    submit={() => { if (draft.trim() && !pending) void send(month, draft.trim(), history); }} />;

  return { ask, pending, sheet };
}

// The original app's chat: advisor on the left, the user on the right, a one-line input with a send button.
function AdviceChat({ title, history, pending, notice, draft, setDraft, close, submit, selectQuestion }: {
  title: string; history: Message[]; pending: boolean; notice: string;
  draft: string; setDraft: (value: string) => void; close: () => void; submit: () => void;
  selectQuestion: (question: DemoQuestion) => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useBackClose(close);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [history.length, pending, notice]);
  return <dialog ref={dialog} className="advice-chat card" aria-labelledby={id}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <header className="advice-chat-head">
      <span className="advice-avatar" aria-hidden="true"><Bot size={20} /></span>
      <div><h2 id={id}>アドバイザー</h2><small className="quiet">{title}の家計について</small></div>
      <button className="icon-button" aria-label="閉じる" onClick={close}><X size={20} /></button>
    </header>
    <div className="advice-log" aria-live="polite">
      {isDemo && <p className="advice-demo-note quiet">架空の家計データを、本物のAI（Gemini）が読んで答えています。</p>}
      {notice && <p className="advice-notice" role="status">{notice}</p>}
      {history.map(({ role, text }, index) => <div key={index} className={'advice-message ' + role}>
        <small>{role === 'user' ? 'わたし' : 'アドバイザー'}</small>
        <p>{text}</p>
      </div>)}
      {pending && <div className="advice-message model"><small>アドバイザー</small><p className="advice-typing" aria-label="考え中"><i /><i /><i /></p></div>}
      <div ref={end} />
    </div>
    {isDemo ? <div className="advice-questions">
      {(Object.keys(demoQuestions) as DemoQuestion[]).map(question =>
        <button type="button" className="pill" key={question} disabled={pending}
          onClick={() => selectQuestion(question)}>{demoQuestions[question]}</button>)}
    </div> : <form className="advice-input" onSubmit={event => { event.preventDefault(); submit(); }}>
      <input value={draft} maxLength={2000} onChange={event => setDraft(event.target.value)}
        placeholder="続けて質問する" aria-label="質問" enterKeyHint="send" />
      <button className="advice-send" aria-label="送信" disabled={pending || !draft.trim()}><SendHorizontal size={20} /></button>
    </form>}
  </dialog>;
}
