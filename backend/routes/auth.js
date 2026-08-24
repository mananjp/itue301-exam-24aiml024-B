const express = require('express');
const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

// POST /api/v1/auth/login - authenticate employee, issue token
router.post('/login', async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const employee = await Employee.findOne({ email: email.toLowerCase().trim() });

    if (!employee) {
      return res.status(401).json({
        success: false,
        message: `Employee with email "${email}" not found. Try one of the demo accounts!`,
      });
    }

    const token = jwt.sign(
      { id: employee._id, role: employee.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(200).json({
      success: true,
      token,
      employee: {
        id: employee._id,
        _id: employee._id,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        role: employee.role,
        leaveBalance: employee.leaveBalance,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/auth/me - get current employee profile & latest balance
router.get('/me', authGuard, async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.employee.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    res.status(200).json({
      success: true,
      employee: {
        id: employee._id,
        _id: employee._id,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        role: employee.role,
        leaveBalance: employee.leaveBalance,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/auth/demo-users - public list of demo accounts for easy quick-login
router.get('/demo-users', async (req, res, next) => {
  try {
    const employees = await Employee.find().select('name email department role leaveBalance');
    res.status(200).json({ success: true, data: employees });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
