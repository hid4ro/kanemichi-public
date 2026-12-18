import { useState, type Dispatch, type SetStateAction } from 'react';
import { DemoSheet } from './DemoSheet';

export type Categories = Record<string, { name: string; icon: string }>;

export function CategoryOptions({ categories, current }: { categories: Categories; current?: string }) {
  return <>
    {Object.entries(categories).map(([id, item]) => <option key={id} value={id}>{item.icon} {item.name}</option>)}
    {current && !categories[current] && <option value={current}>{current}</option>}
  </>;
}

export function CategorySettings({ categories, save, close }: {
  categories: Categories; save: Dispatch<SetStateAction<Categories>>; close: () => void;
}) {
  const [draft, setDraft] = useState(categories);
  return <DemoSheet title="ジャンル設定" close={close}>
    <form className="setting-form" onSubmit={event => { event.preventDefault(); save(draft); close(); }}>
      {Object.entries(draft).map(([id, item]) => <div className="category-edit" key={id}>
        <input aria-label="ジャンル名" value={item.name} required maxLength={50}
          onChange={event => setDraft({ ...draft, [id]: { ...item, name: event.target.value } })} />
        <input aria-label={item.name + 'の絵文字'} value={item.icon} maxLength={12}
          onChange={event => setDraft({ ...draft, [id]: { ...item, icon: event.target.value } })} />
        <button type="button" className="pill danger" disabled={id === 'other'} onClick={() => {
          setDraft(Object.fromEntries(Object.entries(draft).filter(([key]) => key !== id)));
        }}>削除</button>
      </div>)}
      <div className="tour-actions">
        <button type="button" className="pill" onClick={() => setDraft({
          ...draft, [crypto.randomUUID()]: { name: '', icon: '📦' },
        })}>ジャンルを追加</button>
        <button className="pill primary">保存</button>
      </div>
    </form>
  </DemoSheet>;
}
