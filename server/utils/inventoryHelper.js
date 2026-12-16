import Product from '../models/Product.js';
import StockLog from '../models/StockLog.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

/**
 * Create an in-app notification for a specific user (fails gracefully).
 */
export const createNotification = async ({ userId, title, message, type = 'system', link = '' }) => {
  try {
    if (!userId) return;
    await Notification.create({
      user: userId,
      title,
      message,
      type,
      link
    });
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

/**
 * Notify all admins and the product's seller when stock drops at or below reorderPoint.
 */
export const notifyLowStock = async (product) => {
  if (product.stock > product.reorderPoint) return;

  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  const recipientIds = new Set(admins.map((a) => String(a._id)));
  if (product.seller) {
    recipientIds.add(String(product.seller));
  }

  const title = `Low Stock Alert: ${product.name}`;
  const message = `SKU ${product.sku} has only ${product.stock} unit(s) left (reorder point: ${product.reorderPoint}).`;

  await Promise.all(
    Array.from(recipientIds).map((id) =>
      createNotification({
        userId: id,
        title,
        message,
        type: 'low_stock',
        link: '/inventory/products'
      })
    )
  );
};

/**
 * Atomically update product stock, record a StockLog entry, and check low-stock threshold.
 */
export const applyStockChange = async ({
  productId,
  quantityChange,
  changeType,
  performedBy,
  referenceId = '',
  note = '',
  warehouseId = null
}) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new Error('Product not found for stock adjustment');
  }

  const previousStock = product.stock;
  const newStock = previousStock + quantityChange;

  if (newStock < 0) {
    throw new Error(`Insufficient stock for ${product.name}. Available: ${previousStock}`);
  }

  product.stock = newStock;
  await product.save();

  await StockLog.create({
    product: product._id,
    warehouse: warehouseId || product.warehouse || null,
    changeType,
    quantityChange,
    previousStock,
    newStock,
    referenceId,
    note,
    performedBy
  });

  if (quantityChange < 0) {
    await notifyLowStock(product);
  }

  return product;
};
