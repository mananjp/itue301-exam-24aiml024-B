# NexusLeave — Employee Leave Management System

A production-ready full-stack MERN application (React + Vite + Express + MongoDB/Mongoose) for employees to apply for leave, track their leave history, and for HR administrators to manage approvals, monitor attendance, and oversee employee leave quotas.

---

## 🌟 Key Features

### For Employees
- **Quick 1-Click Demo Login**: Switch between demo employee and HR accounts effortlessly.
- **Real-Time Leave Balance**: Live tracking of available leave quota with immediate updates upon actions.
- **Smart Leave Application**:
  - Interactive leave category selection cards with visual quota indicators.
  - Automatic duration calculator.
  - Balance safety checks to prevent applying for more days than available.
  - Reason input with character limit countdown.
- **Leave History & Status Dashboard**:
  - KPI metric cards (Available Balance, Pending, Approved, Rejected).
  - Multi-status filter tabs (All, Pending, Approved, Rejected, Cancelled).
  - Instant client-side search across leave types, dates, and reasons.
  - Self-cancellation of pending requests with automatic balance refund.

### For HR Managers
- **Dedicated HR Portal & Role Protection**: Protected access restricted exclusively to users with `role: 'hr'`.
- **Leave Approval Queue**:
  - Detailed overview of all employee leave applications.
  - Quick 1-click approvals or approval/rejection with customized reviewer notes.
  - **Automatic Balance Refund on Rejection**: If a request is rejected, the deducted days are automatically refunded to the employee's balance.
  - Filter by department, status, or search by employee name and reason.
- **Employee Directory**: Staff directory displaying email, department, role, remaining balance, and historical requests count.
- **Leave Policies**: Visual summary of leave categories, descriptions, and annual limits.
- **Analytics & KPIs**: Organization metrics including pending reviews, total approved requests, staff count, and employees on leave today.

---

## 🏗️ Project Architecture

```
24AIML024_ITUE301_cpe/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection logic
│   ├── middleware/
│   │   ├── authGuard.js          # JWT Bearer token authentication
│   │   ├── errorHandler.js       # Global error handler middleware
│   │   └── requestLogger.js      # [METHOD] [PATH] [TIMESTAMP] logging
│   ├── models/
│   │   ├── Employee.js           # Employee schema (name, email, department, role, balance)
│   │   ├── LeaveRequest.js       # Leave application schema (dates, days, reason, status, remarks)
│   │   └── LeaveType.js          # Leave category schema (name, maxDays, description, color)
│   ├── routes/
│   │   ├── auth.js               # Login, /me profile, /demo-users
│   │   ├── employees.js          # HR staff directory and on-leave-today
│   │   ├── leaveTypes.js         # Public listing and HR creation
│   │   └── leaves.js             # Apply, My leaves, HR all leaves, Stats, Status update, Cancel
│   ├── seed.js                   # Database seed script with demo dataset
│   ├── server.js                 # Express application & auto-seeding
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js          # Axios client with JWT & 401 interceptors
│   │   ├── components/
│   │   │   ├── LeaveRequestCard.jsx  # Reusable card with badges & actions
│   │   │   └── Navbar.jsx            # Glassmorphism header with active states & balance
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # Authentication state, sync & toast notifications
│   │   ├── pages/
│   │   │   ├── ApplyLeavePage.jsx# Interactive leave application form
│   │   │   ├── HRPanel.jsx       # Complete HR administration portal
│   │   │   ├── LoginPage.jsx     # Modern login with 1-click demo switcher
│   │   │   └── MyLeavesPage.jsx  # Employee leave tracker with filters & search
│   │   ├── App.jsx               # Route definitions with ProtectedRoute & HRRoute
│   │   ├── index.css             # Comprehensive CSS design system
│   │   └── main.jsx
│   └── package.json
└── package.json                  # Root orchestration scripts (concurrently)
```

---

## ⚡ Quick Start

### 1. Prerequisites
- Node.js (v18+)
- MongoDB running locally on `localhost:27017` (or MongoDB Atlas connection URI)

### 2. Install Dependencies
Run from project root:
```bash
npm run install:all
```

### 3. Seed Sample Data
Populate the database with sample employees, leave types, and leave requests:
```bash
npm run seed
```

### 4. Start Application
Launch both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

---

## 👥 Demo Accounts

| Name | Email | Role | Department | Default Balance |
|---|---|---|---|---|
| **Alice Sharma** | `alice@company.com` | `employee` | Engineering | 17 Days |
| **Bob Mehta** | `bob.hr@company.com` | `hr` | Human Resources | 20 Days |
| **Charlie Roy** | `charlie@company.com` | `employee` | Product Design | 16 Days |
| **Diana Prince** | `diana@company.com` | `employee` | Product Management | 22 Days |

---

## 📡 API Endpoints

### Auth
- `POST /api/v1/auth/login` — Authenticate employee by email, returns JWT & user details
- `GET /api/v1/auth/me` — Fetch current user profile & latest leave balance (Protected)
- `GET /api/v1/auth/demo-users` — List available sample demo accounts (Public)

### Leave Types
- `GET /api/v1/leave-types` — List all leave categories and quotas (Public)
- `POST /api/v1/leave-types` — Create a new leave category (Protected, HR only)

### Leaves
- `POST /api/v1/leaves` — Apply for leave with real-time balance validation and atomic deduction (Protected)
- `GET /api/v1/leaves/my` — Get logged-in employee's leave requests with status filter (Protected)
- `GET /api/v1/leaves/all` — HR only: List all employee leave applications with search and filters (Protected, HR only)
- `GET /api/v1/leaves/stats` — Metrics for Employee (balance, used, pending) and HR (total, pending, staff, away today) (Protected)
- `PATCH /api/v1/leaves/:id/status` — HR approve/reject request; automatically refunds balance on rejection (Protected, HR only)
- `PATCH /api/v1/leaves/:id/cancel` — Employee cancels pending request; automatically refunds balance (Protected)

### Employees (HR Only)
- `GET /api/v1/employees` — Staff directory with departments, roles, balances, and request totals (Protected, HR only)
- `GET /api/v1/employees/on-leave-today` — List employees currently away on approved leave (Protected, HR only)

---

## 🧪 Verification & Testing

To run the automated backend integration test suite:
```bash
cd backend
npm test
```
