import Review from '../models/Review.js';
import Product from '../models/Product.js';

const syncProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId });
  const numReviews = reviews.length;
  const averageRating =
    numReviews > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / numReviews) * 10) / 10
      : 0;

  await Product.findByIdAndUpdate(productId, { numReviews, averageRating });
};

// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
export const getProductReviews = async (req, res, next) => {
  try {
    const items = await Review.find({ product: req.params.productId })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      message: 'Reviews retrieved successfully',
      data: items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update a customer review on a product
// @route   POST /api/reviews
// @access  Private
export const createReview = async (req, res, next) => {
  try {
    const { productId, rating, comment } = req.body;
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const existing = await Review.findOne({ product: productId, user: req.user._id });
    let review;
    if (existing) {
      existing.rating = Number(rating);
      existing.comment = comment;
      review = await existing.save();
    } else {
      review = await Review.create({
        product: productId,
        user: req.user._id,
        rating: Number(rating),
        comment
      });
    }

    await syncProductRating(productId);
    const populated = await Review.findById(review._id).populate('user', 'name');

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a review
// @route   DELETE /api/reviews/:id
// @access  Private (owner or admin)
export const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to delete this review');
    }

    const productId = review.product;
    await review.deleteOne();
    await syncProductRating(productId);

    res.json({
      success: true,
      message: 'Review deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
