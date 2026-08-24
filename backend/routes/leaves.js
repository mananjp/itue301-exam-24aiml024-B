const express = require('express');
const LeaveRequest = require('../models/LeaveRequest');
const Employee = require('../models/Employee');
const LeaveType = require('../models/LeaveType');
const authGuard = require('../middleware/authGuard');

const router = express.Router();

const ALLOWED_STATUS = ['approved', 'rejected'];

// POST /api/v1/leaves - apply for leave (protected)
router.post('/', authGuard, async (req, res, next) => {
  try {
    const { leaveTypeId, fromDate, toDate, days, reason } = req.body;

    if (!leaveTypeId || !fromDate || !toDate || days === undefined || days === null) {
      return res.status(400).json({ success: false, message: 'All required fields (leaveTypeId, fromDate, toDate, days) must be provided' });
    }

    const numDays = Number(days);
    if (isNaN(numDays) || numDays <= 0) {
      return res.status(400).json({ success: false, message: 'Days requested must be at least 1' });
    }

    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid fromDate or toDate format' });
    }

    if (start > end) {
      return res.status(400).json({ success: false, message: 'From date cannot be after To date' });
    }

    const leaveType = await LeaveType.findById(leaveTypeId);
    if (!leaveType) {
      return res.status(400).json({ success: false, message: 'Selected leave type not found' });
    }

    const employee = await Employee.findById(req.employee.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    if (numDays > employee.leaveBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient leave balance. Available: ${employee.leaveBalance} days, Requested: ${numDays} days`,
      });
    }

    const leaveRequest = await LeaveRequest.create({
      employeeId: employee._id,
      leaveTypeId,
      fromDate: start,
      toDate: end,
      days: numDays,
      reason: reason ? reason.trim() : '',
      status: 'pending',
    });

    const updatedEmployee = await Employee.findByIdAndUpdate(
      employee._id,
      { $inc: { leaveBalance: -numDays } },
      { new: true }
    );

    const populated = await LeaveRequest.findById(leaveRequest._id)
      .populate('leaveTypeId', 'name maxDaysPerYear color description')
      .populate('employeeId', 'name email department role leaveBalance');

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: populated,
      newBalance: updatedEmployee.leaveBalance,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/leaves/my - employee's own requests (protected)
router.get('/my', authGuard, async (req, res, next) => {
  try {
    const query = { employeeId: req.employee.id };
    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status.toLowerCase();
    }

    const leaves = await LeaveRequest.find(query)
      .populate('leaveTypeId', 'name maxDaysPerYear color description')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: leaves });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/leaves/all - HR only: get all employees' leave requests (protected)
router.get('/all', authGuard, async (req, res, next) => {
  try {
    if (req.employee.role !== 'hr') {
      return res.status(403).json({ success: false, message: 'Access denied. HR privileges required.' });
    }

    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status.toLowerCase();
    }
    if (req.query.leaveTypeId) {
      filter.leaveTypeId = req.query.leaveTypeId;
    }

    let leaves = await LeaveRequest.find(filter)
      .populate('employeeId', 'name email department role leaveBalance')
      .populate('leaveTypeId', 'name maxDaysPerYear color description')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    // In-memory filter for department or employee name search if requested
    if (req.query.department && req.query.department !== 'all') {
      leaves = leaves.filter(
        (l) => l.employeeId && l.employeeId.department.toLowerCase() === req.query.department.toLowerCase()
      );
    }

    if (req.query.search) {
      const q = req.query.search.toLowerCase();
      leaves = leaves.filter((l) => {
        const empName = l.employeeId?.name?.toLowerCase() || '';
        const empEmail = l.employeeId?.email?.toLowerCase() || '';
        const reason = l.reason?.toLowerCase() || '';
        const typeName = l.leaveTypeId?.name?.toLowerCase() || '';
        return empName.includes(q) || empEmail.includes(q) || reason.includes(q) || typeName.includes(q);
      });
    }

    res.status(200).json({ success: true, data: leaves, count: leaves.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/leaves/stats - Dashboard analytics for Employee and HR
router.get('/stats', authGuard, async (req, res, next) => {
  try {
    const isHR = req.employee.role === 'hr';

    if (isHR) {
      const totalRequests = await LeaveRequest.countDocuments();
      const pendingRequests = await LeaveRequest.countDocuments({ status: 'pending' });
      const approvedRequests = await LeaveRequest.countDocuments({ status: 'approved' });
      const rejectedRequests = await LeaveRequest.countDocuments({ status: 'rejected' });
      const cancelledRequests = await LeaveRequest.countDocuments({ status: 'cancelled' });
      const totalEmployees = await Employee.countDocuments();

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);

      const onLeaveTodayCount = await LeaveRequest.countDocuments({
        status: 'approved',
        fromDate: { $lte: endOfToday },
        toDate: { $gte: today },
      });

      return res.status(200).json({
        success: true,
        stats: {
          totalRequests,
          pendingRequests,
          approvedRequests,
          rejectedRequests,
          cancelledRequests,
          totalEmployees,
          onLeaveTodayCount,
        },
      });
    }

    // Individual Employee Stats
    const employee = await Employee.findById(req.employee.id);
    const myTotal = await LeaveRequest.countDocuments({ employeeId: req.employee.id });
    const myPending = await LeaveRequest.countDocuments({ employeeId: req.employee.id, status: 'pending' });
    const myApproved = await LeaveRequest.countDocuments({ employeeId: req.employee.id, status: 'approved' });
    const myRejected = await LeaveRequest.countDocuments({ employeeId: req.employee.id, status: 'rejected' });

    // Calculate approved leave days used
    const approvedLeaves = await LeaveRequest.find({ employeeId: req.employee.id, status: 'approved' });
    const usedDays = approvedLeaves.reduce((acc, curr) => acc + (curr.days || 0), 0);

    res.status(200).json({
      success: true,
      stats: {
        leaveBalance: employee ? employee.leaveBalance : 0,
        usedDays,
        totalRequests: myTotal,
        pendingRequests: myPending,
        approvedRequests: myApproved,
        rejectedRequests: myRejected,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/leaves/:id/status - HR approves or rejects a leave request (protected, HR only)
router.patch('/:id/status', authGuard, async (req, res, next) => {
  try {
    if (req.employee.role !== 'hr') {
      return res.status(403).json({ success: false, message: 'Forbidden. Only HR managers can approve or reject leave requests.' });
    }

    const { status, reviewRemarks } = req.body;

    if (!ALLOWED_STATUS.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ALLOWED_STATUS.join(', ')}`,
      });
    }

    const leaveRequest = await LeaveRequest.findById(req.params.id);
    if (!leaveRequest) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    const previousStatus = leaveRequest.status;

    // Refund logic:
    // 1) If going from pending/approved to rejected, refund days to employee
    if (previousStatus !== 'rejected' && status === 'rejected') {
      await Employee.findByIdAndUpdate(leaveRequest.employeeId, {
        $inc: { leaveBalance: leaveRequest.days },
      });
    }

    // 2) If going from rejected to approved, re-deduct days
    if (previousStatus === 'rejected' && status === 'approved') {
      const emp = await Employee.findById(leaveRequest.employeeId);
      if (emp.leaveBalance < leaveRequest.days) {
        return res.status(400).json({
          success: false,
          message: `Cannot approve. Employee only has ${emp.leaveBalance} days remaining.`,
        });
      }
      await Employee.findByIdAndUpdate(leaveRequest.employeeId, {
        $inc: { leaveBalance: -leaveRequest.days },
      });
    }

    leaveRequest.status = status;
    if (reviewRemarks !== undefined) {
      leaveRequest.reviewRemarks = reviewRemarks;
    }
    leaveRequest.reviewedBy = req.employee.id;
    leaveRequest.reviewedAt = new Date();
    await leaveRequest.save();

    const updated = await LeaveRequest.findById(leaveRequest._id)
      .populate('employeeId', 'name email department role leaveBalance')
      .populate('leaveTypeId', 'name maxDaysPerYear color description')
      .populate('reviewedBy', 'name email');

    res.status(200).json({
      success: true,
      message: `Leave request marked as ${status}`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/leaves/:id/cancel - Employee cancels their own pending leave request (protected)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const leaveRequest = await LeaveRequest.findById(req.params.id);

    if (!leaveRequest) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    if (leaveRequest.employeeId.toString() !== req.employee.id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own leave requests.' });
    }

    if (leaveRequest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Only pending requests can be cancelled. Current status is ${leaveRequest.status}`,
      });
    }

    leaveRequest.status = 'cancelled';
    await leaveRequest.save();

    // Refund days
    const employee = await Employee.findByIdAndUpdate(
      req.employee.id,
      { $inc: { leaveBalance: leaveRequest.days } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Leave request cancelled and days refunded to your balance.',
      data: leaveRequest,
      newBalance: employee.leaveBalance,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
