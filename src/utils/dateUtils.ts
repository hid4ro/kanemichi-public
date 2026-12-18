// src/utils/dateUtils.ts

export const parseMonth = (m: string) => {
  if (!m) return 0;
  const [y, mo] = m.split(/[\/-]/).map(Number);
  return y * 12 + mo;
};

export const getPrevMonthStr = (m: string) => {
  if (!m) return '';
  const [y, mo] = m.split(/[\/-]/).map(Number);
  if (mo === 1) return `${y - 1}/12`;
  return `${y}/${mo - 1}`;
};

export const getNextMonthStr = (m: string) => {
  if (!m) return '';
  const [y, mo] = m.split(/[\/-]/).map(Number);
  if (mo === 12) return `${y + 1}/1`;
  return `${y}/${mo + 1}`;
};

export const formatMonthForInput = (m: string) => {
  if (!m) return '';
  const [y, mo] = m.split(/[\/-]/).map(Number);
  return `${y}-${mo.toString().padStart(2, '0')}`;
};

export const parseMonthFromInput = (m: string) => {
  if (!m) return '';
  const [y, mo] = m.split('-');
  return `${y}/${parseInt(mo)}`;
};

export const formatDateForInput = (dateStr: string, currentMonthStr: string) => {
  if (!dateStr || dateStr === '追加') return '';
  if (dateStr.includes('-')) return dateStr;
  
  const [y] = currentMonthStr.split(/[\/-]/);
  const parts = dateStr.split('/');
  if (parts.length === 3) { // YYYY/MM/DD
    const [year, m, d] = parts.map(s => s.padStart(2, '0'));
    return `${year}-${m}-${d}`;
  } else { // MM/DD
    const [m, d] = parts.map(s => s.padStart(2, '0'));
    return `${y}-${m}-${d}`;
  }
};

export const parseDateFromInput = (dateInputStr: string) => {
  if (!dateInputStr) return '追加';
  const [y, m, d] = dateInputStr.split('-');
  return `${y}/${parseInt(m)}/${parseInt(d)}`; // Return full YYYY/M/D to preserve year
};
