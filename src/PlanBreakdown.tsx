import { useState, type FormEvent } from 'react';
import { CategoryOptions, type Categories } from './CategoryFields';
import { PaymentFields, ExpenseBadges } from './LedgerViews';
import { expenseDate, isoDate, money, monthOf, fromISO } from './ledger-data';
import { DemoSheet } from './DemoSheet';
import type { Expense } from './types/finance';

export function PlanBreakdown({ items, month, categories, save, remove, close, reconcile, title, add, canEdit, total, confirmRemove }: {
  items: Expense[]; month: string; categories: Categories; title: string; total: number; add?: () => Expense;
  save: (item: Expense, targetMonth: string) => void; remove: (id: string) => void;
  confirmRemove: (item: Expense) => string | undefined;
  close: () => void; reconcile?: () => void; canEdit: (item: Expense) => boolean;
}) {
  const [draft, setDraft] = useState<Expense>();
  const [confirmation, setConfirmation] = useState<string>();
  function deleteDraft(id: string) {
    remove(id);
    setDraft(undefined);
    setConfirmation(undefined);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const date = String(form.get('date') ?? '');
    save({
      ...draft, memo: String(form.get('memo')).trim(), amount: Number(form.get('amount')),
      category: String(form.get('category')), date: date || draft.date,
      isCash: form.has('payment') ? form.get('payment') === 'cash' : draft.isCash,
      isBusinessExpense: form.has('business'),
    }, date ? monthOf(fromISO(date)) : month);
    setDraft(undefined);
    setConfirmation(undefined);
  }

  return <DemoSheet title={title} close={close}>
    {draft ? <form key={draft.id} className="setting-form" onSubmit={submit}>
      <label>名前<input name="memo" defaultValue={draft.memo} /></label>
      <label>金額<input name="amount" type="number" required defaultValue={draft.amount} /></label>
      <label>ジャンル<select name="category" defaultValue={draft.category ?? 'other'}><CategoryOptions categories={categories} current={draft.category} /></select></label>
      {!draft.sourceType && <label>日付<input type="date" name="date" required defaultValue={isoDate(expenseDate(draft.date, month))} /></label>}
      {draft.sourceType !== 'dashboard' && <PaymentFields isCash={draft.isCash} isBusinessExpense={draft.isBusinessExpense} />}
      <footer className="tour-actions"><button className="pill" type="button" onClick={() => { setDraft(undefined); setConfirmation(undefined); }}>戻る</button>
        {items.some(item => item.id === draft.id) && <button className="pill danger" type="button" onClick={() => {
          const message = confirmRemove(draft);
          if (message) setConfirmation(message);
          else deleteDraft(draft.id);
        }}>削除</button>}
        <button className="pill primary">保存</button></footer>
      {confirmation && <div className="section-header setting-confirm">
        <span>{confirmation}</span>
        <button type="button" className="pill danger" onClick={() => deleteDraft(draft.id)}>削除</button>
        <button type="button" className="pill" onClick={() => setConfirmation(undefined)}>キャンセル</button>
      </div>}
    </form> : <>
      <div className="demo-item-list">
        {items.map((item, index) => <div className="section-header" key={item.id + '-' + index}>
          <span>{item.memo || categories[item.category]?.name}{!item.sourceType && <ExpenseBadges expense={item} />}</span>
          {canEdit(item) ? <button className="pill" onClick={() => setDraft(item)}>{money(item.amount)}・編集</button> : <span className="num">{money(item.amount)}</span>}
        </div>)}
        {!items.length && <p className="quiet">この月の内訳はありません。</p>}
      </div>
      <div className="section-header demo-sheet-total"><strong>合計</strong><strong className="num">{money(total)}</strong></div>
      <div className="tour-actions">
        {reconcile && <button className="pill" onClick={reconcile}>CSVで照合</button>}
        {add && <button className="pill primary" onClick={() => setDraft(add())}>内訳を追加</button>}
      </div>
    </>}
  </DemoSheet>;
}
