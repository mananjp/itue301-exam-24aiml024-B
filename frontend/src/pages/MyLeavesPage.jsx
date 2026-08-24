import { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import LeaveRequestCard from '../components/LeaveRequestCard.jsx';
import api from '../api/axios.js';

const MyLeavesPage = () => {
  const { employee, token, refreshProfile, showToast } = useContext(AuthContext);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const fetchLeaves = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(false);
    try {
      const res = await api.get('/leaves/my');
      if (res.data.success) {
        setLeaves(res.data.data);
      }
    } catch (err) {
      setError(true);
      showToast('Failed to load your leave history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  // Handle Cancellation
  const handleCancelLeave = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this pending leave request? Days will be refunded to your balance.')) {
      return;
    }

    try {
      setCancellingId(id);
      const res = await api.patch(`/leaves/${id}/cancel`);
      if (res.data.success) {
        showToast('Leave request cancelled and days refunded.', 'success');
        await refreshProfile();
        fetchLeaves();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to cancel leave request.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  // Compute Metrics
  const stats = useMemo(() => {
    const total = leaves.length;
    const pending = leaves.filter((l) => l.status === 'pending').length;
    const approved = leaves.filter((l) => l.status === 'approved').length;
    const rejected = leaves.filter((l) => l.status === 'rejected').length;
    const approvedDays = leaves
      .filter((l) => l.status === 'approved')
      .reduce((sum, l) => sum + (l.days || 0), 0);

    return { total, pending, approved, rejected, approvedDays };
  }, [leaves]);

  // Filter and Search logic (Client-side fast filtering)
  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      const matchesFilter = filter === 'All' || l.status === filter.toLowerCase();
      if (!matchesFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const typeName = l.leaveTypeId?.name?.toLowerCase() || '';
      const reason = l.reason?.toLowerCase() || '';
      const from = new Date(l.fromDate).toLocaleDateString().toLowerCase();
      const to = new Date(l.toDate).toLocaleDateString().toLowerCase();

      return typeName.includes(q) || reason.includes(q) || from.includes(q) || to.includes(q);
    });
  }, [leaves, filter, searchQuery]);

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">My Leaves</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{employee?.name}</strong>! Track and manage your time-off history.
          </p>
        </div>
        <Link to="/apply" className="btn btn-primary">
          <span>➕ Apply for Leave</span>
        </Link>
      </div>

      {/* KPI Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon success">🌴</div>
          <div className="stat-info">
            <span className="stat-label">Available Balance</span>
            <span className="stat-value">{employee?.leaveBalance ?? 0}</span>
            <span className="stat-subtext">Days remaining this year</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">⏳</div>
          <div className="stat-info">
            <span className="stat-label">Pending Approval</span>
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-subtext">Awaiting manager review</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon primary">✅</div>
          <div className="stat-info">
            <span className="stat-label">Approved Leaves</span>
            <span className="stat-value">{stats.approved}</span>
            <span className="stat-subtext">{stats.approvedDays} total days taken</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon danger">❌</div>
          <div className="stat-info">
            <span className="stat-label">Rejected Requests</span>
            <span className="stat-value">{stats.rejected}</span>
            <span className="stat-subtext">Balance refunded</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar">
        <div className="filter-tabs">
          {['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`filter-tab ${filter === tab ? 'active' : ''}`}
              onClick={() => setFilter(tab)}
            >
              {tab}
              {tab === 'Pending' && stats.pending > 0 && (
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
                  {stats.pending}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="form-control search-input"
            placeholder="Search by reason or leave type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '1.1rem', color: 'var(--color-gray-600)' }}>
            Loading your leave applications...
          </p>
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-icon">⚠️</div>
          <h2 className="empty-title">Failed to load leave history</h2>
          <p className="empty-desc">There was an issue connecting to the server. Please try refreshing.</p>
          <button onClick={fetchLeaves} className="btn btn-secondary">
            Retry Loading
          </button>
        </div>
      ) : filteredLeaves.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🏖️</div>
          <h2 className="empty-title">No Leave Requests Found</h2>
          <p className="empty-desc">
            {searchQuery || filter !== 'All'
              ? `No leave requests match the status "${filter}" or search query.`
              : "You haven't submitted any leave requests yet."}
          </p>
          <Link to="/apply" className="btn btn-primary">
            Apply for Leave Now
          </Link>
        </div>
      ) : (
        <div className="leave-cards-list">
          {filteredLeaves.map((leave) => (
            <LeaveRequestCard
              key={leave._id}
              id={leave._id}
              fromDate={leave.fromDate}
              toDate={leave.toDate}
              days={leave.days}
              leaveType={leave.leaveTypeId?.name}
              leaveTypeColor={leave.leaveTypeId?.color}
              reason={leave.reason}
              status={leave.status}
              createdAt={leave.createdAt}
              reviewRemarks={leave.reviewRemarks}
              reviewedBy={leave.reviewedBy}
              onCancel={handleCancelLeave}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyLeavesPage;
