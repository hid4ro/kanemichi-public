export const monthOf = (date: Date) => `${date.getFullYear()}/${date.getMonth() + 1}`;
export const isoDate = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  .map((part, index) => index ? String(part).padStart(2, '0') : String(part)).join('-');

export function expenseDate(value: string, month: string) {
  const [year, monthNumber] = month.split('/').map(Number);
  const parts = value.trim().split(/[/-]/).map(Number);
  const [entryYear, entryMonth, day] = parts.length === 3 ? parts
    : parts.length === 2 ? [year, ...parts] : [year, monthNumber, parts[0]];
  const date = new Date(entryYear, entryMonth - 1, day);
  return date.getFullYear() === entryYear && date.getMonth() === entryMonth - 1 && date.getDate() === day
    ? date : new Date(year, monthNumber - 1, 1);
}

