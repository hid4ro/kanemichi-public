const parts = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: 'numeric', day: 'numeric',
}).formatToParts(new Date());
const value = (type: string) => Number(parts.find(part => part.type === type)?.value);
export const demoToday = new Date(value('year'), value('month') - 1, value('day'));
