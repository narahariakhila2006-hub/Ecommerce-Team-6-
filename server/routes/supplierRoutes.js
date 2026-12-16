import express from 'express';
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier
} from '../controllers/supplierController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));
router.route('/').get(getSuppliers).post(createSupplier);
router.route('/:id').put(updateSupplier).delete(deleteSupplier);

export default router;
