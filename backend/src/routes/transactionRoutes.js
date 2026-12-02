import express from 'express';
import {
  getTransactions,
  recordFailedTransaction,
} from '../controllers/transactionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getTransactions);
router.post('/failed', recordFailedTransaction);

export default router;
