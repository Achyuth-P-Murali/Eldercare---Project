const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema(
  {
    volunteer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    skills: {
      type: [String],
      default: [],
      // e.g. ['medical', 'grocery', 'transportation', 'companionship', 'emergency']
    },
    availability: {
      type: Boolean,
      default: true,
    },
    availabilitySchedule: {
      monday: { type: Boolean, default: true },
      tuesday: { type: Boolean, default: true },
      wednesday: { type: Boolean, default: true },
      thursday: { type: Boolean, default: true },
      friday: { type: Boolean, default: true },
      saturday: { type: Boolean, default: false },
      sunday: { type: Boolean, default: false },
    },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    verified: {
      type: Boolean,
      default: false,
    },
    completedRequests: {
      type: Number,
      default: 0,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    location: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Virtual for user details
volunteerSchema.virtual('user', {
  ref: 'User',
  localField: 'volunteer_id',
  foreignField: '_id',
  justOne: true,
});

module.exports = mongoose.model('Volunteer', volunteerSchema);
