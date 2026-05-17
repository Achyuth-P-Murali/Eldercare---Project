const Volunteer = require('../models/Volunteer.model');
const Request = require('../models/Request.model');
const Matching = require('../models/Matching.model');
const Log = require('../models/Log.model');
const { matchVolunteers } = require('../services/ai.service');

/**
 * @route   GET /api/volunteers
 * @desc    Get all verified volunteers
 * @access  Private (admin)
 */
const getVolunteers = async (req, res) => {
  try {
    const { availability, skills, page = 1, limit = 10 } = req.query;
    const query = {};

    if (availability !== undefined) query.availability = availability === 'true';
    if (skills) {
      query.skills = { $in: skills.split(',').map((s) => s.trim()) };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Volunteer.countDocuments(query);

    const volunteers = await Volunteer.find(query)
      .populate('volunteer_id', 'name email phone createdAt')
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, count: volunteers.length, total, volunteers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/volunteers/profile
 * @desc    Get own volunteer profile
 * @access  Private (volunteer)
 */
const getMyProfile = async (req, res) => {
  try {
    const profile = await Volunteer.findOne({ volunteer_id: req.user._id }).populate(
      'volunteer_id',
      'name email phone'
    );

    if (!profile) return res.status(404).json({ message: 'Volunteer profile not found.' });

    // Get stats
    const stats = {
      totalAssigned: await Request.countDocuments({ assigned_volunteer: req.user._id }),
      completed: await Request.countDocuments({ assigned_volunteer: req.user._id, status: 'completed' }),
      inProgress: await Request.countDocuments({ assigned_volunteer: req.user._id, status: 'in-progress' }),
    };

    res.json({ success: true, profile, stats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   PUT /api/volunteers/availability
 * @desc    Update volunteer availability
 * @access  Private (volunteer)
 */
const updateAvailability = async (req, res) => {
  try {
    const { availability, availabilitySchedule, skills, bio, location } = req.body;

    const updates = {};
    if (availability !== undefined) updates.availability = availability;
    if (availabilitySchedule) updates.availabilitySchedule = availabilitySchedule;
    if (skills) updates.skills = skills;
    if (bio) updates.bio = bio;
    if (location) updates.location = location;

    const profile = await Volunteer.findOneAndUpdate({ volunteer_id: req.user._id }, updates, {
      new: true,
      runValidators: true,
    }).populate('volunteer_id', 'name email phone');

    if (!profile) return res.status(404).json({ message: 'Volunteer profile not found.' });

    res.json({ success: true, message: 'Profile updated.', profile });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   POST /api/volunteers/accept
 * @desc    Accept a service request
 * @access  Private (volunteer)
 */
const acceptRequest = async (req, res) => {
  try {
    const { requestId } = req.body;

    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Request not found.' });

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'This request is no longer available.' });
    }

    // Check volunteer is verified and available
    const volunteer = await Volunteer.findOne({ volunteer_id: req.user._id });
    if (!volunteer) return res.status(404).json({ message: 'Volunteer profile not found.' });
    if (!volunteer.verified) return res.status(403).json({ message: 'Your account is not verified yet.' });
    if (!volunteer.availability) return res.status(400).json({ message: 'You are currently unavailable.' });

    // Update request
    const updated = await Request.findByIdAndUpdate(
      requestId,
      { status: 'assigned', assigned_volunteer: req.user._id, acceptedAt: new Date() },
      { new: true }
    ).populate('user_id', 'name email phone');

    // Update matching record
    await Matching.findOneAndUpdate(
      { request_id: requestId, volunteer_id: volunteer._id },
      { status: 'accepted' }
    );

    // Log
    await Log.create({
      action: 'REQUEST_ACCEPTED',
      user_id: req.user._id,
      details: { requestId, volunteerId: req.user._id },
    });

    // Notify elderly user via socket
    const io = req.app.get('io');
    if (io) {
      io.to(request.user_id.toString()).emit('request_accepted', {
        request: updated,
        volunteerName: req.user.name,
      });
    }

    res.json({ success: true, message: 'Request accepted!', request: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   POST /api/volunteers/reject
 * @desc    Reject a service request
 * @access  Private (volunteer)
 */
const rejectRequest = async (req, res) => {
  try {
    const { requestId } = req.body;

    const volunteer = await Volunteer.findOne({ volunteer_id: req.user._id });
    if (!volunteer) return res.status(404).json({ message: 'Volunteer profile not found.' });

    await Matching.findOneAndUpdate(
      { request_id: requestId, volunteer_id: volunteer._id },
      { status: 'rejected' }
    );

    res.json({ success: true, message: 'Request rejected.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/volunteers/my-requests
 * @desc    Get all requests assigned to this volunteer
 * @access  Private (volunteer)
 */
const getMyRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { assigned_volunteer: req.user._id };
    if (status) query.status = status;

    const requests = await Request.find(query)
      .populate('user_id', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: requests.length, requests });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/volunteers/matches/:requestId
 * @desc    Get AI-matched volunteers for a specific request
 * @access  Private (admin, elderly)
 */
const getMatchesForRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.requestId);
    if (!request) return res.status(404).json({ message: 'Request not found.' });

    const volunteers = await Volunteer.find({ verified: true, availability: true }).populate(
      'volunteer_id',
      'name email'
    );

    const matches = matchVolunteers(request, volunteers);

    res.json({ success: true, matches: matches.slice(0, 10) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getVolunteers,
  getMyProfile,
  updateAvailability,
  acceptRequest,
  rejectRequest,
  getMyRequests,
  getMatchesForRequest,
};
