import Banner from '../models/Banner.js';

// @desc    Get promotional banners
// @route   GET /api/banners
// @access  Public
export const getBanners = async (req, res, next) => {
  try {
    const query = req.query.activeOnly === 'true' ? { isActive: true } : {};
    const items = await Banner.find(query).sort({ createdAt: -1 });

    res.json({
      success: true,
      message: 'Banners retrieved successfully',
      data: items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a promotional banner
// @route   POST /api/banners
// @access  Admin
export const createBanner = async (req, res, next) => {
  try {
    const image = req.file ? `/uploads/${req.file.filename}` : req.body.image || '';
    const banner = await Banner.create({
      ...req.body,
      image,
      isActive: req.body.isActive !== undefined ? req.body.isActive === 'true' || req.body.isActive === true : true
    });

    res.status(201).json({
      success: true,
      message: 'Banner created successfully',
      data: banner
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a banner
// @route   PUT /api/banners/:id
// @access  Admin
export const updateBanner = async (req, res, next) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      res.status(404);
      throw new Error('Banner not found');
    }

    ['title', 'subtitle', 'badgeText', 'link'].forEach((field) => {
      if (req.body[field] !== undefined) banner[field] = req.body[field];
    });
    if (req.body.isActive !== undefined) {
      banner.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }
    if (req.file) {
      banner.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image !== undefined) {
      banner.image = req.body.image;
    }

    const updated = await banner.save();
    res.json({
      success: true,
      message: 'Banner updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a banner
// @route   DELETE /api/banners/:id
// @access  Admin
export const deleteBanner = async (req, res, next) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      res.status(404);
      throw new Error('Banner not found');
    }

    await banner.deleteOne();
    res.json({
      success: true,
      message: 'Banner deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
