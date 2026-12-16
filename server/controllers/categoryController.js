import Category from '../models/Category.js';

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
export const getCategories = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 50);
    const search = req.query.search?.trim();

    const query = {};
    if (req.query.activeOnly === 'true') query.isActive = true;
    if (search) query.name = { $regex: search, $options: 'i' };

    const total = await Category.countDocuments(query);
    const items = await Category.find(query)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      message: 'Categories retrieved successfully',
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

// @desc    Create a category
// @route   POST /api/categories
// @access  Admin
export const createCategory = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    if (!name) {
      res.status(400);
      throw new Error('Category name is required');
    }

    const category = await Category.create({
      name,
      slug: toSlug(name),
      description: description || '',
      isActive: isActive !== undefined ? isActive : true
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Admin
export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    const { name, description, isActive } = req.body;
    if (name !== undefined) {
      category.name = name;
      category.slug = toSlug(name);
    }
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;

    const updated = await category.save();
    res.json({
      success: true,
      message: 'Category updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a category
// @route   DELETE /api/categories/:id
// @access  Admin
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    await category.deleteOne();
    res.json({
      success: true,
      message: 'Category deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
