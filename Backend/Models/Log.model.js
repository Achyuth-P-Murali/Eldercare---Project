const mongoose = require('mongoose');

const logSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
    },
    ip: {
      type: String,
    },
    level: {
      type: String,
      enum: ['info', 'warning', 'error'],
      default: 'info',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Log', logSchema);
