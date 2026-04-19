export const padMonth = (value: number) => String(value).padStart(2, '0');

export const getMonthKey = (date: Date) => `${date.getUTCFullYear()}-${padMonth(date.getUTCMonth() + 1)}`;

export const getMonthStart = (year: number, month: number) => new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));

export const getMonthEnd = (year: number, month: number) => new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

export const addMonths = (year: number, month: number, delta: number) => {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1, 0, 0, 0, 0));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
  };
};

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export const buildRecurringDate = (year: number, month: number, dayOfMonth: number) => {
  const day = Math.min(Math.max(dayOfMonth, 1), daysInMonth(year, month));
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
};
