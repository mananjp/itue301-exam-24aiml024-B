require('dotenv').config();
const mongoose = require('mongoose');
const Employee = require('./models/Employee');
const LeaveType = require('./models/LeaveType');
const LeaveRequest = require('./models/LeaveRequest');

const seedData = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/leave_management_db';
  console.log(`Connecting to MongoDB at: ${mongoUri}`);
  await mongoose.connect(mongoUri);

  // Clear existing collections
  await LeaveRequest.deleteMany({});
  await LeaveType.deleteMany({});
  await Employee.deleteMany({});

  console.log('Cleared existing data.');

  // 1. Insert Leave Types
  const leaveTypes = await LeaveType.insertMany([
    {
      name: 'Casual',
      maxDaysPerYear: 12,
      description: 'Personal errands, short trips, and sudden needs',
      color: '#3B82F6',
    },
    {
      name: 'Sick',
      maxDaysPerYear: 10,
      description: 'Medical emergencies, illness, and doctor appointments',
      color: '#EF4444',
    },
    {
      name: 'Earned',
      maxDaysPerYear: 15,
      description: 'Planned annual vacation and extended personal time off',
      color: '#10B981',
    },
    {
      name: 'CompOff',
      maxDaysPerYear: 5,
      description: 'Compensatory off earned for working on weekends/holidays',
      color: '#F59E0B',
    },
  ]);

  const casualType = leaveTypes.find((t) => t.name === 'Casual');
  const sickType = leaveTypes.find((t) => t.name === 'Sick');
  const earnedType = leaveTypes.find((t) => t.name === 'Earned');
  const compOffType = leaveTypes.find((t) => t.name === 'CompOff');

  // 2. Insert Sample Employees
  const employees = await Employee.insertMany([
    {
      name: 'Alice Sharma',
      email: 'alice@company.com',
      department: 'Engineering',
      role: 'employee',
      leaveBalance: 17,
    },
    {
      name: 'Bob Mehta',
      email: 'bob.hr@company.com',
      department: 'Human Resources',
      role: 'hr',
      leaveBalance: 20,
    },
    {
      name: 'Charlie Roy',
      email: 'charlie@company.com',
      department: 'Product Design',
      role: 'employee',
      leaveBalance: 16,
    },
    {
      name: 'Diana Prince',
      email: 'diana@company.com',
      department: 'Product Management',
      role: 'employee',
      leaveBalance: 22,
    },
  ]);

  const alice = employees.find((e) => e.email === 'alice@company.com');
  const bob = employees.find((e) => e.email === 'bob.hr@company.com');
  const charlie = employees.find((e) => e.email === 'charlie@company.com');
  const diana = employees.find((e) => e.email === 'diana@company.com');

  // 3. Insert Sample Leave Requests
  const today = new Date();
  const nextWeekStart = new Date(today);
  nextWeekStart.setDate(today.getDate() + 4);
  const nextWeekEnd = new Date(today);
  nextWeekEnd.setDate(today.getDate() + 6);

  const pastStart = new Date(today);
  pastStart.setDate(today.getDate() - 10);
  const pastEnd = new Date(today);
  pastEnd.setDate(today.getDate() - 8);

  const futureStart = new Date(today);
  futureStart.setDate(today.getDate() + 14);
  const futureEnd = new Date(today);
  futureEnd.setDate(today.getDate() + 16);

  await LeaveRequest.insertMany([
    {
      employeeId: alice._id,
      leaveTypeId: casualType._id,
      fromDate: nextWeekStart,
      toDate: nextWeekEnd,
      days: 3,
      reason: 'Family vacation and personal travel',
      status: 'pending',
    },
    {
      employeeId: alice._id,
      leaveTypeId: sickType._id,
      fromDate: pastStart,
      toDate: pastEnd,
      days: 2,
      reason: 'Viral fever and prescribed medical rest',
      status: 'approved',
      reviewRemarks: 'Approved. Get well soon!',
      reviewedBy: bob._id,
      reviewedAt: new Date(pastStart),
    },
    {
      employeeId: charlie._id,
      leaveTypeId: compOffType._id,
      fromDate: nextWeekStart,
      toDate: nextWeekStart,
      days: 1,
      reason: 'Taking comp-off for working during last Saturday release',
      status: 'pending',
    },
    {
      employeeId: charlie._id,
      leaveTypeId: casualType._id,
      fromDate: pastStart,
      toDate: pastEnd,
      days: 3,
      reason: 'Attending friend wedding ceremony',
      status: 'rejected',
      reviewRemarks: 'Sorry Charlie, team had an urgent client demo on those dates.',
      reviewedBy: bob._id,
      reviewedAt: new Date(pastStart),
    },
    {
      employeeId: diana._id,
      leaveTypeId: earnedType._id,
      fromDate: futureStart,
      toDate: futureEnd,
      days: 3,
      reason: 'Annual Product Leaders Summit and conference',
      status: 'approved',
      reviewRemarks: 'Approved! Please share insights upon return.',
      reviewedBy: bob._id,
      reviewedAt: new Date(),
    },
  ]);

  console.log('✅ Seed data inserted successfully!');
  console.log(`Inserted ${leaveTypes.length} leave types`);
  console.log(`Inserted ${employees.length} employees`);
  console.log('Demo Accounts:');
  console.log('1) alice@company.com (Employee)');
  console.log('2) bob.hr@company.com (HR Manager)');
  console.log('3) charlie@company.com (Employee)');
  console.log('4) diana@company.com (Employee)');
};

// If run directly
if (require.main === module) {
  seedData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = seedData;
