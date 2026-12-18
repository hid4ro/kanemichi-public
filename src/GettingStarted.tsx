import { useLayoutEffect, useRef, useState } from 'react';
import { isDemo } from './app-mode';
import { useBackClose } from './back-close';
import type { Tab } from './DemoNavigation';

export const tour = [
  ['ようこそ！', 'まずはあなたの名前を教えてください。設定からいつでも変えられます。', 'now', '.demo-tabs'],
  ['今月の残り', '今月の支出と予算の残りを確認できます。記録すると残りとグラフに反映されます。', 'now', '.tank'],
  ['支出を記録', '支出の内容と金額を入力し、ジャンルと支払い方法を選んで記録します。', 'now', '.quick-bar'],
  ['支出カレンダー', '日を選ぶと、その日の支出に絞り込めます。記録もその日付に入ります。', 'now', '.heat-calendar'],
  ['返済計画', '月ごとの収支と完済予定を確認できます。月の上限や内訳は計画から編集できます。', 'plan', '.plan-roadmap'],
  ['AIアドバイス', '家計について相談できます。家計の内容をAIに送る前に確認します。', 'now', '.ledger-comment'],
  ['支出を分析', '月を切り替えながら、ジャンル別の支出と支払い方法を確認できます。', 'analysis', '.analysis-selector'],
  ['固定費と借入', '毎月の固定費や借入を設定します。借入ごとに今月の返済も記録できます。', 'settings', '#panel-settings .card'],
  ['設定とデータ管理', 'メニューで名前や表示を変えられます。「データ管理」から記録をJSONで保存・復元できます。', 'now', '#app-menu'],
  ['ホーム画面に追加', 'メニューの「ホーム画面に追加」から、次回はホーム画面のアイコンで開けます。', 'now', '#app-menu'],
] as const;

export function GettingStarted({ select, close, name, saveName }: {
  select: (tab: Tab) => void; close: () => void; name: string; saveName: (name: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(name);
  const dialog = useRef<HTMLDialogElement>(null);
  const spotlight = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const selectRef = useRef(select);
  selectRef.current = select;
  const steps = isDemo ? tour.slice(0, -1) : tour;
  const [title, body, tab, selector] = steps[step];
  useBackClose(close);

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  useLayoutEffect(() => {
    selectRef.current(tab);
    const frame = requestAnimationFrame(() => {
      document.querySelector(selector)?.scrollIntoView({ block: 'center', behavior: 'instant' });
      place();
    });
    function place() {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      if (!rect || !spotlight.current || !bubble.current) return;
      const left = Math.max(4, rect.left - 4);
      const top = Math.max(4, rect.top - 4);
      const bottom = Math.min(innerHeight - 4, rect.bottom + 4);
      Object.assign(spotlight.current.style, {
        left: left + 'px', top: top + 'px',
        width: Math.max(0, Math.min(innerWidth - 4, rect.right + 4) - left) + 'px',
        height: Math.max(0, bottom - top) + 'px',
      });
      const height = bubble.current.offsetHeight;
      bubble.current.style.top = Math.max(8, Math.min(innerHeight - height - 8,
        bottom + height + 12 < innerHeight ? bottom + 8 : top - height - 8)) + 'px';
    }
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [step, tab, selector]);

  return <dialog ref={dialog} role="dialog" className="tour-dialog" aria-labelledby="tour-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div ref={spotlight} className="tour-spotlight" aria-hidden="true" />
    <div ref={bubble} className="card tour-bubble">
      <span aria-live="polite">{step + 1} / {steps.length}</span>
      <h2 id="tour-title">{title}</h2>
      <p>{step === 0 && isDemo ? '支出の記録から返済計画まで、実際の画面を見ながら案内します。' : body}</p>
      <form onSubmit={event => {
        event.preventDefault();
        if (step === 0 && !isDemo && draft.trim()) saveName(draft.trim());
        if (step + 1 === steps.length) close();
        else setStep(step + 1);
      }}>
        {step === 0 && !isDemo && <label>お名前<input value={draft} maxLength={50} onChange={event => setDraft(event.target.value)} /></label>}
        <div className="tour-actions">
          <button type="button" className="pill" onClick={close}>スキップ</button>
          <button type="button" className="pill" disabled={!step} onClick={() => setStep(step - 1)}>戻る</button>
          <button className="pill primary">{step + 1 === steps.length ? '完了' : '次へ'}</button>
        </div>
      </form>
    </div>
  </dialog>;
}
