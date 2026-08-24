require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const Employee = require('./models/Employee');
const seedData = require('./seed');

const authRoutes = require('./routes/auth');
const leaveTypeRoutes = require('./routes/leaveTypes');
const leaveRoutes = require('./routes/leaves');
const employeeRoutes = require('./routes/employees');

const app = express();

// Initialize DB and Auto-seed if empty
connectDB().then(async () => {
  try {
    const count = await Employee.countDocuments();
    if (count === 0) {
      console.log('Database is empty. Running initial seed...');
      await seedData();
    }
  } catch (err) {
    console.error('Auto-seed check error:', err.message);
  }
});

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/leave-types', leaveTypeRoutes);
app.use('/api/v1/leaves', leaveRoutes);
app.use('/api/v1/employees', employeeRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Employee Leave Management API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      leaveTypes: '/api/v1/leave-types',
      leaves: '/api/v1/leaves',
      employees: '/api/v1/employees',
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Global error handler - must be last
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Leave Management Server running on port ${PORT}`));
