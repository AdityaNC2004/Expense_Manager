"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCurrentBudget = exports.upsertBudget = void 0;
const zod_1 = require("zod");
const db_1 = __importDefault(require("../models/db"));
const budgetSchema = zod_1.z.object({
    monthlyLimit: zod_1.z.number().positive(),
    month: zod_1.z.number().int().min(1).max(12).optional(),
    year: zod_1.z.number().int().min(2000).max(9999).optional(),
});
const upsertBudget = async (req, res) => {
    try {
        const userId = req.auth?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const data = budgetSchema.parse(req.body);
        const now = new Date();
        const month = data.month ?? now.getUTCMonth() + 1;
        const year = data.year ?? now.getUTCFullYear();
        const budget = await db_1.default.budget.upsert({
            where: {
                userId_month_year: {
                    userId,
                    month,
                    year,
                },
            },
            create: {
                userId,
                monthlyLimit: data.monthlyLimit,
                month,
                year,
            },
            update: {
                monthlyLimit: data.monthlyLimit,
            },
        });
        res.json(budget);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to save budget' });
    }
};
exports.upsertBudget = upsertBudget;
const getCurrentBudget = async (req, res) => {
    try {
        const userId = req.auth?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const now = new Date();
        const month = Number(req.query.month ?? now.getUTCMonth() + 1);
        const year = Number(req.query.year ?? now.getUTCFullYear());
        const budget = await db_1.default.budget.findUnique({
            where: {
                userId_month_year: {
                    userId,
                    month,
                    year,
                },
            },
        });
        res.json({ budget });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch budget' });
    }
};
exports.getCurrentBudget = getCurrentBudget;
