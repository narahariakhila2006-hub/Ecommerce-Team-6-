import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

// Allowed public registration roles (admin can NEVER be registered publicly)
const PUBLIC_ROLES = ['user', 'seller'];

const buildAuthPayload = (user, includeToken = false) => {
  const payload = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    storeName: user.storeName,
    addresses: user.addresses || [],
    isActive: user.isActive,
    createdAt: user.createdAt
  };
  if (includeToken) {
    payload.token = generateToken(user._id);
  }
  return payload;
};

// @desc    Register a new customer or seller
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  const { name, email, password, role, phone, storeName } = req.body;

  try {
    if (role === 'admin' || role === 'delivery') {
      res.status(403);
      throw new Error('Cannot self-register with this role');
    }

    const assignedRole = PUBLIC_ROLES.includes(role) ? role : 'user';

    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists');
    }

    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      phone: phone || '',
      storeName: assignedRole === 'seller' ? storeName || `${name}'s Store` : ''
    });

    if (user) {
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: buildAuthPayload(user, true)
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user and return token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const user = await User.findOne({ email });

    if (user && (await user.comparePassword(password))) {
      if (!user.isActive) {
        res.status(403);
        throw new Error('Account is deactivated. Contact administrator.');
      }
      res.json({
        success: true,
        message: 'Login successful',
        data: buildAuthPayload(user, true)
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: buildAuthPayload(req.user)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own profile and saved addresses
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const { name, phone, storeName, addresses, password } = req.body;
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (storeName !== undefined && user.role === 'seller') {
      user.storeName = storeName;
    }
    if (Array.isArray(addresses)) {
      user.addresses = addresses;
    }
    if (password && password.length >= 6) {
      user.password = password;
    }

    const updated = await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: buildAuthPayload(updated)
    });
  } catch (error) {
    next(error);
  }
};
