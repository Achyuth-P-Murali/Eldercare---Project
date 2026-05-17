const Request = require('../models/Request.model');
const Volunteer = require('../models/Volunteer.model');
const Matching = require('../models/Matching.model');
const Log = require('../models/Log.model');
const { analyzeRequest, matchVolunteers } = require('../services/ai.service');

/**
 * @route   POST /api/requests
 * @desc    Create a new service request (elderly only)
 * @access  Private (elderly)
 */
const createRequest = async (req, res) => {
  try {
    const { title, description, location } = req.body;

    // AI analysis
    const aiResult = analyzeRequest(title, description);

    const request = await Request.create({
      user_id: req.user._id,
      title,
      description,
      location,
      category: aiResult.category,
      priority: aiResult.priority,
      ai_category_confidence: aiResult.ai_category_confidence,
      ai_priority_keywords: aiResult.ai_priority_keywords,
    });

    // Auto-match volunteers
    const allVolunteers = await Volunteer.find({}).populate('volunteer_id', 'name email');
    const matches = matchVolunteers(request, allVolunteers);

    // Save top 5 matches
    if (matches.length > 0) {
      const matchDocs = matches.slice(0, 5).map((m) => ({
        request_id: request._id,
        volunteer_id: m.volunteer_id,
        score: m.score,
        scoreBreakdown: m.scoreBreakdown,
      }));
      await Matching.insertMany(matchDocs);
    }

    // Log
    await Log.create({
      action: 'REQUEST_CREATED',
      user_id: req.user._id,
      details: { requestId: request._id, category: request.category, priority: request.priority },
    });

    // Notify via socket
    const io = req.app.get('io');
    if (io) io.emit('new_request', { request });

    res.status(201).json({
      success: true,
      message: 'Request created successfully.',
      request,
      aiAnalysis: aiResult,
      matchedVolunteers: matches.slice(0, 3),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/requests
 * @desc    Get requests (filtered by role)
 * @access  Private
 */
const getRequests = async (req, res) => {
  try {
    const { status, category, priority, page = 1, limit = 10 } = req.query;
    const query = {};

    // Elderly: see only their own requests
    if (req.user.role === 'elderly') {
      query.user_id = req.user._id;
    }

    // Volunteer: see pending/available requests
    if (req.user.role === 'volunteer') {
      query.status = 'pending';
    }

    // Admin: see all
    // Additional filters
    if (status && req.user.role !== 'volunteer') query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Request.countDocuments(query);

    const requests = await Request.find(query)
      .populate('user_id', 'name email phone')
      .populate('assigned_volunteer', 'name email phone')
      .sort({ priority: 1, createdAt: -1 }) // High priority first
      .skip(skip)
      .limit(Number(limit));

    // Sort: High > Medium > Low
    const priorityOrder = { High: 0, Medium: 1, Low: 2 };
    const sorted = requests.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

    res.json({
      success: true,
      count: sorted.length,
      total,
      pages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      requests: sorted,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   GET /api/requests/:id
 * @desc    Get single request
 * @access  Private
 */
const getRequestById = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id)
      .populate('user_id', 'name email phone')
      .populate('assigned_volunteer', 'name email phone');

    if (!request) return res.status(404).json({ message: 'Request not found.' });

    // Elderly can only view their own requests
    if (req.user.role === 'elderly' && request.user_id._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    // Get matched volunteers for this request (admin/elderly)
    let matches = [];
    if (req.user.role === 'admin' || request.user_id._id.toString() === req.user._id.toString()) {
      matches = await Matching.find({ request_id: request._id })
        .populate({ path: 'volunteer_id', populate: { path: 'volunteer_id', select: 'name email' } })
        .sort({ score: -1 })
        .limit(5);
    }

    res.json({ success: true, request, matches });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   PUT /api/requests/:id
 * @desc    Update request
 * @access  Private
 */
const updateRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found.' });

    // Elderly: can only update their own pending requests
    if (req.user.role === 'elderly') {
      if (request.user_id.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied.' });
      }
      if (!['pending'].includes(request.status)) {
        return res.status(400).json({ message: 'You can only edit pending requests.' });
      }
    }

    // Volunteer: can only update status of their assigned requests
    if (req.user.role === 'volunteer') {
      if (request.assigned_volunteer?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'This request is not assigned to you.' });
      }
      const allowed = ['in-progress', 'completed'];
      if (!allowed.includes(req.body.status)) {
        return res.status(400).json({ message: 'Volunteers can only set status to in-progress or completed.' });
      }
    }

    const { title, description, location, status, rating, feedback } = req.body;
    const updates = {};

    if (title) updates.title = title;
    if (description) {
      updates.description = description;
      // Re-run AI if description changed
      const aiResult = analyzeRequest(title || request.title, description);
      updates.category = aiResult.category;
      updates.priority = aiResult.priority;
    }
    if (location) updates.location = location;
    if (status) {
      updates.status = status;
      if (status === 'in-progress') updates.startedAt = new Date();
      if (status === 'completed') {
        updates.completedAt = new Date();
        // Increment volunteer's completed count
        if (request.assigned_volunteer) {
          await Volunteer.findOneAndUpdate(
            { volunteer_id: request.assigned_volunteer },
            { $inc: { completedRequests: 1 } }
          );
        }
      }
      if (status === 'cancelled') updates.cancelledAt = new Date();
    }
    if (rating) updates.rating = rating;
    if (feedback) updates.feedback = feedback;

    const updated = await Request.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
      .populate('user_id', 'name email')
      .populate('assigned_volunteer', 'name email');

    // Notify via socket
    const io = req.app.get('io');
    if (io) {
      io.to(request.user_id.toString()).emit('request_updated', { request: updated });
      if (request.assigned_volunteer) {
        io.to(request.assigned_volunteer.toString()).emit('request_updated', { request: updated });
      }
    }

    await Log.create({
      action: 'REQUEST_UPDATED',
      user_id: req.user._id,
      details: { requestId: request._id, changes: updates },
    });

    res.json({ success: true, message: 'Request updated.', request: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * @route   DELETE /api/requests/:id
 * @desc    Cancel/Delete a request
 * @access  Private (elderly - cancel their own pending; admin - delete any)
 */
const deleteRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found.' });

    if (req.user.role === 'elderly') {
      if (request.user_id.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied.' });
      }
      if (!['pending'].includes(request.status)) {
        return res.status(400).json({ message: 'You can only cancel pending requests.' });
      }
      // Soft cancel for elderly
      await Request.findByIdAndUpdate(req.params.id, { status: 'cancelled', cancelledAt: new Date() });
      return res.json({ success: true, message: 'Request cancelled.' });
    }

    // Admin: hard delete
    if (req.user.role === 'admin') {
      await Request.findByIdAndDelete(req.params.id);
      await Matching.deleteMany({ request_id: req.params.id });
      return res.json({ success: true, message: 'Request deleted.' });
    }

    res.status(403).json({ message: 'Access denied.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createRequest, getRequests, getRequestById, updateRequest, deleteRequest };
