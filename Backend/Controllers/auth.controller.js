const User = require('../models/User.model');
const Volunteer = require('../models/Volunteer.model');
const { generateToken } = require('../middleware/auth.middleware');
const Log = require('../models/Log.model');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (elderly or volunteer)
 * @access  Public
 */
const register = async (req, res) => {
  try {
    const { name, email, password, role, phone, skills, bio, location } = req.body;

    // Validate role (admin cannot self-register)
    if (role === 'admin') {
      return res.status(403).json({ message: 'Admin registration is not allowed.' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    // Create user
    const user = await User.create({ name, email, password, role: role || 'elderly', phone });

    // If volunteer, create volunteer profile
    if (user.role === 'volunteer') {
      await Volunteer.create({
        volunteer_id: user._id,
        skills: skills || [],
        bio: bio || '',
        location: location || '',
      });
    }

    // Log registration
    await Log.create({
      action: 'USER_REGISTERED',
      user_id: user._id,
      details: { role: user.role },
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Login and get JWT token
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Your account has been deactivated.' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Get volunteer profile if applicable
    let volunteerProfile = null;
    if (user.role === 'volunteer') {
      volunteerProfile = await Volunteer.findOne({ volunteer_id: user._id });
    }

    await Log.create({ action: 'USER_LOGIN', user_id: user._id });

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
      volunteerProfile,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged-in user
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    let volunteerProfile = null;
    if (req.user.role === 'volunteer') {
      volunteerProfile = await Volunteer.findOne({ volunteer_id: req.user._id });
    }

    res.json({
      success: true,
      user: req.user,
      volunteerProfile,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { register, login, getMe, updateProfile };
