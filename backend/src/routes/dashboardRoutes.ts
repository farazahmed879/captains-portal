import { Router } from 'express';
import { getDashboardCharts, getDashboardStats, getMoneyLedger, getPayableLedger } from '../controllers/dashboardController';
import { authenticate } from '../middlewares/auth';

const router = Router();
router.use(authenticate);

router.get('/stats', getDashboardStats);
router.get('/ledger/payable', getPayableLedger);
router.get('/ledger/:kind', getMoneyLedger);
router.get('/charts', getDashboardCharts);

export default router;
