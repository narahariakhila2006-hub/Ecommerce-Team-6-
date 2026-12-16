import User from '../models/User.js';

// @desc    Get all users (paginated, searchable, filterable by role)
// @route   GET /api/users
// @access  Admin
export const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const search = req.query.search?.trim();
    const role = req.query.role?.trim();

    const query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { storeName: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await User.countDocuments(query);
    const items = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      message: 'Users retrieved successfully',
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

// @desc    Create a user (e.g. seller or delivery partner)
// @route   POST /api/users
// @access  Admin
export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, storeName } = req.body;
    const exists = await User.findOne({ email });
    if (exists) {
      res.status(400);
      throw new Error('User with this email already exists');
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
      phone: phone || '',
      storeName: role === 'seller' ? storeName || `${name}'s Store` : ''
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: safeUser
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role or active status
// @route   PUT /api/users/:id
// @access  Admin
export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const { name, role, phone, storeName, isActive } = req.body;
    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;
    if (phone !== undefined) user.phone = phone;
    if (storeName !== undefined) user.storeName = storeName;
    if (isActive !== undefined) user.isActive = isActive;

    const updated = await user.save();
    const safeUser = updated.toObject();
    delete safeUser.password;

    res.json({
      success: true,
      message: 'User updated successfully',
      data: safeUser
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user
// @route   DELETE /api/users/:id
// @access  Admin
export const deleteUser = async (req, res, next) => {
  try {
    if (String(req.user._id) === String(req.params.id)) {
      res.status(400);
      throw new Error('Admin cannot delete their own account');
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    await user.deleteOne();
    res.json({
      success: true,
      message: 'User deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
