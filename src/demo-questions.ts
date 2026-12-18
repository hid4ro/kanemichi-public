export const demoQuestions = {
  where: '今月はどこにお金を使った？',
  card: 'カードの支払いが重いのはいつ？',
  prepay: '繰り上げ返済するとどう変わる？',
  next: '来月に向けて何を見直す？',
} as const;

export type DemoQuestion = keyof typeof demoQuestions;
export const aiMonth = (month: string) => month.replace(/\/(\d)$/, '/0$1');
