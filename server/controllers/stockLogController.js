import StockLog from '../models/StockLog.js';
import Product from '../models/Product.js';

// @desc    Get stock logs (paginated, filterable by changeType or product)
// @route   GET /api/stock-logs
// @access  Admin, Seller
export const getStockLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 15);
    const changeType = req.query.changeType?.trim();
    const productId = req.query.product?.trim();

    const query = {};
    if (changeType) query.changeType = changeType;
    if (productId) query.product = productId;

    if (req.user.role === 'seller') {
      const sellerProducts = await Product.find({ seller: req.user._id }).select('_id');
      const ids = sellerProducts.map((p) => p._id);
      if (productId) {
        if (!ids.some((id) => String(id) === productId)) {
          return res.json({
            success: true,
            message: 'Stock logs retrieved',
            data: { items: [], total: 0, page, pages: 1 }
          });
        }
      } else {
        query.product = { $in: ids };
      }
    }

    const total = await StockLog.countDocuments(query);
    const items = await StockLog.find(query)
      .populate('product', 'name sku barcode')
      .populate('warehouse', 'name code')
      .populate('performedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      message: 'Stock logs retrieved successfully',
      data: {
        items,
        total,
        page,
        pages: Math.ceil(total / limit) || 1
      }
    });
  } catch (error) {
    next(error);
  }
};
