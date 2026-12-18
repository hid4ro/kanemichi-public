import React, { useState, useRef } from 'react';
import { X, Upload, Check, AlertTriangle, ArrowRight, Receipt, Plus } from 'lucide-react';
import Papa from 'papaparse';
import { Expense } from '../../types/finance';

interface CsvReconcileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentExpenses: Expense[];
  currentMonthStr: string;
  onApplyChanges: (newExpenses: Expense[]) => void;
  isPlainMode: boolean;
  isDark: boolean;
  categories: Record<string, { name: string, icon: string }>;
}

type Match = {
  appExpenseId: string;
  csvItem: { date: string; name: string; amount: number };
  proposedAction: 'none' | 'update_amount' | 'update_name' | 'update_both';
  confidence: 'high' | 'low';
  reason: string;
};

type Addition = {
  csvItem: { date: string; name: string; amount: number; category?: string; isBusinessExpense?: boolean };
  reason: string;
};

type ReconcileResult = {
  matches: Match[];
  additions: Addition[];
  unmatchedAppExpenses: string[];
};

export default function CsvReconcileModal({
  isOpen,
  onClose,
  currentExpenses,
  currentMonthStr,
  onApplyChanges,
  isPlainMode,
  isDark,
  categories
}: CsvReconcileModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<ReconcileResult | null>(null);
  const [selectedMatches, setSelectedMatches] = useState<Set<string>>(new Set());
  const [selectedAdditions, setSelectedAdditions] = useState<Set<number>>(new Set());
  const [manualMatches, setManualMatches] = useState<{ appExpenseId: string; csvItemIndex: number; opinion: string }[]>([]);
  const [matchingState, setMatchingState] = useState<Record<string, { csvIndex: number | ''; opinion: string }>>({});
  const [itemsToDelete, setItemsToDelete] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const buildLocalReconcileFallback = (
    simplifiedCsv: { date: string; name: string; amount: number }[]
  ): ReconcileResult => {
    const matches: Match[] = [];
    const additions: Addition[] = [];
    const usedAppIds = new Set<string>();
    const defaultCategory = Object.keys(categories || {})[0] || 'other';

    for (const csv of simplifiedCsv) {
      const found = currentExpenses.find(
        (e) => !usedAppIds.has(e.id) && Math.abs(e.amount - csv.amount) === 0
      );

      if (found) {
        usedAppIds.add(found.id);
        matches.push({
          appExpenseId: found.id,
          csvItem: csv,
          proposedAction: 'none',
          confidence: 'high',
          reason: `金額(${csv.amount.toLocaleString()}円)が一致`
        });
      } else {
        additions.push({
          csvItem: {
            ...csv,
            category: defaultCategory,
            isBusinessExpense: false
          },
          reason: `CSV新規項目 (${csv.name})`
        });
      }
    }

    return {
      matches,
      additions,
      unmatchedAppExpenses: currentExpenses
        .filter((e) => !usedAppIds.has(e.id))
        .map((e) => e.id)
    };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setNotice(null);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          await processLocally(results.data);
        } catch (error) {
          console.error("Error processing CSV:", error);
          setNotice("CSVの解析中にエラーが発生しました。ファイル形式を確認してください。");
        } finally {
          setIsProcessing(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        }
      },
      error: (error) => {
        console.error("Error parsing CSV:", error);
        setNotice("CSVの読み込みに失敗しました: " + error.message);
        setIsProcessing(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    });
  };

  const processLocally = async (csvData: any[]) => {
    // Extract relevant fields from CSV to reduce token usage
    const simplifiedCsv = csvData.map(row => {
      // Try to find common column names
      const date = String(row['利用日/キャンセル日'] || row['利用日'] || row['日付'] || row['Date'] || Object.values(row)[0] || '');
      const name = String(row['利用店名・商品名'] || row['利用店名'] || row['項目'] || row['Description'] || Object.values(row)[1] || '不明な利用');
      const amountStr = row['利用金額'] || row['金額'] || row['支払総額'] || row['Amount'] || Object.values(row)[5] || Object.values(row)[2];
      const amount = parseInt(String(amountStr).replace(/[^0-9-]/g, ''), 10);
      return { date, name, amount };
    }).filter(item => !isNaN(item.amount));

    if (!simplifiedCsv.length) {
      setNotice('金額を読み取れる明細がありません。');
      return;
    }
    const parsed = buildLocalReconcileFallback(simplifiedCsv);
    setNotice('金額一致の簡易照合を行いました。');
    setResult(parsed);
      
    // Auto-select high confidence matches and additions
    const newSelectedMatches = new Set<string>();
    parsed.matches.forEach(m => {
      if (m.confidence === 'high') newSelectedMatches.add(m.appExpenseId);
    });
    setSelectedMatches(newSelectedMatches);
    
    const newSelectedAdditions = new Set<number>();
    parsed.additions.forEach((_, i) => newSelectedAdditions.add(i));
    setSelectedAdditions(newSelectedAdditions);
    setManualMatches([]);
    setMatchingState({});
    setItemsToDelete(new Set());
  };

  const handleApply = () => {
    if (!result) return;

    let updatedExpenses = currentExpenses.map(e => ({ ...e }));

    // Apply matches
    result.matches.forEach(match => {
      if (selectedMatches.has(match.appExpenseId)) {
        const index = updatedExpenses.findIndex(e => e.id === match.appExpenseId);
        if (index !== -1) {
          const exp = { ...updatedExpenses[index] };
          if (match.proposedAction === 'update_amount' || match.proposedAction === 'update_both') {
            exp.amount = match.csvItem.amount;
          }
          if (match.proposedAction === 'update_name' || match.proposedAction === 'update_both') {
            exp.memo = match.csvItem.name;
          }
          updatedExpenses[index] = exp;
        }
      }
    });

    // Apply manual matches
    manualMatches.forEach(mm => {
      const index = updatedExpenses.findIndex(e => e.id === mm.appExpenseId);
      if (index !== -1) {
        const exp = { ...updatedExpenses[index] };
        const csvAddition = result.additions[mm.csvItemIndex];
        exp.amount = csvAddition.csvItem.amount;
        if (mm.opinion) {
          exp.memo = exp.memo ? `${exp.memo} (${mm.opinion})` : mm.opinion;
        } else {
          // Default to replacing the name if no opinion is provided but matched manually
          exp.memo = csvAddition.csvItem.name;
        }
        updatedExpenses[index] = exp;
      }
    });

    // Apply items to delete
    updatedExpenses = updatedExpenses.filter(exp => {
      if (itemsToDelete.has(exp.id)) {
        if (exp.sourceType === 'dashboard' || !exp.sourceType) {
          return false; // Remove entirely from dashboard expenses
        }
        // For fixed cost and debt, we process it but set amount to 0
        exp.amount = 0;
      }
      return true;
    });

    // Apply additions
    result.additions.forEach((addition, index) => {
      if (selectedAdditions.has(index) && !manualMatches.some(mm => mm.csvItemIndex === index)) {
        // Try to parse date
        let dateStr = addition.csvItem.date;
        // Convert YYYY/MM/DD to DD or MM/DD
        const dateMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})$/) || dateStr.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
        let formattedDate = dateStr;
        if (dateMatch && dateMatch.length === 4) {
           formattedDate = `${dateMatch[2]}/${dateMatch[3]}`;
        } else if (dateMatch && dateMatch.length === 3) {
           formattedDate = `${dateMatch[1]}/${dateMatch[2]}`;
        }

        updatedExpenses.push({
          id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
          date: formattedDate,
          memo: addition.csvItem.name,
          amount: addition.csvItem.amount,
          category: addition.csvItem.category || 'other',
          isBusinessExpense: addition.csvItem.isBusinessExpense || false,
          isCash: false
        });
      }
    });

    onApplyChanges(updatedExpenses);
    onClose();
  };

  const toggleMatch = (id: string) => {
    const newSet = new Set(selectedMatches);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedMatches(newSet);
  };

  const toggleAddition = (index: number) => {
    const newSet = new Set(selectedAdditions);
    if (newSet.has(index)) newSet.delete(index);
    else newSet.add(index);
    setSelectedAdditions(newSet);
  };

  const unmatchedAppExpenses = result ? currentExpenses.filter(
    (e) => !result.matches.some((m) => m.appExpenseId === e.id) && !manualMatches.some((mm) => mm.appExpenseId === e.id)
  ) : [];

  const availableCsvAdditions = result ? result.additions.map((add, index) => ({ ...add, index })).filter(
    (add) => !manualMatches.some((mm) => mm.csvItemIndex === add.index)
  ) : [];

  const toggleDeleteAppExpense = (appId: string) => {
    setItemsToDelete(prev => {
      const next = new Set(prev);
      if (next.has(appId)) {
        next.delete(appId);
      } else {
        next.add(appId);
        // Clean up manual match state if it was about to be matched
        setMatchingState(s => {
          const newState = { ...s };
          delete newState[appId];
          return newState;
        });
      }
      return next;
    });
  };

  const totals = {
    csv: result ? result.matches.reduce((acc, m) => acc + m.csvItem.amount, 0) + result.additions.reduce((acc, a) => acc + a.csvItem.amount, 0) : 0,
    appCurrent: currentExpenses.reduce((acc, e) => acc + e.amount, 0),
    appPredicted: 0
  };

  if (result) {
    let predicted = 0;
    currentExpenses.forEach(exp => {
      if (itemsToDelete.has(exp.id)) {
        // Amount becomes 0 or deleted
      } else if (selectedMatches.has(exp.id)) {
        const match = result.matches.find(m => m.appExpenseId === exp.id);
        predicted += match ? match.csvItem.amount : exp.amount;
      } else if (manualMatches.some(mm => mm.appExpenseId === exp.id)) {
        const mm = manualMatches.find(m => m.appExpenseId === exp.id);
        const addition = result.additions[mm!.csvItemIndex];
        predicted += addition.csvItem.amount;
      } else {
        predicted += exp.amount;
      }
    });

    result.additions.forEach((addition, i) => {
      if (selectedAdditions.has(i) && !manualMatches.some(mm => mm.csvItemIndex === i)) {
        predicted += addition.csvItem.amount;
      }
    });
    totals.appPredicted = predicted;
  }

  const handleCreateManualMatch = (appId: string) => {
    const state = matchingState[appId];
    if (!state || state.csvIndex === '') return;
    setManualMatches(prev => [...prev, { appExpenseId: appId, csvItemIndex: state.csvIndex as number, opinion: state.opinion || '' }]);
    // Remove from selected additions
    setSelectedAdditions(prev => {
        const next = new Set(prev);
        next.delete(state.csvIndex as number);
        return next;
    });
  };

  const handleRemoveManualMatch = (appId: string) => {
    setManualMatches(prev => prev.filter(mm => mm.appExpenseId !== appId));
    setMatchingState(prev => {
      const next = { ...prev };
      delete next[appId];
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background-glass backdrop-blur-md">
      <div className={`kane-card w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden `}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className={`text-xl font-bold flex items-center gap-2 ${'text-primary'}`}>
            <Receipt className="w-6 h-6 text-accent" />
            {'CSV明細の照合'}
          </h2>
          <button onClick={onClose} className={`p-2 transition-colors ${'text-muted hover:text-primary'}`}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
          {notice && (
            <div className="mb-4 p-3 rounded-xl border border-warning/30 bg-warning/10 text-warning text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {!result && !isProcessing && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Upload className="w-16 h-16 text-muted mb-4" />
              <p className="text-primary font-bold mb-2">
                {'クレジットカードのCSV明細をアップロードしてください'}
              </p>
              <p className="text-sm text-muted mb-6">
                {'アプリの入力内容と自動で照合します'}
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-6 py-3 bg-accent text-white rounded-xl font-bold hover:bg-accent/90 transition-colors"
              >
                CSVファイルを選択
              </button>
              <button className="mt-3 px-6 py-3 border rounded-xl font-bold" onClick={() => {
                const sample = '日付,項目,金額\n' + currentMonthStr + '/1,昼の定食,1280\n' + currentMonthStr + '/1,文具セット,680';
                processLocally(Papa.parse(sample, {header:true}).data);
              }}>サンプルCSVを読み込む</button>
              <input
                type="file"
                accept=".csv, text/csv, application/vnd.ms-excel, application/csv, text/x-csv, application/x-csv, text/comma-separated-values, text/x-comma-separated-values"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
            </div>
          )}

          {isProcessing && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-primary font-bold">
                {'金額を照合中です...'}
              </p>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              {/* Matches */}
              {result.matches.length > 0 && (
                <div>
                  <h3 className="result-stamp">
                    <Check className="w-5 h-5 text-success" />
                    {'一致した項目・変更の提案'}
                  </h3>
                  <div className="space-y-3">
                    {result.matches.map((match, i) => {
                      const appExp = currentExpenses.find(e => e.id === match.appExpenseId);
                      if (!appExp) return null;
                      const isSelected = selectedMatches.has(match.appExpenseId);
                      
                      return (
                        <div 
                          key={i} 
                          className={`p-3 rounded-xl border transition-colors cursor-pointer ${isSelected ? 'border-accent bg-accent/10' : 'border-border bg-card/50 hover:bg-card/80'}`}
                          onClick={() => toggleMatch(match.appExpenseId)}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-accent border-accent text-white' : 'border-muted'}`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start gap-2 mb-2">
                                <div className="flex flex-col gap-1 shrink-0 mt-0.5">
                                  {match.confidence === 'low' && (
                                    <span className="text-[10px] px-1.5 py-0.5 bg-warning/20 text-warning rounded font-bold flex items-center gap-1 whitespace-nowrap">
                                      <AlertTriangle className="w-3 h-3" /> 怪しい
                                    </span>
                                  )}
                                  <span className="text-[10px] px-1.5 py-0.5 bg-accent/20 text-accent rounded font-bold whitespace-nowrap text-center">
                                    {match.proposedAction === 'update_amount' ? '金額を更新' : 
                                     match.proposedAction === 'update_name' ? '名前を更新' : 
                                     match.proposedAction === 'update_both' ? '金額\n名前' : '変更\nなし'}
                                  </span>
                                </div>
                                <span className={`text-xs leading-relaxed ${'text-muted'}`}>{match.reason}</span>
                              </div>
                              
                              <div className="flex flex-col md:grid md:grid-cols-[1fr_auto_1fr] gap-2 md:gap-4 md:items-center">
                                {/* App Data */}
                                <div className="text-sm bg-card/50 p-2 rounded border border-border/50">
                                  <div className={`text-xs mb-1 flex items-center gap-1 ${'text-muted'}`}>
                                    アプリの登録
                                    {appExp.sourceType === 'fixedCost' && <span className="text-[9px] px-1 bg-blue-500/20 text-blue-500 rounded">定期</span>}
                                    {appExp.sourceType === 'debt' && <span className="text-[9px] px-1 bg-red-500/20 text-red-500 rounded">借金</span>}
                                  </div>
                                  <div className="font-bold text-primary">{appExp.date} {appExp.memo}</div>
                                  <div className="font-bold text-accent">¥{appExp.amount.toLocaleString()}</div>
                                </div>
                                
                                <ArrowRight className={`hidden md:block w-5 h-5 ${'text-muted'}`} />
                                
                                {/* CSV Data */}
                                <div className="text-sm bg-card/50 p-2 rounded border border-border/50">
                                  <div className={`text-xs mb-1 ${'text-muted'}`}>CSV明細</div>
                                  <div className="font-bold text-primary">{match.csvItem.date} {match.csvItem.name}</div>
                                  <div className="font-bold text-accent">¥{match.csvItem.amount.toLocaleString()}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Unmatched App Expenses (Manual Match) */}
              {unmatchedAppExpenses.length > 0 && (
                <div>
                  <h3 className={`text-lg font-bold mb-3 flex items-center gap-2 ${'text-primary'}`}>
                    <AlertTriangle className="w-5 h-5 text-warning" />
                    {'金額が一致しなかった項目（手動選択）'}
                  </h3>
                  <div className="space-y-3">
                    {unmatchedAppExpenses.map((appExp) => {
                      const state = matchingState[appExp.id] || { csvIndex: '', opinion: '' };
                      
                      const isDeleted = itemsToDelete.has(appExp.id);
                      return (
                        <div key={appExp.id} className={`p-3 rounded-xl border ${isDeleted ? 'border-destructive bg-destructive/10' : 'border-border bg-card/50'}`}>
                          <div className="flex justify-between items-center mb-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${isDeleted ? 'bg-destructive/20 text-destructive' : 'bg-warning/20 text-warning'}`}>
                              {isDeleted ? '削除予定（0円）' : '未一致'}
                            </span>
                            <button
                              onClick={() => toggleDeleteAppExpense(appExp.id)}
                              className={`text-xs px-2 py-1 flex items-center gap-1 rounded font-bold transition-colors ${isDeleted ? 'bg-destructive/20 text-destructive hover:bg-destructive/30' : 'bg-muted/20 text-muted hover:bg-destructive/20 hover:text-destructive'}`}
                            >
                              <X className="w-3 h-3" /> {isDeleted ? '元に戻す' : (appExp.sourceType === 'dashboard' || !appExp.sourceType ? 'この支出を削除' : '今月の金額を0円にする')}
                            </button>
                          </div>

                          <div className="flex flex-col md:grid md:grid-cols-[1fr_auto_1fr] gap-2 md:gap-4 md:items-start mb-3">
                            <div className={`text-sm p-2 rounded border ${isDeleted ? 'bg-transparent border-transparent opacity-50 line-through' : 'bg-card/50 border-border/50'}`}>
                              <div className={`text-xs mb-1 flex items-center gap-1 ${'text-muted'}`}>
                                アプリの登録
                                {appExp.sourceType === 'fixedCost' && <span className="text-[9px] px-1 bg-blue-500/20 text-blue-500 rounded">定期</span>}
                                {appExp.sourceType === 'debt' && <span className="text-[9px] px-1 bg-red-500/20 text-red-500 rounded">借金</span>}
                              </div>
                              <div className="font-bold text-primary">{appExp.date} {appExp.memo}</div>
                              <div className="font-bold text-accent">¥{appExp.amount.toLocaleString()}</div>
                            </div>

                            {!isDeleted && (
                              <>
                                <ArrowRight className={`hidden md:block w-5 h-5 mt-4 ${'text-muted'}`} />

                                <div className="flex flex-col gap-2">
                                  {availableCsvAdditions.length > 0 ? (
                                    <select 
                                      value={state.csvIndex}
                                      onChange={(e) => setMatchingState(prev => ({ ...prev, [appExp.id]: { ...state, csvIndex: e.target.value !== '' ? Number(e.target.value) : '' } }))}
                                      className="p-2 border border-border rounded bg-background text-sm w-full"
                                    >
                                      <option value="">-- CSVの未一致項目から選ぶ --</option>
                                      {availableCsvAdditions.map(add => (
                                        <option key={add.index} value={add.index}>
                                          {add.csvItem.date} {add.csvItem.name} (¥{add.csvItem.amount.toLocaleString()})
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <div className="text-xs text-muted p-2">紐付けられるCSV項目がありません</div>
                                  )}
                                </div>
                              </>
                            )}
                          </div>

                          {!isDeleted && (
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={state.opinion}
                                onChange={(e) => setMatchingState(prev => ({ ...prev, [appExp.id]: { ...state, opinion: e.target.value } }))}
                                placeholder={'変更理由（任意）'}
                                className="flex-1 p-2 border border-border rounded bg-background text-sm"
                              />
                              <button
                                disabled={state.csvIndex === ''}
                                onClick={() => handleCreateManualMatch(appExp.id)}
                                className={`px-4 py-2 rounded font-bold text-white transition-colors ${state.csvIndex !== '' ? 'bg-accent hover:bg-accent/90' : 'bg-muted cursor-not-allowed'}`}
                              >
                                照合する
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Manual Matches */}
              {manualMatches.length > 0 && (
                <div>
                  <h3 className={`text-lg font-bold mb-3 flex items-center gap-2 ${'text-primary'}`}>
                    <Check className="w-5 h-5 text-accent" />
                    {'手動で照合した項目'}
                  </h3>
                  <div className="space-y-3">
                    {manualMatches.map((mm, i) => {
                      const appExp = currentExpenses.find(e => e.id === mm.appExpenseId);
                      const csvAdd = result.additions[mm.csvItemIndex];
                      if (!appExp || !csvAdd) return null;
                      return (
                        <div key={i} className="p-3 rounded-xl border border-accent bg-accent/5">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] px-1.5 py-0.5 bg-accent/20 text-accent rounded font-bold">手動照合</span>
                              {mm.opinion && <span className="text-xs text-muted">理由: {mm.opinion}</span>}
                            </div>
                            <button onClick={() => handleRemoveManualMatch(mm.appExpenseId)} className="p-1 hover:text-destructive transition-colors">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <div className="flex flex-col md:grid md:grid-cols-[1fr_auto_1fr] gap-2 md:gap-4 md:items-center">
                            <div className="text-sm bg-card/50 p-2 rounded border border-border/50">
                              <div className={`text-xs mb-1 flex items-center gap-1 ${'text-muted'}`}>
                                アプリの登録
                                {appExp.sourceType === 'fixedCost' && <span className="text-[9px] px-1 bg-blue-500/20 text-blue-500 rounded">定期</span>}
                                {appExp.sourceType === 'debt' && <span className="text-[9px] px-1 bg-red-500/20 text-red-500 rounded">借金</span>}
                              </div>
                              <div className="font-bold text-primary line-through opacity-70">{appExp.date} {appExp.memo}</div>
                              <div className="font-bold text-accent line-through opacity-70">¥{appExp.amount.toLocaleString()}</div>
                            </div>
                            <ArrowRight className={`hidden md:block w-5 h-5 ${'text-muted'}`} />
                            <div className="text-sm bg-card/50 p-2 rounded border border-accent/30">
                              <div className={`text-xs mb-1 ${'text-muted'}`}>CSV明細 (上書き)</div>
                              <div className="font-bold text-primary">{csvAdd.csvItem.date} {csvAdd.csvItem.name}</div>
                              <div className="font-bold text-accent">¥{csvAdd.csvItem.amount.toLocaleString()}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Additions */}
              {availableCsvAdditions.length > 0 && (
                <div>
                  <h3 className="result-stamp">
                    <Plus className="w-5 h-5 text-accent" />
                    {'追加の提案 (アプリに未登録)'}
                  </h3>
                  <div className="space-y-3">
                    {availableCsvAdditions.map((addition) => {
                      const isSelected = selectedAdditions.has(addition.index);
                      return (
                        <div 
                          key={addition.index} 
                          className={`p-3 rounded-xl border transition-colors cursor-pointer ${isSelected ? 'border-accent bg-accent/10' : 'border-border bg-card/50 hover:bg-card/80'}`}
                          onClick={() => toggleAddition(addition.index)}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-accent border-accent text-white' : 'border-muted'}`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                            <div className="flex-1">
                              <div className={`text-xs mb-1 ${'text-muted'}`}>{addition.reason}</div>
                              <div className="flex justify-between items-center">
                                <div className="font-bold text-primary">{addition.csvItem.date} {addition.csvItem.name}</div>
                                <div className="font-bold text-accent">¥{addition.csvItem.amount.toLocaleString()}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {result && (
          <div className="border-t border-border bg-paper-2 flex flex-col">
            {/* Summary */}
            <div className={`p-3 border-b ${totals.appPredicted === totals.csv ? 'border-success/20 bg-success/5' : 'border-warning/20 bg-warning/5'}`}>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 items-center justify-between">
                <div className="flex items-center gap-2">
                  {totals.appPredicted === totals.csv ? <Check className={`w-4 h-4 ${'text-success'}`} /> : <AlertTriangle className="w-4 h-4 text-warning" />}
                  <span className={`text-sm font-bold ${totals.appPredicted === totals.csv ? 'text-success' : 'text-warning'}`}>
                    {'照合結果の合計'}
                  </span>
                </div>
                <div className="flex gap-4 items-center">
                  <div className="text-right">
                    <div className="text-[10px] text-muted">CSV明細</div>
                    <div className="font-bold text-primary leading-tight">¥{totals.csv.toLocaleString()}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted" />
                  <div className="text-right">
                    <div className="text-[10px] text-muted">適用後の予測</div>
                    <div className={`font-bold leading-tight ${totals.appPredicted === totals.csv ? 'text-success' : 'text-warning'}`}>
                      ¥{totals.appPredicted.toLocaleString()}
                    </div>
                  </div>
                  <div className={`ml-2 text-xs font-bold px-2 py-1 rounded border ${totals.appPredicted === totals.csv ? 'bg-success/20 text-success border-success/30' : 'bg-warning/20 text-warning border-warning/30'}`}>
                    差額: ¥{Math.abs(totals.csv - totals.appPredicted).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 flex justify-end gap-3">
              <button 
                onClick={() => setResult(null)} 
                className="px-4 py-2 rounded-xl font-bold text-muted hover:bg-muted/10 transition-colors"
              >
                キャンセル
              </button>
              <button 
                onClick={handleApply}
                className="px-6 py-2 bg-accent text-white rounded-xl font-bold hover:bg-accent/90 transition-colors"
              >
                選択した項目を反映する
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
