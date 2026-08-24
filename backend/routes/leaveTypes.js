const express = require('express');
const LeaveType = require('../models/LeaveType');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

// GET /api/v1/leave-types - public list
router.get('/', async (req, res, next) => {
  try {
    const leaveTypes = await LeaveType.find().sort({ name: 1 });
    res.status(200).json({ success: true, data: leaveTypes });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/leave-types - HR create new leave type
router.post('/', authGuard, async (req, res, next) => {
  try {
    if (req.employee.role !== 'hr') {
      return res.status(403).json({ success: false, message: 'HR access required to manage leave types' });
    }

    const { name, maxDaysPerYear, description, color } = req.body;
    if (!name || !maxDaysPerYear) {
      return res.status(400).json({ success: false, message: 'Name and maxDaysPerYear are required' });
    }

    const created = await LeaveType.create({
      name,
      maxDaysPerYear,
      description: description || '',
      color: color || '#4F46E5',
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
