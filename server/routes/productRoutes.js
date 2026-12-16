import express from 'express';
import {
  getProducts,
  getRecommendations,
  getLowStockProducts,
  getProductById,
  createProduct,
  updateProduct,
  adjustStock,
  deleteProduct
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/recommendations', protect, getRecommendations);
router.get('/low-stock', protect, authorize('admin', 'seller'), getLowStockProducts);
router.get('/:id', getProductById);
router.post('/', protect, authorize('admin', 'seller'), upload.single('image'), createProduct);
router.put('/:id', protect, authorize('admin', 'seller'), upload.single('image'), updateProduct);
router.patch('/:id/stock', protect, authorize('admin', 'seller'), adjustStock);
router.delete('/:id', protect, authorize('admin', 'seller'), deleteProduct);

export default router;
