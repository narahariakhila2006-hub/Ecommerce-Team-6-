import express from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  payOrder,
  updateOrderStatus,
  cancelOrder,
  requestReturn
} from '../controllers/orderController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.route('/').get(getOrders).post(createOrder);
router.get('/:id', getOrderById);
router.post('/:id/pay', payOrder);
router.put('/:id/status', authorize('admin', 'seller', 'delivery'), updateOrderStatus);
router.post('/:id/cancel', cancelOrder);
router.post('/:id/return', requestReturn);

export default router;
