const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: ['Medical', 'Grocery', 'Emergency', 'Transportation', 'Companionship', 'Home Repair', 'Technology Help', 'Other'],
      default: 'Other',
    },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'in-progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    assigned_volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // AI-generated fields
    ai_category_confidence: {
      type: Number,
      default: 0,
    },
    ai_priority_keywords: {
      type: [String],
      default: [],
    },
    // Timeline
    acceptedAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    // Feedback
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    feedback: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Indexes for common queries
requestSchema.index({ user_id: 1, status: 1 });
requestSchema.index({ status: 1, priority: 1 });
requestSchema.index({ assigned_volunteer: 1 });

module.exports = mongoose.model('Request', requestSchema);
