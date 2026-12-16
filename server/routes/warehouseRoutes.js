import express from 'express';
import {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse
} from '../controllers/warehouseController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, authorize('admin', 'seller'), getWarehouses);
router.post('/', protect, authorize('admin'), createWarehouse);
router.put('/:id', protect, authorize('admin'), updateWarehouse);
router.delete('/:id', protect, authorize('admin'), deleteWarehouse);

export default router;
