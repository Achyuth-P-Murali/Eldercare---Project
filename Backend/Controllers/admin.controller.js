const User = require('../models/User.model');
const Volunteer = require('../models/Volunteer.model');
const Request = require('../models/Request.model');
const Log = require('../models/Log.model');

/**
 * @route   GET /api/admin/users
 * @desc    Get all users
 * @access  Private (admin)
 */
const getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(query);

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, count: users.length, total, users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   PUT /api/admin/verify-volunteer
 * @desc    Verify or unverify a volunteer
 * @access  Private (admin)
 */
const verifyVolunteer = async (req, res) => {
  try {
    const { userId, verified } = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'volunteer') {
      return res.status(404).json({ message: 'Volunteer not found.' });
    }

    const profile = await Volunteer.findOneAndUpdate(
      { volunteer_id: userId },
      { verified: verified !== undefined ? verified : true },
      { new: true }
    ).populate('volunteer_id', 'name email');

    if (!profile) return res.status(404).json({ message: 'Volunteer profile not found.' });

    await Log.create({
      action: 'VOLUNTEER_VERIFIED',
      user_id: req.user._id,
      details: { targetUserId: userId, verified: profile.verified },
    });

    // Notify volunteer
    const io = req.app.get('io');
    if (io) {
      io.to(userId).emit('account_verified', { verified: profile.verified });
    }

    res.json({
      success: true,
      message: `Volunteer ${profile.verified ? 'verified' : 'unverified'} successfully.`,
      profile,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/admin/requests
 * @desc    Get all requests with filters
 * @access  Private (admin)
 */
const getAllRequests = async (req, res) => {
  try {
    const { status, category, priority, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Request.countDocuments(query);

    const requests = await Request.find(query)
      .populate('user_id', 'name email phone')
      .populate('assigned_volunteer', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, count: requests.length, total, requests });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/admin/logs
 * @desc    Get system logs
 * @access  Private (admin)
 */
const getLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, level } = req.query;
    const query = {};
    if (level) query.level = level;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Log.countDocuments(query);

    const logs = await Log.find(query)
      .populate('user_id', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, count: logs.length, total, logs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/admin/stats
 * @desc    Get dashboard statistics
 * @access  Private (admin)
 */
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      elderlyCount,
      volunteerCount,
      verifiedVolunteers,
      totalRequests,
      pendingRequests,
      completedRequests,
      highPriorityRequests,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'elderly' }),
      User.countDocuments({ role: 'volunteer' }),
      Volunteer.countDocuments({ verified: true }),
      Request.countDocuments(),
      Request.countDocuments({ status: 'pending' }),
      Request.countDocuments({ status: 'completed' }),
      Request.countDocuments({ priority: 'High', status: 'pending' }),
    ]);

    // Category breakdown
    const categoryBreakdown = await Request.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Recent activity
    const recentRequests = await Request.find()
      .populate('user_id', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        users: { total: totalUsers, elderly: elderlyCount, volunteers: volunteerCount, verified: verifiedVolunteers },
        requests: {
          total: totalRequests,
          pending: pendingRequests,
          completed: completedRequests,
          highPriority: highPriorityRequests,
        },
        categoryBreakdown,
      },
      recentRequests,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   PUT /api/admin/users/:id/toggle
 * @desc    Activate/deactivate user
 * @access  Private (admin)
 */
const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    user.isActive = !user.isActive;
    await user.save();

    await Log.create({
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      user_id: req.user._id,
      details: { targetUserId: user._id },
    });

    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}.`, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getAllUsers, verifyVolunteer, getAllRequests, getLogs, getDashboardStats, toggleUserStatus };
