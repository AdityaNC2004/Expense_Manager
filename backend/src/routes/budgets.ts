import { Router } from 'express';
import { getCurrentBudget, upsertBudget } from '../controllers/budgets';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.get('/current', getCurrentBudget);
router.post('/', upsertBudget);

export default router;
