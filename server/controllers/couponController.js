import Coupon from '../models/Coupon.js';

// Helper to calculate coupon discount
export const calculateCouponDiscount = (coupon, subtotal) => {
  if (!coupon || !coupon.isActive) return { valid: false, message: 'Coupon is inactive or invalid', discount: 0 };
  if (new Date(coupon.expiryDate) < new Date()) return { valid: false, message: 'Coupon has expired', discount: 0 };
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      message: `Minimum order amount of ₹${coupon.minOrderAmount} required`,
      discount: 0
    };
  }

  let discount =
    coupon.discountType === 'percentage'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  discount = Math.min(subtotal, Math.round(discount * 100) / 100);

  return { valid: true, message: 'Coupon applied', discount };
};

// @desc    Get coupons (admin gets all; users get active non-expired)
// @route   GET /api/coupons
// @access  Private
export const getCoupons = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { isActive: true, expiryDate: { $gte: new Date() } };
    const items = await Coupon.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      message: 'Coupons retrieved successfully',
      data: items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Validate a coupon code against order subtotal
// @route   POST /api/coupons/validate
// @access  Private
export const validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    if (!code) {
      res.status(400);
      throw new Error('Coupon code is required');
    }

    const coupon = await Coupon.findOne({ code: code.toUpperCase().trim() });
    if (!coupon) {
      res.status(404);
      throw new Error('Invalid coupon code');
    }

    const result = calculateCouponDiscount(coupon, Number(subtotal) || 0);
    if (!result.valid) {
      res.status(400);
      throw new Error(result.message);
    }

    res.json({
      success: true,
      message: result.message,
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discount: result.discount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create coupon
// @route   POST /api/coupons
// @access  Admin
export const createCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      data: coupon
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update coupon
// @route   PUT /api/coupons/:id
// @access  Admin
export const updateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!coupon) {
      res.status(404);
      throw new Error('Coupon not found');
    }

    res.json({
      success: true,
      message: 'Coupon updated successfully',
      data: coupon
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete coupon
// @route   DELETE /api/coupons/:id
// @access  Admin
export const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      res.status(404);
      throw new Error('Coupon not found');
    }

    await coupon.deleteOne();
    res.json({
      success: true,
      message: 'Coupon deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
