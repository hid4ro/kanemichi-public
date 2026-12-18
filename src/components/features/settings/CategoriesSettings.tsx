import React from 'react';
import { ArrowUp, ArrowDown, Plus, Trash2, Tags } from 'lucide-react';

interface CategoriesSettingsProps {
  isPlainMode: boolean;
  isDark: boolean;
  categories: any;
  setCategories: (cats: any) => void;
}

export default function CategoriesSettings({
  isPlainMode,
  isDark,
  categories,
  setCategories
}: CategoriesSettingsProps) {
  return (
    <div className={`kane-card `}>
      <div className="flex flex-row justify-between items-center mb-6 gap-2">
        <h3 className="text-lg font-bold flex items-center gap-1.5 text-primary shrink-0">
          <Tags className="w-5 h-5 text-accent shrink-0" />
          <span className="truncate">{'カテゴリ設定'}</span>
        </h3>
      </div>
      <div className="space-y-4">
        {Object.entries(categories).map(([id, cat]: [string, any], index) => (
          <div key={id} className="flex items-center gap-2">
            <div className="flex flex-col gap-1">
              <button 
                onClick={() => {
                  if (index === 0) return;
                  const entries = Object.entries(categories);
                  [entries[index - 1], entries[index]] = [entries[index], entries[index - 1]];
                  setCategories(Object.fromEntries(entries));
                }}
                className={`p-1 rounded hover:bg-white/10 ${index === 0 ? 'opacity-20 cursor-not-allowed' : ''} ${'text-muted hover:text-primary'}`}
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button 
                onClick={() => {
                  const entries = Object.entries(categories);
                  if (index === entries.length - 1) return;
                  [entries[index + 1], entries[index]] = [entries[index], entries[index + 1]];
                  setCategories(Object.fromEntries(entries));
                }}
                className={`p-1 rounded hover:bg-white/10 ${index === Object.entries(categories).length - 1 ? 'opacity-20 cursor-not-allowed' : ''} ${'text-muted hover:text-primary'}`}
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
            <input
              type="text"
              value={cat.icon}
              onChange={(e) => setCategories((prev: any) => ({ ...prev, [id]: { ...prev[id], icon: e.target.value } }))}
              className={`w-16 text-center px-1 py-2 rounded-xl outline-none border ${'bg-card border-border text-primary focus:border-accent'}`}
              placeholder="絵文字"
            />
            <input
              type="text"
              value={cat.name}
              onChange={(e) => setCategories((prev: any) => ({ ...prev, [id]: { ...prev[id], name: e.target.value } }))}
              className={`flex-1 min-w-0 px-4 py-2 rounded-xl outline-none border ${'bg-card border-border text-primary focus:border-accent'}`}
              placeholder="カテゴリ名"
            />
            <button
              onClick={() => {
                const newCats = { ...categories };
                delete newCats[id];
                setCategories(newCats);
              }}
              className={`p-2 rounded-xl transition-colors ${'text-muted hover:text-destructive hover:bg-destructive/10'}`}
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        ))}
        <button
          onClick={() => {
            const newId = 'cat_' + Date.now();
            setCategories((prev: any) => ({ ...prev, [newId]: { name: '新しいカテゴリ', icon: '✨' } }));
          }}
          className={`w-full py-2 rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-sm ${'bg-card hover:bg-card/80 text-primary border border-border'}`}
        >
          <Plus className="w-4 h-4" />
          {'カテゴリを追加'}
        </button>
      </div>
    </div>
  );
}
