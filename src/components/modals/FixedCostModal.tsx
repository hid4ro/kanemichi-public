import React from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { FixedCost, Category } from '../../types/finance';
import { formatMonthForInput, parseMonthFromInput } from '../../utils/dateUtils';

interface FixedCostModalProps {
  isPlainMode: boolean;
  isDark: boolean;
  editingFixedCost: FixedCost;
  setEditingFixedCost: (cost: FixedCost | null) => void;
  categories: Record<string, { name: string, icon: string }>;
  fixedCosts: FixedCost[];
  setFixedCosts: (costs: FixedCost[]) => void;
  saveFixedCost: () => void;
}

export default function FixedCostModal({
  isPlainMode,
  isDark,
  editingFixedCost,
  setEditingFixedCost,
  categories,
  fixedCosts,
  setFixedCosts,
  saveFixedCost
}: FixedCostModalProps) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`fixed inset-0 backdrop-blur-md flex items-center justify-center z-50 p-4 bg-background-glass`}
    >
      <div className={`kane-card w-full max-w-md max-h-[90vh] overscroll-behavior-none border-2 flex flex-col ${'bg-card border-border shadow-xl'}`}>
        <div className="overflow-y-auto p-1 custom-scrollbar">
          <div className="flex justify-between items-center mb-8">
          <h3 className={`text-xl font-bold italic ${'text-primary'}`}>{'固定費の設定だよ'}</h3>
          <button onClick={() => setEditingFixedCost(null)} className={`transition-all ${'text-muted hover:text-primary'}`}><X className="w-6 h-6" /></button>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={`block text-[10px] font-bold mb-2 ${'text-muted'}`}>{'名前'}</label>
              <input type="text" value={editingFixedCost.name || ''} onChange={e => setEditingFixedCost({...editingFixedCost, name: e.target.value})} className={`w-full bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent placeholder:text-gray-400 ${isDark ? 'bg-zinc-800 text-white border-zinc-600' : ''}`} />
            </div>
            <div>
              <label className={`block text-[10px] font-bold mb-2 ${'text-muted'}`}>カテゴリー</label>
              <select 
                value={editingFixedCost.category || 'other'} 
                onChange={e => setEditingFixedCost({...editingFixedCost, category: e.target.value as Category})}
                className={`w-full bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent placeholder:text-gray-400 ${isDark ? 'bg-zinc-800 text-white border-zinc-600' : ''}`}
              >
                {Object.entries(categories).map(([cat, info]: [string, any]) => (
                  <option key={cat} value={cat}>{info.icon} {info.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={`block text-[10px] font-bold mb-2 ${'text-muted'}`}>{'支払い方法'}</label>
            <button 
              onClick={() => setEditingFixedCost({...editingFixedCost, isCreditCard: !editingFixedCost.isCreditCard})}
              className={`w-full py-3 rounded-xl font-bold transition-all border-2 flex items-center justify-center gap-2 ${editingFixedCost.isCreditCard ? 'bg-accent/20 text-accent border-accent shadow-[0_0_10px_rgba(37,99,235,0.2)]' : 'bg-slate-50 text-muted border-border'}`}
            >
              {editingFixedCost.isCreditCard ? ('クレカ払い') : ('現金払い')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={`block text-[10px] font-bold mb-2 ${'text-muted'}`}>{'開始月'}</label>
              <input type="month" value={formatMonthForInput(editingFixedCost.startMonth)} onChange={e => setEditingFixedCost({...editingFixedCost, startMonth: parseMonthFromInput(e.target.value)})} className={`w-full bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent text-sm ${isDark ? 'bg-zinc-800 text-white border-zinc-600' : ''}`} />
            </div>
            <div>
              <label className={`block text-[10px] font-bold mb-2 ${'text-muted'}`}>{'終了月'}</label>
              <input type="month" value={formatMonthForInput(editingFixedCost.endMonth)} onChange={e => setEditingFixedCost({...editingFixedCost, endMonth: parseMonthFromInput(e.target.value)})} className={`w-full bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none focus:border-accent text-sm ${isDark ? 'bg-zinc-800 text-white border-zinc-600' : ''}`} />
            </div>
          </div>
          <div>
            <label className={`block text-[10px] font-bold mb-2 ${'text-muted'}`}>支払い月</label>
            <div className="grid grid-cols-6 gap-1">
              {[...Array(12)].map((_, i) => (
                <button
                  key={i + 1}
                  type="button"
                  onClick={() => {
                    const m = i + 1;
                    const newMonths = editingFixedCost.months.includes(m)
                      ? editingFixedCost.months.filter(mo => mo !== m)
                      : [...editingFixedCost.months, m];
                    setEditingFixedCost({...editingFixedCost, months: newMonths});
                  }}
                  className={`text-[10px] p-1 rounded border ${editingFixedCost.months.includes(i + 1) ? ('bg-accent/20 text-accent border-accent/30') : ('bg-card text-secondary border-border')}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={`block text-[10px] font-bold mb-2 ${'text-secondary'}`}>{'金額'}</label>
            <input 
              type="number" 
              value={editingFixedCost.baseAmount === 0 ? '' : editingFixedCost.baseAmount} 
              onFocus={(e) => e.target.select()}
              onChange={e => setEditingFixedCost({...editingFixedCost, baseAmount: Number(e.target.value)})} 
              className={'bg-card border border-border text-primary px-4 py-3 rounded-xl outline-none w-full focus:border-accent'} 
            />
          </div>
          
          <div className={`pt-6 border-t ${'border-border'}`}>
            <div className="flex justify-between items-center mb-4">
              <label className={`block text-[10px] font-bold ${'text-muted'}`}>{'金額の変動'}</label>
              <button onClick={() => setEditingFixedCost({...editingFixedCost, priceChanges: [...editingFixedCost.priceChanges, { id: Date.now().toString(), startMonth: '', amount: 0 }]})} className={`text-xs font-bold flex items-center gap-1 hover:scale-110 transition-all ${'text-accent'}`}><Plus className="w-4 h-4" /> {'追加'}</button>
            </div>
            {editingFixedCost.priceChanges.map((pc, i) => (
              <div key={pc.id || i} className="flex gap-3 mb-3">
                <input type="month" value={formatMonthForInput(pc.startMonth)} onChange={e => {
                  const newPc = [...editingFixedCost.priceChanges];
                  newPc[i] = { ...newPc[i], startMonth: parseMonthFromInput(e.target.value) };
                  setEditingFixedCost({...editingFixedCost, priceChanges: newPc});
                }} className={'bg-card border border-border text-primary px-4 py-2 rounded-xl outline-none w-1/2 text-sm focus:border-accent'} />
              <input 
                type="number" 
                value={pc.amount === 0 ? '' : pc.amount} 
                onFocus={(e) => e.target.select()}
                onChange={e => {
                  const newPc = [...editingFixedCost.priceChanges];
                  newPc[i] = { ...newPc[i], amount: Number(e.target.value) };
                  setEditingFixedCost({...editingFixedCost, priceChanges: newPc});
                }} 
                placeholder="金額" 
                className={'bg-card border border-border text-primary px-4 py-2 rounded-xl outline-none w-1/2 text-sm focus:border-accent placeholder:text-gray-500'} 
              />
                <button onClick={() => {
                  const newPc = editingFixedCost.priceChanges.filter(p => p.id !== pc.id);
                  setEditingFixedCost({...editingFixedCost, priceChanges: newPc});
                }} className={`transition-all ${'text-muted hover:text-destructive'}`}><Trash2 className="w-5 h-5" /></button>
              </div>
            ))}
          </div>
          
          <div className="flex justify-between pt-6">
            <button onClick={() => {
              setFixedCosts(fixedCosts.filter(c => c.id !== editingFixedCost.id));
              setEditingFixedCost(null);
            }} className={`text-xs font-bold px-4 py-2 rounded-xl transition-all ${'text-muted hover:bg-destructive/10 hover:text-destructive'}`}>{'削除する'}</button>
            <button onClick={() => saveFixedCost()} className={'bg-accent hover:bg-accent/80 text-white font-bold py-3 px-8 rounded-2xl transition-all'}>{'保存するよ'}</button>
          </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
