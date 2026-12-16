import express from 'express';
import { getStockLogs } from '../controllers/stockLogController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, authorize('admin', 'seller'), getStockLogs);

export default router;
