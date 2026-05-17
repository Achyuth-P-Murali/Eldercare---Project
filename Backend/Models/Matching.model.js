const mongoose = require('mongoose');

const matchingSchema = new mongoose.Schema(
  {
    request_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      required: true,
    },
    volunteer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    // Scoring breakdown
    scoreBreakdown: {
      skillMatch: { type: Number, default: 0 },
      availabilityScore: { type: Number, default: 0 },
      ratingScore: { type: Number, default: 0 },
      priorityBonus: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['suggested', 'accepted', 'rejected'],
      default: 'suggested',
    },
  },
  { timestamps: true }
);

matchingSchema.index({ request_id: 1 });
matchingSchema.index({ volunteer_id: 1 });

module.exports = mongoose.model('Matching', matchingSchema);
