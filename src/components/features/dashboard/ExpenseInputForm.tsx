import React from 'react';
import { Plus, Check } from 'lucide-react';
import { Category } from '../../../types/finance';

interface ExpenseInputFormProps {
  isPlainMode: boolean;
  categoryInput: string;
  setCategoryInput: (val: string) => void;
  categories: Record<string, { name: string, icon: string }>;
  amountInput: string;
  setAmountInput: (val: string) => void;
  isBusinessExpenseInput: boolean;
  setIsBusinessExpenseInput: (val: boolean) => void;
  isCashInput: boolean;
  setIsCashInput: (val: boolean) => void;
  memoInput: string;
  setMemoInput: (val: string) => void;
  handleAddExpense: () => void;
  texts: {
    addExpense: string;
    amountPlaceholder: string;
    memoPlaceholder: string;
    addButton: string;
  };
}

export default function ExpenseInputForm({
  isPlainMode,
  categoryInput,
  setCategoryInput,
  categories,
  amountInput,
  setAmountInput,
  isBusinessExpenseInput,
  setIsBusinessExpenseInput,
  isCashInput,
  setIsCashInput,
  memoInput,
  setMemoInput,
  handleAddExpense,
  texts
}: ExpenseInputFormProps) {
  return (
    <>
      <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-primary">
        <Plus className="w-5 h-5 text-accent" />
        {texts.addExpense}
      </h3>
      <div className="flex flex-col gap-4 mb-8">
        <div className="flex flex-col gap-3">
          {/* 値段 */}
          <div className="flex flex-col gap-1">
            <input 
              type="number" 
              value={amountInput === '0' ? '' : amountInput} 
              onFocus={(e) => e.target.select()}
              onChange={(e) => setAmountInput(e.target.value)} 
              placeholder={texts.amountPlaceholder} 
              className={`w-full placeholder:text-gray-500 ${'bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent'}`}
            />
          </div>

          {/* 内容 */}
          <div className="flex flex-col gap-1">
            <input 
              type="text" 
              value={memoInput || ''} 
              onChange={(e) => setMemoInput(e.target.value)} 
              placeholder={texts.memoPlaceholder} 
              className={`w-full placeholder:text-gray-500 ${'bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent'}`} 
            />
          </div>

          {/* カテゴリ */}
          <div className="flex flex-col gap-1">
            <select 
              value={categoryInput || ''} 
              onChange={(e) => setCategoryInput(e.target.value as Category)}
              className={`w-full text-sm flex items-center justify-center truncate ${'bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent'}`}
            >
              {Object.entries(categories)
                .filter(([cat]) => cat !== 'income')
                .map(([cat, info]: [string, any]) => (
                <option key={cat} value={cat}>{info.icon} {info.name}</option>
              ))}
            </select>
          </div>

          {/* 経費・現金払い */}
          <div className="flex flex-row gap-2">
            <div 
              className={`flex-1 flex items-center justify-center gap-2 px-2 py-3 rounded-xl border transition-all cursor-pointer shrink-0 ${isBusinessExpenseInput ? 'bg-success/20 border-success text-success' : 'bg-card border border-border text-muted'}`} 
              onClick={() => {
                const nextState = !isBusinessExpenseInput;
                setIsBusinessExpenseInput(nextState);
                if (nextState) {
                  setCategoryInput('business');
                }
              }}
            >
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${isBusinessExpenseInput ? 'border-success bg-success shadow-[0_0_10px_var(--success)]' : 'border-current'}`}>
                {isBusinessExpenseInput && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className="text-xs sm:text-sm font-bold truncate">経費として計上</span>
            </div>
            
            <div className={`flex-1 flex items-center justify-center gap-2 px-2 py-3 rounded-xl border transition-all cursor-pointer shrink-0 ${isCashInput ? 'bg-accent/20 border-accent text-accent' : 'bg-card border border-border text-muted'}`} onClick={() => setIsCashInput(!isCashInput)}>
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${isCashInput ? 'border-accent bg-accent shadow-[0_0_10px_var(--accent-primary)]' : 'border-current'}`}>
                {isCashInput && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className="text-xs sm:text-sm font-bold truncate">現金払い</span>
            </div>
          </div>

          {/* 記録ボタン */}
          <div className="flex flex-col gap-1">
            <button onClick={handleAddExpense} disabled={!amountInput} className={`w-full whitespace-nowrap shrink-0 ${'bg-accent hover:bg-accent/80 text-white font-bold py-3 px-8 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed'}`}>
              {texts.addButton}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
