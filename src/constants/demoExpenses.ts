import { demoToday } from './demoDate.js';
import type { Expense } from '../types/finance.js';

const today = demoToday;
const monthDate = (offset: number) => new Date(today.getFullYear(), today.getMonth() + offset, 1);
const monthKey = (date: Date) => `${date.getFullYear()}/${date.getMonth() + 1}`;
const currentMonth = monthKey(monthDate(0));
const firstDay = (today.getMonth() + 1) + '/1';

export const reconcileSeedExpenses: Record<string, Expense[]> = {
  [currentMonth]: [
    { id: 'meal', amount: 1280, memo: '昼の定食', category: 'food', date: firstDay },
    { id: 'supplies', amount: 2460, memo: '台所用品', category: 'daily', date: firstDay },
  ],
};

type SeedEntry = [
  day: number | 'secondSaturday' | 'fourthSaturday' | 'lastDay',
  memo: string,
  amount: number,
  category: string,
  payment?: 'cash' | 'business' | 'cashBusiness',
];

function expensesFor(offset: number, entries: SeedEntry[]): Expense[] {
  const date = monthDate(offset);
  const month = date.getMonth() + 1;
  const firstSaturday = 1 + (6 - date.getDay());
  const days = {
    secondSaturday: firstSaturday + 7,
    fourthSaturday: firstSaturday + 21,
    lastDay: new Date(date.getFullYear(), month, 0).getDate(),
  };

  return entries.map(([day, memo, amount, category, payment], index) => ({
    id: `expense-${offset}-${index + 1}`,
    memo,
    amount,
    category,
    date: `${month}/${typeof day === 'number' ? day : days[day]}`,
    ...(payment === 'cash' || payment === 'cashBusiness' ? { isCash: true } : {}),
    ...(payment === 'business' || payment === 'cashBusiness' ? { isBusinessExpense: true } : {}),
  })).sort((a, b) => Number(a.date.split('/')[1]) - Number(b.date.split('/')[1]));
}

export const initialMonthlyDashboardExpenses: Record<string, Expense[]> = {
  [currentMonth]: [
    ...reconcileSeedExpenses[currentMonth],
    ...expensesFor(0, [
      [1, 'コンビニのおにぎり', 160, 'food', 'cash'],
      [2, '電車', 220, 'transport', 'cash'],
      [2, '習い事の月謝（振込）', 1800, 'other', 'cash'],
      [3, '現金の引き出し', 2000, 'other', 'cash'],
      [2, '夕飯の食材', 2380, 'food'],
      [3, '打ち合わせのコーヒー', 540, 'food', 'business'],
      [3, '文庫本', 880, 'self_improvement'],
      [4, '映画', 1900, 'hobby'],
      [4, '散髪', 3800, 'beauty_clothing'],
      [5, '友人との夕食', 2800, 'entertainment'],
      [5, '歯医者', 3200, 'medical'],
    ]),
  ],
  [monthKey(monthDate(-1))]: expensesFor(-1, [
    [1, '朝食のパン', 360, 'food', 'cash'],
    [1, '夕飯の食材', 2380, 'food'],
    [2, '通勤の電車', 440, 'transport'],
    [3, '洗濯洗剤と柔軟剤', 1260, 'daily'],
    [4, '打ち合わせのコーヒー', 540, 'food', 'business'],
    [5, '昼のそば', 850, 'food', 'cash'],
    [6, '歯医者', 3200, 'medical'],
    [7, '台所のスポンジ', 340, 'daily'],
    [8, '野菜と卵', 1480, 'food'],
    [9, 'バス', 230, 'transport', 'cash'],
    ['secondSaturday', '散髪', 3800, 'beauty_clothing'],
    ['secondSaturday', '季節の上着', 9900, 'beauty_clothing'],
    [11, '資料の印刷', 240, 'business', 'cashBusiness'],
    [12, '文庫本', 880, 'self_improvement'],
    [13, '昼の定食', 1100, 'food'],
    [14, '常備薬', 1320, 'medical'],
    [15, '牛乳と果物', 860, 'food'],
    [16, '通信量の追加', 550, 'communication'],
    [17, '住宅の合鍵', 1100, 'housing'],
    [18, '昼の弁当', 740, 'food', 'cash'],
    [19, '画材', 2440, 'hobby'],
    [20, '保存容器', 1180, 'daily'],
    [21, '自転車の空気入れ', 1690, 'transport'],
    [22, '取材先への電車', 480, 'transport', 'business'],
    [23, '振込手数料（原稿料）', 220, 'income', 'cash'],
    ['fourthSaturday', '友人との夕食', 4580, 'entertainment'],
    ['fourthSaturday', '映画', 1900, 'hobby'],
    ['fourthSaturday', '帰りの電車', 440, 'transport'],
    [25, '窓口での繰上返済手数料', 330, 'debt', 'cash'],
    [26, '投資口座の移管手数料', 1100, 'investment'],
    [27, '自炊用のまとめ買い', 3940, 'food'],
    [28, '明細の確認待ち', 730, 'undecided'],
    ['lastDay', '宅配便の送料', 940, 'other'],
    ['lastDay', 'カーテンの補修', 1680, 'housing'],
  ]),
  [monthKey(monthDate(-2))]: expensesFor(-2, [
    [1, '朝食のヨーグルト', 240, 'food', 'cash'],
    [1, '米と調味料', 3580, 'food'],
    [2, '通勤の電車', 440, 'transport'],
    [3, 'ごみ袋と台所洗剤', 790, 'daily'],
    [4, '打ち合わせのコーヒー', 520, 'food', 'business'],
    [5, '昼のカレー', 920, 'food', 'cash'],
    [6, '目薬', 780, 'medical'],
    [7, '食パンと卵', 610, 'food'],
    [8, 'バス', 230, 'transport', 'cash'],
    [9, '電球の交換', 980, 'housing'],
    ['secondSaturday', '靴の買い替え', 5980, 'beauty_clothing'],
    ['secondSaturday', '友人との昼食', 2300, 'entertainment'],
    [11, '資料の印刷', 180, 'business', 'cashBusiness'],
    [12, '資格の問題集', 1980, 'self_improvement'],
    [13, '作り置きの食材', 2820, 'food'],
    [14, '歯の定期検診', 2900, 'medical'],
    [15, '洗顔料', 860, 'beauty_clothing'],
    [16, '通話料の追加分', 440, 'communication'],
    [17, 'トイレットペーパー', 560, 'daily'],
    [18, '昼のうどん', 680, 'food', 'cash'],
    [19, '手芸の材料', 1460, 'hobby'],
    [20, '夕飯の食材', 2170, 'food'],
    [21, '自転車の駐輪代', 150, 'transport', 'cash'],
    [22, '仕事用の封筒と切手', 430, 'business', 'business'],
    [23, '文庫本', 880, 'self_improvement'],
    ['fourthSaturday', '陶芸体験', 4200, 'hobby'],
    ['fourthSaturday', '帰りの電車', 620, 'transport'],
    ['fourthSaturday', '友人への手土産', 1650, 'entertainment'],
    [25, '収納ケース', 1320, 'daily'],
    [26, '豆腐と旬の野菜', 1230, 'food'],
    [27, '領収書の確認待ち', 460, 'undecided'],
    [28, '夕飯の弁当', 780, 'food'],
    ['lastDay', '荷物の発送', 850, 'other'],
  ]),
};
