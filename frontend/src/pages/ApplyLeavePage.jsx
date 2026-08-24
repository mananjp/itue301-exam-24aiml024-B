import { useState, useEffect, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import api from '../api/axios.js';

const ApplyLeavePage = () => {
  const { employee, refreshProfile, showToast } = useContext(AuthContext);
  const navigate = useNavigate();

  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [formData, setFormData] = useState({
    leaveTypeId: '',
    fromDate: '',
    toDate: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch available leave types
  useEffect(() => {
    const fetchLeaveTypes = async () => {
      try {
        const res = await api.get('/leave-types');
        if (res.data.success) {
          setLeaveTypes(res.data.data);
          if (res.data.data.length > 0 && !formData.leaveTypeId) {
            setFormData((prev) => ({ ...prev, leaveTypeId: res.data.data[0]._id }));
          }
        }
      } catch (err) {
        setErrorMsg('Failed to load leave types from server.');
      } finally {
        setLoadingTypes(false);
      }
    };

    fetchLeaveTypes();
  }, []);

  // Compute number of days between fromDate and toDate
  const computedDays = useMemo(() => {
    if (!formData.fromDate || !formData.toDate) return 0;
    const from = new Date(formData.fromDate);
    const to = new Date(formData.toDate);
    if (isNaN(from.getTime()) || isNaN(to.getTime()) || from > to) {
      return 0;
    }
    const diffTime = to.getTime() - from.getTime();
    return Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }, [formData.fromDate, formData.toDate]);

  const selectedLeaveType = leaveTypes.find((lt) => lt._id === formData.leaveTypeId);
  const availableBalance = employee?.leaveBalance ?? 0;
  const remainingBalanceAfter = availableBalance - computedDays;
  const isBalanceInsufficient = computedDays > 0 && computedDays > availableBalance;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMsg('');
  };

  const handleSelectLeaveType = (id) => {
    setFormData((prev) => ({ ...prev, leaveTypeId: id }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.leaveTypeId) {
      setErrorMsg('Please select a leave category.');
      return;
    }
    if (!formData.fromDate || !formData.toDate) {
      setErrorMsg('Please specify both From and To dates.');
      return;
    }
    if (computedDays <= 0) {
      setErrorMsg('To Date must be equal to or after From Date.');
      return;
    }
    if (computedDays > availableBalance) {
      setErrorMsg(`Insufficient leave balance! You have ${availableBalance} days available, but requested ${computedDays} days.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/leaves', {
        leaveTypeId: formData.leaveTypeId,
        fromDate: formData.fromDate,
        toDate: formData.toDate,
        days: computedDays,
        reason: formData.reason,
      });

      if (res.data.success) {
        showToast('Leave application submitted successfully!', 'success');
        setSuccessMsg('Your leave request has been submitted for HR review.');
        await refreshProfile();
        // Reset form
        setFormData({
          leaveTypeId: leaveTypes[0]?._id || '',
          fromDate: '',
          toDate: '',
          reason: '',
        });
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit leave request.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Apply for Leave</h1>
          <p className="page-subtitle">Submit a new leave request for manager / HR approval</p>
        </div>
      </div>

      <div className="card">
        {/* Success Alert */}
        {successMsg && (
          <div
            style={{
              background: 'var(--color-success-bg)',
              border: '1px solid var(--color-success-border)',
              color: '#065f46',
              padding: '1rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <strong>✅ Success: </strong> {successMsg}
            </div>
            <button
              onClick={() => navigate('/my-leaves')}
              className="btn btn-sm btn-primary"
              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
            >
              View My Leaves →
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div
            style={{
              background: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              color: 'var(--color-danger)',
              padding: '0.85rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.5rem',
              fontWeight: 600,
              fontSize: '0.875rem',
            }}
          >
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Leave Type Cards Grid */}
          <div className="form-group">
            <label className="form-label">Select Leave Type</label>
            {loadingTypes ? (
              <p>Loading leave types...</p>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '0.75rem',
                  marginBottom: '0.5rem',
                }}
              >
                {leaveTypes.map((lt) => {
                  const isSelected = formData.leaveTypeId === lt._id;
                  return (
                    <div
                      key={lt._id}
                      onClick={() => handleSelectLeaveType(lt._id)}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: isSelected
                          ? '2px solid var(--color-primary)'
                          : '1px solid var(--color-gray-200)',
                        backgroundColor: isSelected ? 'var(--color-primary-light)' : 'white',
                        cursor: 'pointer',
                        transition: 'var(--transition)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <strong style={{ color: 'var(--color-gray-900)', fontSize: '0.95rem' }}>
                            {lt.name}
                          </strong>
                          {isSelected && <span style={{ color: 'var(--color-primary)' }}>✓</span>}
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)', marginTop: '0.25rem' }}>
                          {lt.description || 'Standard Leave'}
                        </p>
                      </div>
                      <div
                        style={{
                          marginTop: '0.75rem',
                          fontSize: '0.725rem',
                          fontWeight: 700,
                          color: lt.color || 'var(--color-primary)',
                        }}
                      >
                        Max {lt.maxDaysPerYear} Days / Yr
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Date Picker Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem',
              marginBottom: '1.25rem',
            }}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="fromDate">
                From Date *
              </label>
              <input
                id="fromDate"
                type="date"
                name="fromDate"
                value={formData.fromDate}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="toDate">
                To Date *
              </label>
              <input
                id="toDate"
                type="date"
                name="toDate"
                value={formData.toDate}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>
          </div>

          {/* Duration & Balance Calculation Banner */}
          <div
            style={{
              background: isBalanceInsufficient ? 'var(--color-danger-bg)' : 'var(--color-gray-50)',
              border: `1px solid ${isBalanceInsufficient ? 'var(--color-danger-border)' : 'var(--color-gray-200)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', display: 'block', fontWeight: 600 }}>
                CALCULATED LEAVE DAYS
              </span>
              <span
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  color: isBalanceInsufficient ? 'var(--color-danger)' : 'var(--color-primary)',
                }}
              >
                {computedDays} {computedDays === 1 ? 'Day' : 'Days'}
              </span>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--color-gray-500)', display: 'block', fontWeight: 600 }}>
                AVAILABLE BALANCE
              </span>
              <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-gray-800)' }}>
                {availableBalance} Days
                {computedDays > 0 && !isBalanceInsufficient && (
                  <span style={{ fontSize: '0.85rem', color: 'var(--color-success)', marginLeft: '6px' }}>
                    ({remainingBalanceAfter} left after approval)
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Reason */}
          <div className="form-group">
            <label className="form-label" htmlFor="reason">
              Reason for Leave (Optional)
            </label>
            <textarea
              id="reason"
              name="reason"
              rows={3}
              value={formData.reason}
              onChange={handleChange}
              placeholder="e.g. Attending family wedding, visiting doctor, or personal travel"
              maxLength={500}
              className="form-control"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem' }}>
              <span className="form-hint">Provide relevant details for your manager to review</span>
              <span className="form-hint">{formData.reason.length} / 500</span>
            </div>
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => navigate('/my-leaves')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || computedDays <= 0 || isBalanceInsufficient}
            >
              {submitting ? 'Submitting Request...' : 'Submit Leave Application →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplyLeavePage;
