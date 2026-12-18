import Papa from 'papaparse';
import type { CsvItem } from './ledger-data';

export const statementCsvOptions = { header: true, skipEmptyLines: true } as const;

export function statementCsvItems(rows: Record<string, string>[]): CsvItem[] {
  return rows.flatMap(row => {
    const values = Object.values(row);
    const date = row['利用日/キャンセル日'] || row['利用日'] || row['日付'] || row.Date || values[0] || '';
    const name = row['利用店名・商品名'] || row['利用店名'] || row['項目'] || row.Description || values[1] || '不明な利用';
    const raw = row['利用金額'] || row['金額'] || row['支払総額'] || row.Amount || values[5] || values[2];
    const amount = parseInt(String(raw).replace(/[^0-9-]/g, ''), 10);
    return Number.isSafeInteger(amount) ? [{ date, name, amount }] : [];
  });
}

export function sampleStatementCsv(items: CsvItem[]) {
  return '\uFEFF' + Papa.unparse([
    ['日付', '項目', '金額'],
    ...items.map(({ date, name, amount }) => [date, name, amount]),
  ]);
}
