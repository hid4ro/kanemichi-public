import { isDemo } from './app-mode';
import { allowPersonalAi, offlineMessage, type AiAccount } from './ai-consent';
import type { Categories } from './CategoryFields';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { X } from 'lucide-react';
import Papa from 'papaparse';
import { expenseDate, money, reconcile, sampleFor, type CsvItem } from './ledger-data';
import { sampleStatementCsv, statementCsvItems, statementCsvOptions } from './statement-csv';
import type { Expense } from './types/finance';
import { useBackClose } from './back-close';

type Result = NonNullable<Awaited<ReturnType<typeof reconcile>>>;

function downloadSampleStatement(rows: CsvItem[]) {
  const blob = new Blob([sampleStatementCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sample-card-statement.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function LedgerReconcile({ open, close, month, expenses, add, apply, categories, personalAiEnabled, getAiAccount, getAiGeneration }: {
  open: boolean; close: () => void; month: string; expenses: Expense[]; categories: Categories;
  personalAiEnabled: boolean; getAiAccount: () => AiAccount; getAiGeneration: () => number;
  add: (item: CsvItem) => string;
  apply: (expenses: Expense[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [useAi, setUseAi] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [run, setRun] = useState(0);
  const [added, setAdded] = useState<Record<number, string>>({});
  const [paths, setPaths] = useState<{ d: string; start: number }[]>([]);
  const [manual, setManual] = useState<Record<string, { index: number; note: string }>>({});
  const [removed, setRemoved] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const matches = result?.matches ?? [];
  const additions = result?.additions ?? [];

  useBackClose(close, open);
  useLayoutEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  useLayoutEffect(() => {
    const element = grid.current;
    if (!open || !element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const next = Array.from(element.querySelectorAll<HTMLElement>('[data-pair]')).flatMap(left => {
        const partner = Array.from(element.querySelectorAll<HTMLElement>('[data-expense]'))
          .find(right => right.dataset.expense === left.dataset.pair);
        if (!partner) return [];
        const a = left.getBoundingClientRect();
        const b = partner.getBoundingClientRect();
        const start = a.right - bounds.left;
        const end = b.left - bounds.left;
        const y1 = a.top + a.height / 2 - bounds.top;
        const y2 = b.top + b.height / 2 - bounds.top;
        const mid = (start + end) / 2;
        const bend = y1 === y2 ? 8 : 0;
        return [{ start, d: `M${start},${y1} C${mid},${y1 - bend} ${mid},${y2 + bend} ${end},${y2}` }];
      });
      setPaths(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.querySelectorAll('.match-row').forEach(row => observer.observe(row));
    return () => observer.disconnect();
  }, [open, result, expenses, added, manual]);

  async function load(rows: CsvItem[], source: 'sample' | 'file', generation = getAiGeneration()) {
    const isCurrent = () => generation === getAiGeneration();
    if (pending || !isCurrent()) return;
    if (!rows.length) {
      setNotice('金額を読み取れる明細がありません。');
      return;
    }
    setPending(true);
    setNotice(useAi && !navigator.onLine ? offlineMessage : '');
    setResult(null);
    setAdded({});
    setManual({});
    setRemoved({});
    try {
      const next = await reconcile(rows, expenses, source === 'sample' ? { source, month } : {
        source, month, categories,
        useAi: useAi && allowPersonalAi(personalAiEnabled, getAiAccount()),
      }, isCurrent);
      if (!next || !isCurrent()) return;
      setSelected(Object.fromEntries(next.matches.map(match => [match.appExpenseId, match.confidence === 'high'])));
      setRun(value => value + 1);
      setResult(next);
    } finally {
      setPending(false);
    }
  }

  function upload(uploaded: File) {
    setPending(true);
    const generation = getAiGeneration();
    Papa.parse<Record<string, string>>(uploaded, {
      ...statementCsvOptions,
      complete: parsed => {
        setPending(false);
        void load(statementCsvItems(parsed.data), 'file', generation);
      },
      error: () => {
        setPending(false);
        if (generation === getAiGeneration()) setNotice('CSVの読み込みに失敗しました。');
      },
    });
  }

  const suggestions = matches.filter(match => match.proposedAction !== 'none');
  const additionPairs = { ...added, ...Object.fromEntries(Object.entries(manual).map(([id, { index }]) => [index, id])) };
  const pairIds = new Set([...matches.map(match => match.appExpenseId), ...Object.values(additionPairs)]);
  const canApply = suggestions.length || Object.keys(manual).length || Object.values(removed).some(Boolean);
  const badge = (index: number) => <span className="match-badge">↔ 一致 <span className="num">{index + 1}</span></span>;
  const appIndex = (id: string) => {
    const i = matches.findIndex(match => match.appExpenseId === id);
    return i >= 0 ? i : matches.length + Number(Object.keys(additionPairs).find(key => additionPairs[key] === id));
  };
  function shortDate(value: string) {
    if (!/^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(value)) return value;
    const date = expenseDate(value, month);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
  const sample = isDemo ? sampleFor(month) : [];
  const csvRow = (item: CsvItem, index: number, pair?: string) => <div className={`match-row ${pair ? 'is-match' : 'is-unmatched'}`} data-pair={pair}>
    <div><small className="num">{item.date}</small><div>{item.name}</div>{pair ? badge(index) : <small className="unmatched-label">未一致</small>}</div>
    <strong className="num">{money(item.amount)}</strong>
  </div>;

  return <dialog ref={dialog} className="reconcile-sheet" aria-labelledby="reconcile-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="reconcile-content">
      <header className="reconcile-header">
        <div><h1 id="reconcile-title">明細の照合</h1>{result && <small className="quiet">{result.engine}</small>}</div>
        <div className="reconcile-actions">
          {isDemo && <div className="sample-action"><button className="pill primary" disabled={pending || !sample.length} onClick={() => void load(sample, 'sample')}>サンプルCSVを読み込む</button><small className="quiet">このサンプルだけをAIで照合します。AIを使えない時は金額で照らし合わせます</small></div>}
          <button className="pill" disabled={pending} onClick={() => file.current?.click()}>CSVファイルを選択</button>
          {isDemo ? <button type="button" className="reconcile-download" onClick={() => downloadSampleStatement(sample)}>サンプルのCSVをダウンロード</button>
            : personalAiEnabled && <label><input type="checkbox" checked={useAi} onChange={event => setUseAi(event.target.checked)} />AIで照合</label>}
          <input type="file" accept=".csv,text/csv" ref={file} hidden onChange={event => {
            const uploaded = event.currentTarget.files?.[0];
            if (uploaded) upload(uploaded);
            event.currentTarget.value = '';
          }} />
        </div>
        <button className="icon-button" onClick={close} aria-label="閉じる"><X size={24} /></button>
      </header>
      {pending && <p role="status">金額を照合中です...</p>}
      {notice && <p role="status">{notice}</p>}
      {result && <>
        <div className="match-grid" ref={grid}>
          <section><h2>カードの明細</h2>
            {matches.map((match, i) => <div key={`match-${i}`}>{csvRow(match.csvItem, i, match.appExpenseId)}</div>)}
            {additions.map((addition, i) => <div key={`addition-${i}`}>{csvRow(addition.csvItem, matches.length + i, additionPairs[i])}</div>)}
          </section>
          <section><h2>アプリの記録</h2>
            {expenses.map(item => <div key={item.id} data-expense={item.id} className={`match-row ${pairIds.has(item.id) ? 'is-match' : 'is-unmatched'} ${removed[item.id] ? 'marked-removal' : ''}`}>
              <div><small className="num">{shortDate(item.date)}</small><div>{item.memo}</div>{pairIds.has(item.id) && badge(appIndex(item.id))}</div>
              <strong className="num">{money(item.amount)}</strong>
            </div>)}
          </section>
          <svg className="match-connectors" aria-hidden="true" key={run}>
            {paths.map(({ d, start }, index) => <path key={index} d={d}
              style={{ transformOrigin: `${start}px 0`, '--delay': `${index * 180}ms` } as CSSProperties} />)}
          </svg>
        </div>
        <section className="card candidates">
          <h2>追加の候補</h2>
          {additions.every((_, i) => additionPairs[i]) && <p className="quiet">追加の候補はありません。</p>}
          {additions.map(({ csvItem, suggestedCategory, isBusinessExpense }, i) => !additionPairs[i] &&
            <div className="candidate" key={i}>
              <div><small className="num">{csvItem.date}</small><div>{csvItem.name}</div></div>
              <strong className="num">{money(csvItem.amount)}</strong>
              <button className="pill primary" onClick={() => {
                const id = add({ ...csvItem, category: csvItem.category ?? suggestedCategory,
                  isBusinessExpense: csvItem.isBusinessExpense ?? isBusinessExpense });
                if (id) setAdded(previous => ({ ...previous, [i]: id }));
              }}>追加</button>
            </div>)}
        </section>
        {expenses.some(item => !matches.some(match => match.appExpenseId === item.id) && !Object.values(added).includes(item.id)) &&
          <details className="card candidates">
            <summary>手動で照合</summary>
            {expenses.filter(item => !matches.some(match => match.appExpenseId === item.id) && !Object.values(added).includes(item.id)).map(item =>
              <div className="manual-row" key={item.id}>
                <strong>{item.memo} <span className="num">{money(item.amount)}</span></strong>
                <button className="pill danger" disabled={!!manual[item.id] || item.sourceType === 'fixedCost' || item.sourceType === 'debt'} onClick={() => setRemoved(previous => ({
                  ...previous, [item.id]: !previous[item.id],
                }))}>{removed[item.id] ? '元に戻す' : '削除'}</button>
                {!removed[item.id] && <>
                  <select aria-label={`${item.memo}の照合先`} value={manual[item.id]?.index ?? ''} onChange={event => {
                    const value = event.currentTarget.value;
                    setManual(previous => {
                      const next = { ...previous };
                      if (value === '') delete next[item.id];
                      else next[item.id] = { index: Number(value), note: previous[item.id]?.note ?? '' };
                      return next;
                    });
                  }}>
                    <option value="">CSVの未一致項目から選ぶ</option>
                    {additions.map(({ csvItem }, i) => (!additionPairs[i] || additionPairs[i] === item.id) &&
                      <option key={i} value={i}>{csvItem.name} {money(csvItem.amount)}</option>)}
                  </select>
                  {manual[item.id] && <input placeholder="変更理由（任意）" aria-label="変更理由（任意）" value={manual[item.id].note}
                    onChange={event => {
                      const note = event.currentTarget.value;
                      setManual(previous => ({ ...previous, [item.id]: { ...previous[item.id], note } }));
                    }} />}
                </>}
              </div>)}
          </details>}
        {!!canApply && <section className="card candidates">
          <h2>変更の提案</h2>
          {suggestions.map(match => <label className="candidate" key={match.appExpenseId}>
            <input type="checkbox" checked={selected[match.appExpenseId] ?? false}
              onChange={event => {
                const checked = event.currentTarget.checked;
                setSelected(previous => ({ ...previous, [match.appExpenseId]: checked }));
              }} />
            <span>{match.csvItem.name} <span className="num">{money(match.csvItem.amount)}</span><br /><small>{match.reason}</small></span>
          </label>)}
          <button className="pill primary" onClick={() => apply(expenses.filter(item => !removed[item.id]).map(item => {
            const pairing = manual[item.id];
            if (pairing) {
              const csv = additions[pairing.index].csvItem;
              return { ...item, amount: csv.amount, memo: pairing.note ? (item.memo ? `${item.memo} (${pairing.note})` : pairing.note) : csv.name };
            }
            const match = suggestions.find(suggestion => suggestion.appExpenseId === item.id);
            if (!match || !selected[item.id]) return item;
            return { ...item,
              memo: match.proposedAction === 'update_name' || match.proposedAction === 'update_both' ? match.csvItem.name : item.memo,
              amount: match.proposedAction === 'update_amount' || match.proposedAction === 'update_both' ? match.csvItem.amount : item.amount,
            };
          }))}>選択した項目を反映する</button>
        </section>}
      </>}
    </div>
  </dialog>;
}
