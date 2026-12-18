export const budget = 30000
export const yen = (amount: number) => `${amount < 0 ? '-' : ''}¥${Math.abs(amount).toLocaleString('ja-JP')}`
export type Expense = {day:number, name:string, amount:number}
export type Decision = '一致' | '追加' | '見送り'
export type Book = {entries:Expense[], decisions:Decision[], loaded:boolean}
export function initial():Book {
  return { entries:[
    {day:1,name:'日用品',amount:4800}, {day:3,name:'昼食',amount:850},
    {day:5,name:'食料品',amount:6200}, {day:8,name:'交通費',amount:1600},
    {day:10,name:'書籍',amount:2400}, {day:11,name:'食料品',amount:5700}
  ], decisions:[], loaded:false }
}
const sample = '日,摘要,金額\n3,駅前食堂,850\n10,書店,2400\n11,喫茶店,650\n12,雑貨店,1200'
export const statement:Expense[] = sample.split('\n').slice(1).map(line => {
  const [day,name,amount] = line.split(',')
  return {day:Number(day),name,amount:Number(amount)}
})
export function matches(book:Book) {
  const index = book.decisions.length
  const row = statement[index]
  if (!row) return false
  const used = book.decisions.filter((d,i) => d !== '見送り' && statement[i].amount === row.amount).length
  return book.entries.filter(e => e.amount === row.amount).length > used
}
