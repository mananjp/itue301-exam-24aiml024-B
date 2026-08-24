import { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import api from '../api/axios.js';

const HRPanel = () => {
  const { role, showToast } = useContext(AuthContext);

  const [activeTab, setActiveTab] = useState('requests'); // 'requests' | 'employees' | 'policies'
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [stats, setStats] = useState(null);

  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending'); // default to pending for fast HR action
  const [deptFilter, setDeptFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State for Review/Approve/Reject
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [modalAction, setModalAction] = useState(null); // 'approved' | 'rejected'
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch all HR data
  const fetchData = useCallback(async () => {
    if (role !== 'hr') return;
    setLoading(true);
    try {
      const [leavesRes, statsRes, empRes, typesRes] = await Promise.all([
        api.get('/leaves/all'),
        api.get('/leaves/stats'),
        api.get('/employees'),
        api.get('/leave-types'),
      ]);

      if (leavesRes.data.success) setLeaves(leavesRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (empRes.data.success) setEmployees(empRes.data.data);
      if (typesRes.data.success) setLeaveTypes(typesRes.data.data);
    } catch (err) {
      showToast('Failed to load HR dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Open review modal
  const openReviewModal = (leave, actionType) => {
    setSelectedLeave(leave);
    setModalAction(actionType);
    setReviewRemarks('');
  };

  // Close modal
  const closeModal = () => {
    setSelectedLeave(null);
    setModalAction(null);
    setReviewRemarks('');
  };

  // Execute status update (Approve or Reject)
  const handleConfirmStatus = async () => {
    if (!selectedLeave || !modalAction) return;

    setActionLoading(true);
    try {
      const res = await api.patch(`/leaves/${selectedLeave._id}/status`, {
        status: modalAction,
        reviewRemarks: reviewRemarks.trim(),
      });

      if (res.data.success) {
        showToast(
          `Leave request for ${selectedLeave.employeeId?.name || 'Employee'} marked as ${modalAction}.`,
          'success'
        );
        closeModal();
        fetchData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update leave status.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Quick 1-click Approve
  const handleQuickApprove = async (leave) => {
    try {
      const res = await api.patch(`/leaves/${leave._id}/status`, {
        status: 'approved',
        reviewRemarks: 'Approved by HR',
      });

      if (res.data.success) {
        showToast(`Approved leave for ${leave.employeeId?.name || 'Employee'}.`, 'success');
        fetchData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to approve request.', 'error');
    }
  };

  // Filter leaves
  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      // Status filter
      if (statusFilter !== 'all' && l.status !== statusFilter.toLowerCase()) {
        return false;
      }
      // Department filter
      if (deptFilter !== 'all' && l.employeeId?.department?.toLowerCase() !== deptFilter.toLowerCase()) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const empName = l.employeeId?.name?.toLowerCase() || '';
        const empEmail = l.employeeId?.email?.toLowerCase() || '';
        const typeName = l.leaveTypeId?.name?.toLowerCase() || '';
        const reason = l.reason?.toLowerCase() || '';
        if (!empName.includes(q) && !empEmail.includes(q) && !typeName.includes(q) && !reason.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [leaves, statusFilter, deptFilter, searchQuery]);

  // Extract unique departments for filter dropdown
  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => e.department).filter(Boolean));
    return Array.from(set);
  }, [employees]);

  if (role !== 'hr') {
    return (
      <div style={{ maxWidth: '500px', margin: '4rem auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: '3rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-danger)' }}>
            Access Denied
          </h2>
          <p style={{ color: 'var(--color-gray-600)', margin: '0.75rem 0 1.5rem' }}>
            This section is restricted to Human Resources (HR) administrators. Please sign in with an HR account.
          </p>
          <button
            onClick={() => (window.location.href = '/')}
            className="btn btn-primary"
          >
            Switch to HR Demo Account →
          </button>
        </div>
      </div>
    );
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">HR Management Portal</h1>
          <p className="page-subtitle">
            Review organization leave requests, manage employee balances, and monitor attendance
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="filter-tabs">
          <button
            type="button"
            className={`filter-tab ${activeTab === 'requests' ? 'active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            📋 Leave Approvals ({stats?.pendingRequests ?? 0})
          </button>
          <button
            type="button"
            className={`filter-tab ${activeTab === 'employees' ? 'active' : ''}`}
            onClick={() => setActiveTab('employees')}
          >
            👥 Employee Directory ({employees.length})
          </button>
          <button
            type="button"
            className={`filter-tab ${activeTab === 'policies' ? 'active' : ''}`}
            onClick={() => setActiveTab('policies')}
          >
            📑 Leave Policies ({leaveTypes.length})
          </button>
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon warning">⏳</div>
          <div className="stat-info">
            <span className="stat-label">Pending Reviews</span>
            <span className="stat-value">{stats?.pendingRequests ?? 0}</span>
            <span className="stat-subtext">Requires HR action</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">✅</div>
          <div className="stat-info">
            <span className="stat-label">Approved Requests</span>
            <span className="stat-value">{stats?.approvedRequests ?? 0}</span>
            <span className="stat-subtext">Total approved</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon primary">👥</div>
          <div className="stat-info">
            <span className="stat-label">Total Staff</span>
            <span className="stat-value">{stats?.totalEmployees ?? employees.length}</span>
            <span className="stat-subtext">Active employees</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon info">🏖️</div>
          <div className="stat-info">
            <span className="stat-label">On Leave Today</span>
            <span className="stat-value">{stats?.onLeaveTodayCount ?? 0}</span>
            <span className="stat-subtext">Staff currently away</span>
          </div>
        </div>
      </div>

      {/* TAB 1: LEAVE REQUESTS APPROVAL QUEUE */}
      {activeTab === 'requests' && (
        <>
          {/* Filter Bar */}
          <div className="filter-bar">
            <div className="filter-tabs">
              {[
                { label: 'Pending Action', value: 'pending' },
                { label: 'Approved', value: 'approved' },
                { label: 'Rejected', value: 'rejected' },
                { label: 'All Requests', value: 'all' },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`filter-tab ${statusFilter === item.value ? 'active' : ''}`}
                  onClick={() => setStatusFilter(item.value)}
                >
                  {item.label}
                  {item.value === 'pending' && stats?.pendingRequests > 0 && (
                    <span
                      style={{
                        marginLeft: '6px',
                        background: '#f59e0b',
                        color: 'white',
                        fontSize: '0.7rem',
                        padding: '1px 6px',
                        borderRadius: '10px',
                      }}
                    >
                      {stats.pendingRequests}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {/* Department filter */}
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="form-control"
                style={{ width: 'auto', minWidth: '160px', padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              {/* Search */}
              <div className="search-input-wrapper">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  className="form-control search-input"
                  placeholder="Search employee, email, reason..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Table of Requests */}
          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              <p>Loading leave requests...</p>
            </div>
          ) : filteredLeaves.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🎉</div>
              <h2 className="empty-title">All Caught Up!</h2>
              <p className="empty-desc">
                {statusFilter === 'pending'
                  ? 'There are no pending leave requests awaiting approval at this time.'
                  : 'No leave requests matched your selected filters.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Leave Type</th>
                    <th>Date Range</th>
                    <th>Days</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeaves.map((leave) => (
                    <tr key={leave._id}>
                      {/* Employee info */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong style={{ color: 'var(--color-gray-900)' }}>
                            {leave.employeeId?.name || 'Unknown Employee'}
                          </strong>
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)' }}>
                            {leave.employeeId?.department} • Bal: {leave.employeeId?.leaveBalance ?? 'N/A'} d
                          </span>
                        </div>
                      </td>

                      {/* Leave Type */}
                      <td>
                        <span
                          className="badge badge-type"
                          style={{
                            borderColor: leave.leaveTypeId?.color ? `${leave.leaveTypeId.color}40` : undefined,
                            backgroundColor: leave.leaveTypeId?.color ? `${leave.leaveTypeId.color}15` : undefined,
                            color: leave.leaveTypeId?.color || '#4F46E5',
                          }}
                        >
                          {leave.leaveTypeId?.name || 'Leave'}
                        </span>
                      </td>

                      {/* Dates */}
                      <td>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                          {formatDate(leave.fromDate)}
                          <span style={{ color: 'var(--color-gray-400)', margin: '0 4px' }}>→</span>
                          {formatDate(leave.toDate)}
                        </div>
                      </td>

                      {/* Days */}
                      <td>
                        <strong style={{ color: 'var(--color-primary)', fontSize: '0.95rem' }}>
                          {leave.days} {leave.days === 1 ? 'day' : 'days'}
                        </strong>
                      </td>

                      {/* Reason */}
                      <td style={{ maxWidth: '240px' }}>
                        <p
                          style={{
                            fontSize: '0.825rem',
                            color: 'var(--color-gray-700)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={leave.reason}
                        >
                          {leave.reason || <span style={{ color: 'var(--color-gray-400)' }}>No reason provided</span>}
                        </p>
                        {leave.reviewRemarks && (
                          <span
                            style={{
                              display: 'block',
                              fontSize: '0.725rem',
                              color: '#4338ca',
                              marginTop: '2px',
                            }}
                          >
                            HR: {leave.reviewRemarks}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`badge badge-${leave.status.toLowerCase()}`}>
                          <span className="badge-dot"></span>
                          {leave.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        {leave.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => handleQuickApprove(leave)}
                              className="btn btn-sm btn-success"
                              title="Approve immediately"
                            >
                              ✓ Approve
                            </button>
                            <button
                              onClick={() => openReviewModal(leave, 'rejected')}
                              className="btn btn-sm btn-danger"
                              title="Reject with remarks (refunds leave balance)"
                            >
                              ✕ Reject
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() =>
                              openReviewModal(
                                leave,
                                leave.status === 'approved' ? 'rejected' : 'approved'
                              )
                            }
                            className="btn btn-sm btn-secondary"
                          >
                            Modify Status
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* TAB 2: EMPLOYEE DIRECTORY */}
      {activeTab === 'employees' && (
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Leave Balance</th>
                <th>Approved Leaves</th>
                <th>Pending Leaves</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id}>
                  <td>
                    <strong>{emp.name}</strong>
                  </td>
                  <td>{emp.email}</td>
                  <td>
                    <span className="badge badge-type">{emp.department}</span>
                  </td>
                  <td>
                    <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                      {emp.role === 'hr' ? 'HR Manager' : 'Employee'}
                    </span>
                  </td>
                  <td>
                    <strong style={{ fontSize: '1rem', color: emp.leaveBalance < 5 ? '#ef4444' : '#047857' }}>
                      {emp.leaveBalance} Days
                    </strong>
                  </td>
                  <td>{emp.approvedLeaves || 0}</td>
                  <td>{emp.pendingLeaves || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: LEAVE POLICIES */}
      {activeTab === 'policies' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {leaveTypes.map((type) => (
            <div key={type._id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-gray-900)' }}>
                  {type.name} Leave
                </h3>
                <span
                  style={{
                    backgroundColor: `${type.color}20`,
                    color: type.color,
                    padding: '3px 10px',
                    borderRadius: '20px',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                  }}
                >
                  {type.maxDaysPerYear} Days / Year
                </span>
              </div>
              <p style={{ color: 'var(--color-gray-600)', fontSize: '0.875rem', lineHeight: 1.5 }}>
                {type.description || 'Standard corporate leave category.'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* HR REVIEW MODAL */}
      {selectedLeave && modalAction && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {modalAction === 'approved' ? 'Approve Leave Request' : 'Reject Leave Request'}
              </h2>
              <button className="modal-close" onClick={closeModal}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div
                style={{
                  background: 'var(--color-gray-50)',
                  border: '1px solid var(--color-gray-200)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  marginBottom: '1.25rem',
                  fontSize: '0.875rem',
                }}
              >
                <p>
                  <strong>Employee: </strong> {selectedLeave.employeeId?.name} ({selectedLeave.employeeId?.department})
                </p>
                <p style={{ marginTop: '0.35rem' }}>
                  <strong>Type & Duration: </strong> {selectedLeave.leaveTypeId?.name} — {selectedLeave.days} Days ({formatDate(selectedLeave.fromDate)} to {formatDate(selectedLeave.toDate)})
                </p>
                {selectedLeave.reason && (
                  <p style={{ marginTop: '0.35rem' }}>
                    <strong>Reason: </strong> {selectedLeave.reason}
                  </p>
                )}
                {modalAction === 'rejected' && (
                  <p style={{ color: 'var(--color-success)', marginTop: '0.5rem', fontWeight: 600 }}>
                    ℹ️ Note: Rejecting will automatically refund {selectedLeave.days} days back to {selectedLeave.employeeId?.name}'s leave balance.
                  </p>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reviewRemarks">
                  Review Remarks / Reason (Optional)
                </label>
                <textarea
                  id="reviewRemarks"
                  className="form-control"
                  rows={3}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder={
                    modalAction === 'approved'
                      ? 'e.g. Approved. Enjoy your time off!'
                      : 'e.g. Critical release week - please reschedule.'
                  }
                  maxLength={500}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={actionLoading}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${modalAction === 'approved' ? 'btn-success' : 'btn-danger'}`}
                onClick={handleConfirmStatus}
                disabled={actionLoading}
              >
                {actionLoading
                  ? 'Saving...'
                  : modalAction === 'approved'
                  ? 'Confirm Approval'
                  : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRPanel;
