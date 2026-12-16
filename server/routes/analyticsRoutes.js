import express from 'express';
import {
  getOverview,
  getReports,
  getSalesPrediction
} from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/overview', authorize('admin', 'seller'), getOverview);
router.get('/reports', authorize('admin', 'seller'), getReports);
router.get('/sales-prediction', authorize('admin'), getSalesPrediction);

export default router;
