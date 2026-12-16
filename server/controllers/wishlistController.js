import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';

// @desc    Get user's wishlist
// @route   GET /api/wishlist
// @access  Private
export const getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: 'products',
      populate: { path: 'category', select: 'name' }
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    res.json({
      success: true,
      message: 'Wishlist retrieved successfully',
      data: wishlist
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle a product in user's wishlist
// @route   POST /api/wishlist/toggle/:productId
// @access  Private
export const toggleWishlist = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    const exists = wishlist.products.some((id) => String(id) === String(req.params.productId));
    if (exists) {
      wishlist.products = wishlist.products.filter((id) => String(id) !== String(req.params.productId));
    } else {
      wishlist.products.push(req.params.productId);
    }

    await wishlist.save();
    const populated = await Wishlist.findById(wishlist._id).populate({
      path: 'products',
      populate: { path: 'category', select: 'name' }
    });

    res.json({
      success: true,
      message: exists ? 'Removed from wishlist' : 'Added to wishlist',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};
