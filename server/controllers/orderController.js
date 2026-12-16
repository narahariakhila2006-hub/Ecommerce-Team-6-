import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import { calculateCouponDiscount } from './couponController.js';
import { applyStockChange, createNotification } from '../utils/inventoryHelper.js';

const generateOrderNumber = () => `SEZ-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));

// @desc    Get orders filtered by role (user=own, seller=items with seller, delivery=assigned, admin=all)
// @route   GET /api/orders
// @access  Private
export const getOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const status = req.query.status?.trim();
    const search = req.query.search?.trim();

    const query = {};
    if (req.user.role === 'user') {
      query.user = req.user._id;
    } else if (req.user.role === 'seller') {
      query['items.seller'] = req.user._id;
    } else if (req.user.role === 'delivery') {
      query.deliveryPartner = req.user._id;
    }

    if (status) query.orderStatus = status;
    if (search) query.orderNumber = { $regex: search, $options: 'i' };

    const total = await Order.countDocuments(query);
    const items = await Order.find(query)
      .populate('user', 'name email phone')
      .populate('deliveryPartner', 'name email phone')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      message: 'Orders retrieved successfully',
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

// @desc    Get single order by ID
// @route   GET /api/orders/:id
// @access  Private (owner, seller of item, assigned delivery partner, or admin)
export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('deliveryPartner', 'name email phone');

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const isOwner = String(order.user._id) === String(req.user._id);
    const isSeller = order.items.some((i) => String(i.seller) === String(req.user._id));
    const isDelivery = order.deliveryPartner && String(order.deliveryPartner._id) === String(req.user._id);

    if (req.user.role !== 'admin' && !isOwner && !isSeller && !isDelivery) {
      res.status(403);
      throw new Error('Not authorized to view this order');
    }

    res.json({
      success: true,
      message: 'Order retrieved successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new order from cart or items payload & deduct stock
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod = 'card', couponCode, items: payloadItems } = req.body;

    if (
      !shippingAddress?.street ||
      !shippingAddress?.city ||
      !shippingAddress?.state ||
      !shippingAddress?.postalCode ||
      !shippingAddress?.phone
    ) {
      res.status(400);
      throw new Error('Complete shipping address and phone are required');
    }

    let rawItems = payloadItems;
    if (!rawItems || rawItems.length === 0) {
      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart || cart.items.length === 0) {
        res.status(400);
        throw new Error('Your cart is empty');
      }
      rawItems = cart.items.map((i) => ({
        product: i.product,
        quantity: i.quantity,
        variant: i.variant || ''
      }));
    }

    const orderItems = [];
    let subtotal = 0;

    // Validate stock for all items before modifying inventory
    for (const entry of rawItems) {
      const product = await Product.findById(entry.product);
      if (!product || !product.isActive) {
        res.status(404);
        throw new Error('One or more products are unavailable');
      }
      const qty = Math.max(1, Number(entry.quantity));
      if (product.stock < qty) {
        res.status(400);
        throw new Error(`Insufficient stock for ${product.name} (available: ${product.stock})`);
      }

      const unitPrice = product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price;

      orderItems.push({
        product: product._id,
        seller: product.seller,
        name: product.name,
        image: product.image,
        price: unitPrice,
        quantity: qty,
        variant: entry.variant || ''
      });

      subtotal += unitPrice * qty;
    }

    let discount = 0;
    let appliedCode = '';
    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase().trim() });
      const check = calculateCouponDiscount(coupon, subtotal);
      if (!check.valid) {
        res.status(400);
        throw new Error(check.message);
      }
      discount = check.discount;
      appliedCode = coupon.code;
    }

    const totalAmount = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const orderNumber = generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      subtotal,
      discount,
      couponCode: appliedCode,
      totalAmount,
      paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'pending',
      deliveryCode: generateOtp(),
      statusHistory: [{ status: 'pending', note: 'Order placed by customer' }]
    });

    // Deduct stock and record stock logs
    for (const item of orderItems) {
      await applyStockChange({
        productId: item.product,
        quantityChange: -item.quantity,
        changeType: 'sale',
        performedBy: req.user._id,
        referenceId: orderNumber,
        note: `Order ${orderNumber} placed`
      });

      await createNotification({
        userId: item.seller,
        title: `New Order ${orderNumber}`,
        message: `${item.quantity}x ${item.name} ordered.`,
        type: 'order',
        link: '/orders'
      });
    }

    // Clear user's cart after order creation
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mock payment confirmation for an order
// @route   POST /api/orders/:id/pay
// @access  Private (owner or admin)
export const payOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (req.user.role !== 'admin' && String(order.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to pay for this order');
    }

    if (order.paymentStatus === 'paid') {
      res.status(400);
      throw new Error('Order is already paid');
    }

    order.paymentStatus = 'paid';
    order.transactionId = `TXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    order.paidAt = new Date();
    if (order.orderStatus === 'pending') {
      order.orderStatus = 'confirmed';
      order.statusHistory.push({
        status: 'confirmed',
        note: `Payment confirmed (${order.transactionId})`
      });
    }

    const updated = await order.save();

    await createNotification({
      userId: order.user,
      title: `Payment Successful (${order.orderNumber})`,
      message: `Transaction ${order.transactionId} confirmed for ₹${order.totalAmount}.`,
      type: 'order',
      link: '/orders'
    });

    res.json({
      success: true,
      message: 'Payment recorded successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status / assign delivery partner / verify delivery OTP
// @route   PUT /api/orders/:id/status
// @access  Admin, Seller, Delivery
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, deliveryPartner, deliveryCode, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (req.user.role === 'seller') {
      const ownsItem = order.items.some((i) => String(i.seller) === String(req.user._id));
      if (!ownsItem) {
        res.status(403);
        throw new Error('Not authorized to update this order');
      }
      if (!['confirmed', 'packed', 'shipped'].includes(orderStatus)) {
        res.status(403);
        throw new Error('Sellers can only set status to confirmed, packed, or shipped');
      }
    }

    if (req.user.role === 'delivery') {
      if (String(order.deliveryPartner) !== String(req.user._id)) {
        res.status(403);
        throw new Error('This order is not assigned to you');
      }
      if (!['out_for_delivery', 'delivered', 'returned'].includes(orderStatus)) {
        res.status(403);
        throw new Error('Delivery partner can only update to out_for_delivery, delivered, or returned');
      }
      if (orderStatus === 'delivered' && order.deliveryCode && deliveryCode !== order.deliveryCode) {
        res.status(400);
        throw new Error('Invalid customer delivery verification code');
      }
    }

    if (deliveryPartner && req.user.role === 'admin') {
      order.deliveryPartner = deliveryPartner;
      await createNotification({
        userId: deliveryPartner,
        title: `New Delivery Assigned (${order.orderNumber})`,
        message: `Deliver to ${order.shippingAddress.city}, ${order.shippingAddress.postalCode}.`,
        type: 'delivery',
        link: '/delivery/dashboard'
      });
    }

    if (orderStatus && orderStatus !== order.orderStatus) {
      const previousStatus = order.orderStatus;
      order.orderStatus = orderStatus;
      order.statusHistory.push({
        status: orderStatus,
        note: note || `Updated by ${req.user.role}`
      });

      // If COD order is delivered, mark paid automatically
      if (orderStatus === 'delivered' && order.paymentMethod === 'cod') {
        order.paymentStatus = 'paid';
        order.paidAt = new Date();
        order.transactionId = `COD-${Date.now()}`;
      }

      // If return is completed, restock items and mark refunded if previously paid
      if (orderStatus === 'returned' && previousStatus !== 'returned') {
        for (const item of order.items) {
          await applyStockChange({
            productId: item.product,
            quantityChange: item.quantity,
            changeType: 'return',
            performedBy: req.user._id,
            referenceId: order.orderNumber,
            note: `Returned from order ${order.orderNumber}`
          });
        }
        if (order.paymentStatus === 'paid') {
          order.paymentStatus = 'refunded';
        }
      }

      await createNotification({
        userId: order.user,
        title: `Order ${order.orderNumber} Update`,
        message: `Order status changed to ${orderStatus.replace(/_/g, ' ')}.`,
        type: 'order',
        link: '/orders'
      });
    }

    const updated = await order.save();
    const populated = await Order.findById(updated._id)
      .populate('user', 'name email phone')
      .populate('deliveryPartner', 'name email phone');

    res.json({
      success: true,
      message: 'Order updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel an order (restocks items)
// @route   POST /api/orders/:id/cancel
// @access  Private (owner if pending/confirmed, or admin)
export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (req.user.role !== 'admin' && String(order.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to cancel this order');
    }

    if (!['pending', 'confirmed', 'packed'].includes(order.orderStatus)) {
      res.status(400);
      throw new Error('Order cannot be cancelled at this stage');
    }

    order.orderStatus = 'cancelled';
    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
    }
    order.statusHistory.push({
      status: 'cancelled',
      note: req.body.reason || 'Order cancelled'
    });

    for (const item of order.items) {
      await applyStockChange({
        productId: item.product,
        quantityChange: item.quantity,
        changeType: 'cancel',
        performedBy: req.user._id,
        referenceId: order.orderNumber,
        note: `Order ${order.orderNumber} cancelled`
      });
    }

    const updated = await order.save();
    res.json({
      success: true,
      message: 'Order cancelled and stock restored',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request return on a delivered order
// @route   POST /api/orders/:id/return
// @access  Private (owner)
export const requestReturn = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    if (String(order.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to request return for this order');
    }

    if (order.orderStatus !== 'delivered') {
      res.status(400);
      throw new Error('Returns can only be requested for delivered orders');
    }

    order.orderStatus = 'return_requested';
    order.returnReason = req.body.reason || 'Customer requested return';
    order.statusHistory.push({
      status: 'return_requested',
      note: order.returnReason
    });

    const updated = await order.save();
    res.json({
      success: true,
      message: 'Return request submitted',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};
