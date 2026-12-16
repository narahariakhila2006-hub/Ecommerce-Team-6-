import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const getPopulatedCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name price discountPrice stock image sku isActive'
  });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  // Filter out items whose product was deleted
  cart.items = cart.items.filter((item) => item.product !== null);
  return cart;
};

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
export const getCart = async (req, res, next) => {
  try {
    const cart = await getPopulatedCart(req.user._id);
    res.json({
      success: true,
      message: 'Cart retrieved successfully',
      data: cart
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add item to cart
// @route   POST /api/cart
// @access  Private
export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1, variant = '' } = req.body;
    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      res.status(404);
      throw new Error('Product not found or unavailable');
    }

    const qty = Math.max(1, Number(quantity));
    if (product.stock < qty) {
      res.status(400);
      throw new Error(`Only ${product.stock} unit(s) available in stock`);
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existing = cart.items.find(
      (i) => String(i.product) === String(productId) && (i.variant || '') === variant
    );

    if (existing) {
      const nextQty = existing.quantity + qty;
      if (nextQty > product.stock) {
        res.status(400);
        throw new Error(`Cannot exceed available stock (${product.stock})`);
      }
      existing.quantity = nextQty;
    } else {
      cart.items.push({ product: productId, quantity: qty, variant });
    }

    await cart.save();
    const populated = await getPopulatedCart(req.user._id);

    res.json({
      success: true,
      message: 'Item added to cart',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/:productId
// @access  Private
export const updateCartItem = async (req, res, next) => {
  try {
    const { quantity, variant = '' } = req.body;
    const qty = Number(quantity);
    if (!qty || qty < 1) {
      res.status(400);
      throw new Error('Quantity must be at least 1');
    }

    const product = await Product.findById(req.params.productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }
    if (qty > product.stock) {
      res.status(400);
      throw new Error(`Only ${product.stock} unit(s) available`);
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      res.status(404);
      throw new Error('Cart not found');
    }

    const item = cart.items.find(
      (i) => String(i.product) === String(req.params.productId) && (variant === '' || i.variant === variant)
    );
    if (!item) {
      res.status(404);
      throw new Error('Item not found in cart');
    }

    item.quantity = qty;
    await cart.save();
    const populated = await getPopulatedCart(req.user._id);

    res.json({
      success: true,
      message: 'Cart updated',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/:productId
// @access  Private
export const removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      res.status(404);
      throw new Error('Cart not found');
    }

    cart.items = cart.items.filter((i) => String(i.product) !== String(req.params.productId));
    await cart.save();
    const populated = await getPopulatedCart(req.user._id);

    res.json({
      success: true,
      message: 'Item removed from cart',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
export const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [] },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      message: 'Cart cleared',
      data: cart
    });
  } catch (error) {
    next(error);
  }
};
