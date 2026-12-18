import { Orderable, reorder } from './order';
import { useState, type CSSProperties, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { DemoSheet, monthLabel } from './DemoSheet';
import { clamp, money } from './ledger-data';
import { formatMonthForInput, parseMonth, parseMonthFromInput } from './utils/dateUtils';
import { getAmountForMonth } from './utils/financeUtils';
import type { Debt, FixedCost, IncomeItem, PriceChange } from './types/finance';
import type { useFinanceSettingsActions } from './hooks/useFinanceActions';

const labels = { income: '収入', fixed: '固定費', debt: '借入' } as const;
const months = Array.from({ length: 12 }, (_, index) => index + 1);
type Draft = { kind: 'income'; item: IncomeItem } | { kind: 'fixed'; item: FixedCost } | { kind: 'debt'; item: Debt };
type Props = {
  incomes: IncomeItem[]; fixedCosts: FixedCost[]; debts: Debt[]; current: string;
  categories: Record<string, { name: string }>;
  actions: ReturnType<typeof useFinanceSettingsActions>;
  changed: (saved: boolean) => void;
  setFixedCosts: React.Dispatch<React.SetStateAction<FixedCost[]>>;
  setDebts: React.Dispatch<React.SetStateAction<Debt[]>>;
  prefix: string;
};

export function DemoSettings({ incomes, fixedCosts, debts, current, categories, actions, changed, setFixedCosts, setDebts, prefix }: Props) {
  const [editing, setEditing] = useState<Draft>();
  const close = () => setEditing(undefined);
  const [order, setOrder] = useState<string[]>(() => JSON.parse(localStorage.getItem(prefix + 'settings-order') || '["income","fixed","debt"]'));
  const [sorts, setSorts] = useState<Record<string, string>>({});
  const sections = [
    { kind: 'income', items: incomes.map(item => ({ kind: 'income', item }) as const) },
    { kind: 'fixed', items: fixedCosts.map(item => ({ kind: 'fixed', item }) as const) },
    { kind: 'debt', items: debts.map(item => ({ kind: 'debt', item }) as const) },
  ] as const;

  function add(kind: Draft['kind']) {
    const base = { id: crypto.randomUUID(), name: '', startMonth: current, endMonth: '', priceChanges: [] };
    if (kind === 'income') setEditing({ kind, item: { ...base, category: 'income', baseAmount: 0 } });
    if (kind === 'fixed') setEditing({ kind, item: { ...base, category: 'other', baseAmount: 0, months, isCreditCard: false } });
    if (kind === 'debt') setEditing({ kind, item: { ...base, category: 'debt', baseMonthlyAmount: 0, months, isCreditCard: false, balance: 0, rate: 0, type: '借金' } });
  }

  return <>
    {order.map((id, index) => {
      const { kind, items } = sections.find(section => section.kind === id)!;
      const sort = sorts[kind] ?? 'manual';
      const sorted = [...items].sort((a, b) => {
        const direction = sort.endsWith('asc') ? 1 : -1;
        if (sort.startsWith('amount')) {
          if (a.kind === 'fixed' && b.kind === 'fixed') {
            const specific = (item: FixedCost) => Number(item.months?.length > 0 && item.months.length < 12);
            const group = specific(a.item) - specific(b.item);
            if (group) return group;
          }
          return (getAmountForMonth(a.item, current) - getAmountForMonth(b.item, current)) * direction;
        }
        if (a.kind === 'debt' && b.kind === 'debt') {
          if (sort.startsWith('balance')) return (a.item.balance - b.item.balance) * direction;
          if (sort.startsWith('end')) return ((parseMonth(a.item.endMonth) || 999999) - (parseMonth(b.item.endMonth) || 999999)) * direction;
        }
        return 0;
      });
      return <Orderable key={kind} id="settings" index={index} count={order.length} onMove={(from, to) => {
        const next = reorder(order, from, to);
        setOrder(next);
        localStorage.setItem(prefix + 'settings-order', JSON.stringify(next));
      }}><section className="card demo-card">
      <header className="section-header"><h2>{labels[kind]}</h2>
        <button className="pill settings-add" onClick={() => add(kind)}><Plus size={16} aria-hidden="true" />追加</button>
      </header>
      {kind !== 'income' && <select className="sort-select" aria-label={labels[kind] + 'の並べ替え'} value={sort}
        onChange={event => setSorts({ ...sorts, [kind]: event.target.value })}>
        <option value="manual">手動順</option>
        <option value="amount-desc">月額の大きい順</option><option value="amount-asc">月額の小さい順</option>
        {kind === 'debt' && <>
          <option value="balance-desc">残高の大きい順</option><option value="balance-asc">残高の小さい順</option>
          <option value="end-asc">終了月の早い順</option><option value="end-desc">終了月の遅い順</option>
        </>}
      </select>}
      <div className="settings-list">{sorted.map((draft, index) => {
        const { item } = draft;
        const displayMonth = parseMonth(current) < parseMonth(item.startMonth) ? item.startMonth
          : item.endMonth && parseMonth(current) > parseMonth(item.endMonth) ? item.endMonth : current;
        const monthly = getAmountForMonth(item, displayMonth);
        const card = <button className="setting-card" onClick={() => setEditing(draft)}>
          <span className="section-header"><strong>{item.name}</strong><strong className="num">{money(monthly)}</strong></span>
          <small className="quiet">{item.startMonth ? monthLabel(item.startMonth) : '開始月なし'}〜{item.endMonth ? monthLabel(item.endMonth) : '終了月なし'}</small>
          {'months' in item && !!item.months?.length && item.months.length < 12 &&
            <small className="quiet">{item.months.map(month => `${month}月`).join('、')}</small>}
          {'isCreditCard' in item && item.isCreditCard && <small className="current-label">カード払い</small>}
          {'balance' in item && <>
            <span className="section-header"><small>{item.type} {item.rate}%</small><span>残り <strong className="num">{money(item.balance)}</strong></span></span>
            <progress max={1} value={item.initialAmount ? clamp(1 - item.balance / item.initialAmount) : item.balance ? 0 : 1}
              aria-label="返済の進捗" />
          </>}
        </button>;
        return kind === 'income' || sort !== 'manual' ? <div key={item.id}>{card}</div>
          : <Orderable key={item.id} id={kind} index={index} count={sorted.length} onMove={(from, to) => {
            if (kind === 'fixed') setFixedCosts(previous => reorder(previous, from, to));
            else setDebts(previous => reorder(previous, from, to));
          }}>{card}</Orderable>;
      })}</div>
    </section></Orderable>;
    })}
    {editing && <SettingEditor draft={editing} current={current} categories={categories} close={close}
      existing={sections.find(section => section.kind === editing.kind)!.items.some(({ item }) => item.id === editing.item.id)}
      save={draft => {
        if (draft.kind === 'income') actions.handleSaveIncome(draft.item);
        if (draft.kind === 'fixed') actions.handleSaveFixedCost(draft.item, close);
        if (draft.kind === 'debt') actions.handleSaveDebt(draft.item, close);
        close();
        changed(true);
      }}
      remove={() => { actions.handleDeleteSetting(editing.kind, editing.item.id); close(); changed(false); }}
      payment={() => { actions.handleMonthlyPayment(editing.item.id); close(); changed(true); }}
      complete={() => { actions.handleDebtCompletion(editing.item.id); close(); changed(true); }} />}
  </>;
}

function SettingEditor({ draft, current, categories, existing, close, save, remove, complete, payment }: {
  draft: Draft; current: string; categories: Props['categories']; existing: boolean; close: () => void;
  save: (draft: Draft) => void; remove: () => void; complete: () => void; payment: () => void;
}) {
  const { item, kind } = draft;
  const [start, setStart] = useState(formatMonthForInput(item.startMonth));
  const [changes, setChanges] = useState<PriceChange[]>(item.priceChanges ?? []);
  const [confirmRemove, setConfirmRemove] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const base = {
      id: item.id, name: String(form.get('name')).trim(), category: String(form.get('category')),
      startMonth: parseMonthFromInput(start), endMonth: parseMonthFromInput(String(form.get('end'))), priceChanges: changes,
    };
    if (!base.name) return;
    const amount = Number(form.get('amount'));
    const payment = { months: form.getAll('months').map(Number), isCreditCard: form.has('card') };
    if (kind === 'income') save({ kind, item: { ...draft.item, ...base, baseAmount: amount } });
    if (kind === 'fixed') save({ kind, item: { ...base, ...payment, baseAmount: amount } });
    if (kind === 'debt') save({ kind, item: {
      ...draft.item, ...base, ...payment, baseMonthlyAmount: amount, balance: Number(form.get('balance')),
      type: form.get('type') as Debt['type'], rate: Number(form.get('rate')),
    } });
  }

  function changePrice(id: string, patch: Partial<PriceChange>) {
    setChanges(previous => previous.map(change => change.id === id ? { ...change, ...patch } : change));
  }

  return <DemoSheet title={labels[kind]} close={close}>
    <form className="setting-form" onSubmit={submit}>
      <label>名前<input name="name" required defaultValue={item.name} /></label>
      <label>カテゴリー<select name="category" defaultValue={item.category}>
        {!categories[item.category] && <option value={item.category}>{labels[kind]}</option>}
        {Object.entries(categories).map(([id, category]) => <option value={id} key={id}>{category.name}</option>)}
      </select></label>
      {draft.kind === 'debt' && <>
        <label>種類<select name="type" defaultValue={draft.item.type}><option>借金</option><option>分割払い</option><option>無利子</option></select></label>
        <label>年利 (%)<input name="rate" type="number" min="0" step="any" required defaultValue={draft.item.rate} /></label>
        <label>現在の残高<input name="balance" type="number" min="0" required defaultValue={draft.item.balance} /></label>
      </>}
      <label>{kind === 'debt' ? '毎月の返済額' : '毎月の金額'}
        <input name="amount" type="number" min="0" required defaultValue={'baseAmount' in item ? item.baseAmount : item.baseMonthlyAmount} />
      </label>
      <label>開始月<input type="month" value={start} onChange={event => setStart(event.target.value)} /></label>
      <label>終了月<input type="month" name="end" min={start || undefined} defaultValue={formatMonthForInput(item.endMonth)} /></label>
      {'isCreditCard' in item && <label className="setting-check"><input name="card" type="checkbox" defaultChecked={item.isCreditCard} />カード払い</label>}
      {'months' in item && <fieldset className="setting-months">
        <legend>支払い月</legend>
        {months.map(month => <label className="setting-check" key={month}>
          <input name="months" type="checkbox" value={month} defaultChecked={!item.months?.length || item.months.includes(month)} />{month}月
        </label>)}
      </fieldset>}
      <fieldset className="setting-prices">
        <legend>金額の変更</legend>
        {changes.map(change => <div className="price-row" key={change.id}>
          <input aria-label="変更月" type="month" required value={formatMonthForInput(change.startMonth)}
            onChange={event => changePrice(change.id, { startMonth: parseMonthFromInput(event.target.value) })} />
          <input aria-label="変更後の金額" type="number" min="0" required value={change.amount}
            onChange={event => changePrice(change.id, { amount: Number(event.target.value) })} />
          <button className="icon-button" type="button" aria-label="金額の変更を削除"
            onClick={() => setChanges(previous => previous.filter(entry => entry.id !== change.id))}><X size={16} /></button>
        </div>)}
        <button type="button" className="pill" onClick={() => setChanges(previous => [
          ...previous, { id: crypto.randomUUID(), startMonth: parseMonthFromInput(start) || current, amount: 0 },
        ])}>追加</button>
      </fieldset>
      {draft.kind === 'debt' && existing && (draft.item.balance > 0 || draft.item.lastPaymentMonth === current) &&
        <button className="pill" type="button" onClick={payment}>{draft.item.lastPaymentMonth === current ? '今月の返済を取り消す' : '今月の返済を記録'}</button>}
      {draft.kind === 'debt' && existing && draft.item.balance > 0 &&
        <button className="pill" type="button" onClick={complete}>完済にする</button>}
      <footer>
        <button className="pill primary" type="submit">保存</button>
        <button className="pill" type="button" onClick={close}>キャンセル</button>
        {existing && <button className="pill danger" type="button" onClick={() => setConfirmRemove(true)}>削除</button>}
      </footer>
      {confirmRemove && <div className="section-header setting-confirm"><span>この項目を削除しますか？</span>
        <button type="button" className="pill danger" onClick={remove}>削除</button>
        <button type="button" className="pill" onClick={() => setConfirmRemove(false)}>キャンセル</button>
      </div>}
    </form>
  </DemoSheet>;
}

export function DebtCelebration({ name, close }: { name: string; close: () => void }) {
  return <DemoSheet title={`${name}を完済しました`} close={close} celebration>
    <div className="celebration-burst" aria-hidden="true">{Array.from({ length: 24 }, (_, index) => {
      const angle = index * Math.PI / 12;
      const radius = 78 + (index % 4) * 24;
      return <span key={index} style={{
        '--burst-x': `${Math.round(Math.cos(angle) * radius)}px`,
        '--burst-y': `${Math.round(Math.sin(angle) * radius)}px`,
        '--burst-turn': `${(index % 5 + 1) * 55}deg`,
      } as CSSProperties} />;
    })}</div>
    <button className="pill primary" onClick={close}>閉じる</button>
  </DemoSheet>;
}
