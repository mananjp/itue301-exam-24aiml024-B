const express = require('express');
const Employee = require('../models/Employee');
const LeaveRequest = require('../models/LeaveRequest');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

// GET /api/v1/employees - HR only list all employees with leave stats
router.get('/', authGuard, async (req, res, next) => {
  try {
    if (req.employee.role !== 'hr') {
      return res.status(403).json({ success: false, message: 'Access denied. HR privileges required.' });
    }

    const employees = await Employee.find().sort({ name: 1 });

    // Attach leave count info for each employee
    const enrichedEmployees = await Promise.all(
      employees.map(async (emp) => {
        const totalLeaves = await LeaveRequest.countDocuments({ employeeId: emp._id });
        const pendingLeaves = await LeaveRequest.countDocuments({ employeeId: emp._id, status: 'pending' });
        const approvedLeaves = await LeaveRequest.countDocuments({ employeeId: emp._id, status: 'approved' });

        return {
          id: emp._id,
          _id: emp._id,
          name: emp.name,
          email: emp.email,
          department: emp.department,
          role: emp.role,
          leaveBalance: emp.leaveBalance,
          totalLeaves,
          pendingLeaves,
          approvedLeaves,
          createdAt: emp.createdAt,
        };
      })
    );

    res.status(200).json({ success: true, data: enrichedEmployees });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/employees/on-leave-today - List employees currently on approved leave today
router.get('/on-leave-today', authGuard, async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const activeLeaves = await LeaveRequest.find({
      status: 'approved',
      fromDate: { $lte: endOfToday },
      toDate: { $gte: today },
    })
      .populate('employeeId', 'name email department role')
      .populate('leaveTypeId', 'name color');

    res.status(200).json({ success: true, data: activeLeaves });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
