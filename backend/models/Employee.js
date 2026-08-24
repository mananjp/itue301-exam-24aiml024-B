const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
    },
    role: {
      type: String,
      enum: ['employee', 'hr'],
      default: 'employee',
    },
    leaveBalance: {
      type: Number,
      default: 20,
      min: [0, 'Leave balance cannot be negative'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', employeeSchema);
