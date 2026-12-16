import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Wishlist from '../models/Wishlist.js';
import { applyStockChange } from '../utils/inventoryHelper.js';

// Parse variants if passed as JSON string from multipart/form-data
const parseVariants = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// @desc    Get products with search, category, price range, seller, barcode, pagination
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 12);
    const search = req.query.search?.trim();
    const category = req.query.category?.trim();
    const seller = req.query.seller?.trim();
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
    const includeInactive = req.query.includeInactive === 'true';

    const query = {};
    if (!includeInactive) {
      query.isActive = true;
    }
    if (category) query.category = category;
    if (seller) query.seller = seller;
    if (minPrice !== null || maxPrice !== null) {
      query.price = {};
      if (minPrice !== null) query.price.$gte = minPrice;
      if (maxPrice !== null) query.price.$lte = maxPrice;
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Product.countDocuments(query);
    const items = await Product.find(query)
      .populate('category', 'name slug')
      .populate('seller', 'name storeName email')
      .populate('warehouse', 'name code location')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      message: 'Products retrieved successfully',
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

// @desc    Get personalized AI-style product recommendations
// @route   GET /api/products/recommendations
// @access  Private
export const getRecommendations = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).select('items.product');
    const wishlist = await Wishlist.findOne({ user: req.user._id }).select('products');

    const interactedIds = new Set();
    orders.forEach((o) => o.items.forEach((i) => interactedIds.add(String(i.product))));
    if (wishlist?.products) {
      wishlist.products.forEach((p) => interactedIds.add(String(p)));
    }

    let categoryIds = [];
    if (interactedIds.size > 0) {
      const interactedProducts = await Product.find({
        _id: { $in: Array.from(interactedIds) }
      }).select('category');
      categoryIds = [...new Set(interactedProducts.map((p) => String(p.category)))];
    }

    const filter = {
      isActive: true,
      stock: { $gt: 0 },
      _id: { $nin: Array.from(interactedIds) }
    };
    if (categoryIds.length > 0) {
      filter.category = { $in: categoryIds };
    }

    let items = await Product.find(filter)
      .populate('category', 'name')
      .sort({ averageRating: -1, numReviews: -1 })
      .limit(4);

    // Fallback to top-rated active products if user has no category match yet
    if (items.length < 4) {
      const existingIds = items.map((i) => i._id);
      const fallback = await Product.find({
        isActive: true,
        stock: { $gt: 0 },
        _id: { $nin: existingIds }
      })
        .populate('category', 'name')
        .sort({ averageRating: -1, createdAt: -1 })
        .limit(4 - items.length);
      items = [...items, ...fallback];
    }

    res.json({
      success: true,
      message: 'Recommendations retrieved successfully',
      data: items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get low-stock products (stock <= reorderPoint)
// @route   GET /api/products/low-stock
// @access  Admin, Seller
export const getLowStockProducts = async (req, res, next) => {
  try {
    const query = {
      $expr: { $lte: ['$stock', '$reorderPoint'] }
    };
    if (req.user.role === 'seller') {
      query.seller = req.user._id;
    }

    const items = await Product.find(query)
      .populate('category', 'name')
      .populate('warehouse', 'name code')
      .sort({ stock: 1 });

    res.json({
      success: true,
      message: 'Low-stock products retrieved successfully',
      data: items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('seller', 'name storeName email')
      .populate('warehouse', 'name code location');

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    res.json({
      success: true,
      message: 'Product retrieved successfully',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Admin, Seller
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      sku,
      barcode,
      description,
      price,
      discountPrice,
      category,
      warehouse,
      stock,
      reorderPoint,
      variants,
      image,
      isActive
    } = req.body;

    const imagePath = req.file ? `/uploads/${req.file.filename}` : image || '';

    const product = await Product.create({
      name,
      sku,
      barcode: barcode || undefined,
      description,
      price: price !== undefined && price !== '' ? Number(price) : undefined,
      discountPrice: discountPrice !== undefined && discountPrice !== '' ? Number(discountPrice) : null,
      category,
      seller: req.user.role === 'admin' && req.body.seller ? req.body.seller : req.user._id,
      warehouse: warehouse || undefined,
      image: imagePath,
      variants: parseVariants(variants),
      stock: Number(stock) || 0,
      reorderPoint: Number(reorderPoint) || 10,
      isActive: isActive !== undefined ? isActive === 'true' || isActive === true : true
    });

    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .populate('seller', 'name storeName')
      .populate('warehouse', 'name code');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Admin, Seller (owner)
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (req.user.role !== 'admin' && String(product.seller) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to update this product');
    }

    const fields = ['name', 'sku', 'barcode', 'description', 'category', 'warehouse'];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field] === '' && field === 'barcode' ? undefined : req.body[field];
      }
    });

    if (req.body.price !== undefined) product.price = Number(req.body.price);
    if (req.body.discountPrice !== undefined) {
      product.discountPrice = req.body.discountPrice !== '' && req.body.discountPrice !== null
        ? Number(req.body.discountPrice)
        : null;
    }
    if (req.body.reorderPoint !== undefined) product.reorderPoint = Number(req.body.reorderPoint);
    if (req.body.variants !== undefined) product.variants = parseVariants(req.body.variants);
    if (req.body.isActive !== undefined) {
      product.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }
    if (req.file) {
      product.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image !== undefined) {
      product.image = req.body.image;
    }

    await product.save();

    const populated = await Product.findById(product._id)
      .populate('category', 'name slug')
      .populate('seller', 'name storeName')
      .populate('warehouse', 'name code');

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Manually adjust product stock and log change
// @route   PATCH /api/products/:id/stock
// @access  Admin, Seller (owner)
export const adjustStock = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (req.user.role !== 'admin' && String(product.seller) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to adjust stock for this product');
    }

    const quantityChange = Number(req.body.quantityChange);
    if (!quantityChange || Number.isNaN(quantityChange)) {
      res.status(400);
      throw new Error('Valid non-zero quantityChange is required');
    }

    const updated = await applyStockChange({
      productId: product._id,
      quantityChange,
      changeType: 'adjustment',
      performedBy: req.user._id,
      note: req.body.note || 'Manual stock adjustment'
    });

    res.json({
      success: true,
      message: 'Stock adjusted successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Admin, Seller (owner)
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (req.user.role !== 'admin' && String(product.seller) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to delete this product');
    }

    await product.deleteOne();
    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
