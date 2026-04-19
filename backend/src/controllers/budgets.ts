import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../models/db';

const budgetSchema = z.object({
  monthlyLimit: z.number().positive(),
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).max(9999).optional(),
});

export const upsertBudget = async (req: Request, res: Response) => {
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

    const budget = await prisma.budget.upsert({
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
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues });
      return;
    }

    res.status(500).json({ error: 'Failed to save budget' });
  }
};

export const getCurrentBudget = async (req: Request, res: Response) => {
  try {
    const userId = req.auth?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const now = new Date();
    const month = Number(req.query.month ?? now.getUTCMonth() + 1);
    const year = Number(req.query.year ?? now.getUTCFullYear());

    const budget = await prisma.budget.findUnique({
      where: {
        userId_month_year: {
          userId,
          month,
          year,
        },
      },
    });

    res.json({ budget });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch budget' });
  }
};
