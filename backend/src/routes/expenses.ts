import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenses,
  getSuggestedCategory,
  getSummary,
  updateExpense,
} from '../controllers/expenses';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.get('/', getExpenses);
router.get('/summary', getSummary);
router.get('/suggest-category', getSuggestedCategory);
router.post('/', createExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);

export default router;
