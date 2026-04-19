"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSuggestedCategory = exports.getSummary = exports.deleteExpense = exports.updateExpense = exports.createExpense = exports.getExpenses = void 0;
const zod_1 = require("zod");
const db_1 = __importDefault(require("../models/db"));
const categorySuggestion_1 = require("../utils/categorySuggestion");
const finance_1 = require("../utils/finance");
const date_1 = require("../utils/date");
const expenseSchema = zod_1.z.object({
    amount: zod_1.z.number().positive(),
    category: zod_1.z.string().trim().optional(),
    date: zod_1.z.string().datetime(),
    notes: zod_1.z.string().trim().optional(),
    recurringFlag: zod_1.z.boolean().optional().default(false),
    recurringDay: zod_1.z.number().int().min(1).max(31).optional(),
});
const expenseQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    pageSize: zod_1.z.coerce.number().int().min(1).max(50).default(10),
    startDate: zod_1.z.string().optional(),
    endDate: zod_1.z.string().optional(),
    category: zod_1.z.string().optional(),
    search: zod_1.z.string().optional(),
    sortBy: zod_1.z.enum(['date', 'amount', 'createdAt']).default('date'),
    sortOrder: zod_1.z.enum(['asc', 'desc']).default('desc'),
});
const summaryQuerySchema = zod_1.z.object({
    month: zod_1.z.coerce.number().int().min(1).max(12).optional(),
    year: zod_1.z.coerce.number().int().min(2000).max(9999).optional(),
});
const ensureAuth = (req, res) => {
    const userId = req.auth?.userId;
    if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return null;
    }
    return userId;
};
const buildCategory = (category, notes) => {
    const normalizedCategory = category?.trim();
    return normalizedCategory && normalizedCategory.length > 0
        ? normalizedCategory
        : (0, categorySuggestion_1.suggestCategory)(notes);
};
const getBudgetNotifications = (budgetStatus) => {
    if (budgetStatus.status === 'danger') {
        return [
            {
                id: 'budget-exceeded',
                level: 'danger',
                title: 'Budget exceeded',
                description: `You have overspent by $${Math.abs(budgetStatus.remaining ?? 0).toFixed(2)} this month.`,
            },
        ];
    }
    if (budgetStatus.status === 'warning') {
        return [
            {
                id: 'budget-warning',
                level: 'warning',
                title: 'Budget almost reached',
                description: `You have used ${budgetStatus.usagePercent.toFixed(0)}% of your monthly budget.`,
            },
        ];
    }
    return [];
};
const getExpenses = async (req, res) => {
    const userId = ensureAuth(req, res);
    if (!userId) {
        return;
    }
    try {
        await (0, finance_1.syncRecurringExpenses)(userId);
        const query = expenseQuerySchema.parse(req.query);
        const where = {
            userId,
            ...(query.startDate || query.endDate
                ? {
                    date: {
                        ...(query.startDate ? { gte: new Date(query.startDate) } : {}),
                        ...(query.endDate
                            ? {
                                lte: new Date(`${query.endDate}T23:59:59.999Z`),
                            }
                            : {}),
                    },
                }
                : {}),
            ...(query.category ? { category: query.category } : {}),
            ...(query.search
                ? {
                    OR: [
                        { category: { contains: query.search } },
                        { notes: { contains: query.search } },
                    ],
                }
                : {}),
        };
        const [items, total] = await Promise.all([
            db_1.default.expense.findMany({
                where,
                orderBy: {
                    [query.sortBy]: query.sortOrder,
                },
                skip: (query.page - 1) * query.pageSize,
                take: query.pageSize,
            }),
            db_1.default.expense.count({ where }),
        ]);
        res.json({
            items,
            total,
            page: query.page,
            pageSize: query.pageSize,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to fetch expenses' });
    }
};
exports.getExpenses = getExpenses;
const createExpense = async (req, res) => {
    const userId = ensureAuth(req, res);
    if (!userId) {
        return;
    }
    try {
        const data = expenseSchema.parse(req.body);
        const normalizedCategory = buildCategory(data.category, data.notes);
        const expenseDate = new Date(data.date);
        const recurringDay = data.recurringDay ?? expenseDate.getUTCDate();
        const expense = await db_1.default.$transaction(async (tx) => {
            let recurringTemplateId;
            if (data.recurringFlag) {
                const recurringTemplate = await tx.recurringExpense.create({
                    data: {
                        userId,
                        amount: data.amount,
                        category: normalizedCategory,
                        notes: data.notes,
                        dayOfMonth: recurringDay,
                        lastGeneratedKey: (0, date_1.getMonthKey)(expenseDate),
                    },
                });
                recurringTemplateId = recurringTemplate.id;
            }
            return tx.expense.create({
                data: {
                    amount: data.amount,
                    category: normalizedCategory,
                    date: expenseDate,
                    notes: data.notes,
                    userId,
                    recurringFlag: data.recurringFlag,
                    recurringTemplateId,
                },
            });
        });
        res.status(201).json(expense);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to create expense' });
    }
};
exports.createExpense = createExpense;
const updateExpense = async (req, res) => {
    const userId = ensureAuth(req, res);
    if (!userId) {
        return;
    }
    try {
        const id = req.params.id;
        const data = expenseSchema.parse(req.body);
        const currentExpense = await db_1.default.expense.findFirst({
            where: { id, userId },
        });
        if (!currentExpense) {
            res.status(404).json({ error: 'Expense not found' });
            return;
        }
        const normalizedCategory = buildCategory(data.category, data.notes);
        const expenseDate = new Date(data.date);
        const recurringDay = data.recurringDay ?? expenseDate.getUTCDate();
        const updatedExpense = await db_1.default.$transaction(async (tx) => {
            let recurringTemplateId = currentExpense.recurringTemplateId ?? undefined;
            if (data.recurringFlag && !currentExpense.recurringTemplateId) {
                const recurringTemplate = await tx.recurringExpense.create({
                    data: {
                        userId,
                        amount: data.amount,
                        category: normalizedCategory,
                        notes: data.notes,
                        dayOfMonth: recurringDay,
                        lastGeneratedKey: (0, date_1.getMonthKey)(expenseDate),
                    },
                });
                recurringTemplateId = recurringTemplate.id;
            }
            if (data.recurringFlag && recurringTemplateId) {
                await tx.recurringExpense.update({
                    where: { id: recurringTemplateId },
                    data: {
                        amount: data.amount,
                        category: normalizedCategory,
                        notes: data.notes,
                        dayOfMonth: recurringDay,
                        active: true,
                        lastGeneratedKey: (0, date_1.getMonthKey)(expenseDate),
                    },
                });
            }
            if (!data.recurringFlag && currentExpense.recurringTemplateId) {
                await tx.recurringExpense.update({
                    where: { id: currentExpense.recurringTemplateId },
                    data: {
                        active: false,
                    },
                });
                recurringTemplateId = undefined;
            }
            return tx.expense.update({
                where: { id },
                data: {
                    amount: data.amount,
                    category: normalizedCategory,
                    date: expenseDate,
                    notes: data.notes,
                    recurringFlag: data.recurringFlag,
                    recurringTemplateId,
                },
            });
        });
        res.json(updatedExpense);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to update expense' });
    }
};
exports.updateExpense = updateExpense;
const deleteExpense = async (req, res) => {
    const userId = ensureAuth(req, res);
    if (!userId) {
        return;
    }
    try {
        const id = req.params.id;
        const expense = await db_1.default.expense.findFirst({
            where: { id, userId },
        });
        if (!expense) {
            res.status(404).json({ error: 'Expense not found' });
            return;
        }
        await db_1.default.expense.delete({
            where: { id },
        });
        res.status(204).send();
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete expense' });
    }
};
exports.deleteExpense = deleteExpense;
const getSummary = async (req, res) => {
    const userId = ensureAuth(req, res);
    if (!userId) {
        return;
    }
    try {
        await (0, finance_1.syncRecurringExpenses)(userId);
        const query = summaryQuerySchema.parse(req.query);
        const now = new Date();
        const month = query.month ?? now.getUTCMonth() + 1;
        const year = query.year ?? now.getUTCFullYear();
        const previousMonthPoint = (0, date_1.addMonths)(year, month, -1);
        const trendStartPoint = (0, date_1.addMonths)(year, month, -5);
        const currentMonthStart = (0, date_1.getMonthStart)(year, month);
        const currentMonthEnd = (0, date_1.getMonthEnd)(year, month);
        const previousMonthStart = (0, date_1.getMonthStart)(previousMonthPoint.year, previousMonthPoint.month);
        const previousMonthEnd = (0, date_1.getMonthEnd)(previousMonthPoint.year, previousMonthPoint.month);
        const trendStart = (0, date_1.getMonthStart)(trendStartPoint.year, trendStartPoint.month);
        const [currentMonthExpenses, previousMonthExpenses, recentExpenses, budget, trendExpenses] = await Promise.all([
            db_1.default.expense.findMany({
                where: {
                    userId,
                    date: {
                        gte: currentMonthStart,
                        lte: currentMonthEnd,
                    },
                },
                orderBy: { date: 'desc' },
            }),
            db_1.default.expense.findMany({
                where: {
                    userId,
                    date: {
                        gte: previousMonthStart,
                        lte: previousMonthEnd,
                    },
                },
            }),
            db_1.default.expense.findMany({
                where: { userId },
                orderBy: { date: 'desc' },
                take: 5,
            }),
            db_1.default.budget.findUnique({
                where: {
                    userId_month_year: {
                        userId,
                        month,
                        year,
                    },
                },
            }),
            db_1.default.expense.findMany({
                where: {
                    userId,
                    date: {
                        gte: trendStart,
                        lte: currentMonthEnd,
                    },
                },
                orderBy: { date: 'asc' },
            }),
        ]);
        const totalSpent = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
        const previousMonthTotal = previousMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
        const categoryEntries = currentMonthExpenses.reduce((accumulator, expense) => {
            accumulator[expense.category] = (accumulator[expense.category] || 0) + expense.amount;
            return accumulator;
        }, {});
        const sortedCategories = Object.entries(categoryEntries).sort(([, first], [, second]) => second - first);
        const topCategory = sortedCategories[0] ?? ['No category', 0];
        const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyTrend = Array.from({ length: 6 }).map((_, index) => {
            const point = (0, date_1.addMonths)(trendStartPoint.year, trendStartPoint.month, index);
            const key = `${point.year}-${String(point.month).padStart(2, '0')}`;
            const total = trendExpenses
                .filter((expense) => (0, date_1.getMonthKey)(expense.date) === key)
                .reduce((sum, expense) => sum + expense.amount, 0);
            return {
                label: monthLabels[point.month - 1],
                total,
            };
        });
        const unusualThreshold = currentMonthExpenses.length > 0
            ? currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0) / currentMonthExpenses.length
            : 0;
        const unusualExpense = currentMonthExpenses.find((expense) => expense.amount > unusualThreshold * 1.8 && expense.amount > 100);
        const change = (0, finance_1.getChangeSummary)(totalSpent, previousMonthTotal);
        const budgetStatus = (0, finance_1.getBudgetStatus)(totalSpent, budget?.monthlyLimit ?? null);
        const notifications = [
            ...getBudgetNotifications(budgetStatus),
            ...(unusualExpense
                ? [
                    {
                        id: 'unusual-spending',
                        level: 'info',
                        title: 'Unusual spending detected',
                        description: `${unusualExpense.category} jumped to $${unusualExpense.amount.toFixed(2)} on ${unusualExpense.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.`,
                    },
                ]
                : []),
        ];
        const directionText = change.direction === 'increase'
            ? 'up'
            : change.direction === 'decrease'
                ? 'down'
                : 'flat';
        res.json({
            month,
            year,
            totalSpent,
            previousMonthTotal,
            byCategory: Object.fromEntries(sortedCategories),
            recentExpenses,
            monthlyTrend,
            budget: budgetStatus,
            insights: {
                topCategory: {
                    category: topCategory[0],
                    total: topCategory[1],
                },
                monthlyChange: change,
                summary: `${topCategory[0]} is your biggest spend this month at $${topCategory[1].toFixed(2)}. Spending is ${directionText} ${change.percentage.toFixed(1)}% versus last month.`,
            },
            notifications,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to get summary' });
    }
};
exports.getSummary = getSummary;
const getSuggestedCategory = async (req, res) => {
    const userId = ensureAuth(req, res);
    if (!userId) {
        return;
    }
    const notes = typeof req.query.notes === 'string' ? req.query.notes : '';
    res.json({
        category: (0, categorySuggestion_1.suggestCategory)(notes),
    });
};
exports.getSuggestedCategory = getSuggestedCategory;
