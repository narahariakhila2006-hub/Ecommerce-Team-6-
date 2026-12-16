import express from 'express';
import {
  getPurchases,
  createPurchase,
  receivePurchase
} from '../controllers/purchaseController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));
router.route('/').get(getPurchases).post(createPurchase);
router.put('/:id/receive', receivePurchase);

export default router;
