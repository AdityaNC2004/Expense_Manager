"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildRecurringDate = exports.daysInMonth = exports.addMonths = exports.getMonthEnd = exports.getMonthStart = exports.getMonthKey = exports.padMonth = void 0;
const padMonth = (value) => String(value).padStart(2, '0');
exports.padMonth = padMonth;
const getMonthKey = (date) => `${date.getUTCFullYear()}-${(0, exports.padMonth)(date.getUTCMonth() + 1)}`;
exports.getMonthKey = getMonthKey;
const getMonthStart = (year, month) => new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
exports.getMonthStart = getMonthStart;
const getMonthEnd = (year, month) => new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
exports.getMonthEnd = getMonthEnd;
const addMonths = (year, month, delta) => {
    const date = new Date(Date.UTC(year, month - 1 + delta, 1, 0, 0, 0, 0));
    return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
    };
};
exports.addMonths = addMonths;
const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
exports.daysInMonth = daysInMonth;
const buildRecurringDate = (year, month, dayOfMonth) => {
    const day = Math.min(Math.max(dayOfMonth, 1), (0, exports.daysInMonth)(year, month));
    return new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
};
exports.buildRecurringDate = buildRecurringDate;
