
export const generateExpenseQuote = (isPlainMode: boolean, spentAmount: number, newRemaining: number, limit: number, category: string, isBusiness: boolean, categories: Record<string, {name: string, icon: string}>) => {
  if (isBusiness) {
    return '経費として計上しました。';
  }
  
  if (newRemaining < 0) {
    return '予算オーバーです。支出を見直してください。';
  } else if (newRemaining < limit * 0.2) {
    return '予算が残りわずかです。気をつけてください。';
  } else if (newRemaining < limit * 0.5) {
    return '予算の半分を消費しました。計画的に使いましょう。';
  } else {
    return 'この調子で計画的に使いましょう。';
  }
};
