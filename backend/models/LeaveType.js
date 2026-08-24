const mongoose = require('mongoose');

const leaveTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Leave type name is required'],
      enum: ['Casual', 'Sick', 'Earned', 'CompOff'],
      trim: true,
      unique: true,
    },
    maxDaysPerYear: {
      type: Number,
      required: [true, 'maxDaysPerYear is required'],
      min: [1, 'Must allow at least 1 day'],
    },
    description: {
      type: String,
      default: '',
    },
    color: {
      type: String,
      default: '#4F46E5',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LeaveType', leaveTypeSchema);
