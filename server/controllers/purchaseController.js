import Purchase from '../models/Purchase.js';
import { applyStockChange } from '../utils/inventoryHelper.js';

const generatePurchaseNumber = () => `PO-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`;

// @desc    Get all supplier purchase orders
// @route   GET /api/purchases
// @access  Admin
export const getPurchases = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const status = req.query.status?.trim();

    const query = {};
    if (status) query.status = status;

    const total = await Purchase.countDocuments(query);
    const items = await Purchase.find(query)
      .populate('supplier', 'name company email')
      .populate('warehouse', 'name code')
      .populate('items.product', 'name sku')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      message: 'Purchases retrieved successfully',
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

// @desc    Create a supplier purchase order
// @route   POST /api/purchases
// @access  Admin
export const createPurchase = async (req, res, next) => {
  try {
    const { supplier, warehouse, items, notes, receiveImmediately } = req.body;
    if (!items || items.length === 0) {
      res.status(400);
      throw new Error('At least one product item is required');
    }

    const totalCost = items.reduce(
      (sum, item) => sum + Number(item.quantity) * Number(item.unitCost),
      0
    );

    const purchaseNumber = generatePurchaseNumber();
    const purchase = await Purchase.create({
      purchaseNumber,
      supplier,
      warehouse,
      items,
      totalCost,
      status: receiveImmediately ? 'received' : 'ordered',
      notes: notes || '',
      createdBy: req.user._id,
      receivedAt: receiveImmediately ? new Date() : undefined
    });

    if (receiveImmediately) {
      for (const item of items) {
        await applyStockChange({
          productId: item.product,
          warehouseId: warehouse,
          quantityChange: Number(item.quantity),
          changeType: 'purchase',
          performedBy: req.user._id,
          referenceId: purchaseNumber,
          note: `Purchase ${purchaseNumber} received`
        });
      }
    }

    const populated = await Purchase.findById(purchase._id)
      .populate('supplier', 'name company')
      .populate('warehouse', 'name code')
      .populate('items.product', 'name sku');

    res.status(201).json({
      success: true,
      message: 'Purchase order created successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark purchase order as received and increment inventory stock
// @route   PUT /api/purchases/:id/receive
// @access  Admin
export const receivePurchase = async (req, res, next) => {
  try {
    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) {
      res.status(404);
      throw new Error('Purchase order not found');
    }

    if (purchase.status === 'received') {
      res.status(400);
      throw new Error('Purchase order is already marked as received');
    }
    if (purchase.status === 'cancelled') {
      res.status(400);
      throw new Error('Cannot receive a cancelled purchase order');
    }

    for (const item of purchase.items) {
      await applyStockChange({
        productId: item.product,
        warehouseId: purchase.warehouse,
        quantityChange: item.quantity,
        changeType: 'purchase',
        performedBy: req.user._id,
        referenceId: purchase.purchaseNumber,
        note: `Purchase ${purchase.purchaseNumber} received`
      });
    }

    purchase.status = 'received';
    purchase.receivedAt = new Date();
    await purchase.save();

    const populated = await Purchase.findById(purchase._id)
      .populate('supplier', 'name company')
      .populate('warehouse', 'name code')
      .populate('items.product', 'name sku');

    res.json({
      success: true,
      message: 'Purchase received and stock updated',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};
