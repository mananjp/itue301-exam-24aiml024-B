import React from 'react';

const LeaveRequestCard = ({
  id,
  fromDate,
  toDate,
  days,
  leaveType,
  leaveTypeColor,
  reason,
  status,
  createdAt,
  reviewRemarks,
  reviewedBy,
  employeeInfo,
  onCancel,
  showCancel = true,
}) => {
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="leave-card">
      <div className="leave-card-header">
        <div className="leave-card-title-group">
          <span
            className="badge badge-type"
            style={{
              borderColor: leaveTypeColor ? `${leaveTypeColor}40` : undefined,
              backgroundColor: leaveTypeColor ? `${leaveTypeColor}15` : undefined,
              color: leaveTypeColor || '#4F46E5',
            }}
          >
            📌 {leaveType || 'General Leave'}
          </span>

          {employeeInfo && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <strong style={{ fontSize: '0.95rem', color: 'var(--color-gray-900)' }}>
                {employeeInfo.name}
              </strong>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)' }}>
                ({employeeInfo.department})
              </span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className={`badge badge-${status.toLowerCase()}`}>
            <span className="badge-dot"></span>
            {status}
          </span>
        </div>
      </div>

      <div className="leave-card-body">
        <div className="leave-info-item">
          <span className="leave-info-label">From Date</span>
          <span className="leave-info-value">{formatDate(fromDate)}</span>
        </div>
        <div className="leave-info-item">
          <span className="leave-info-label">To Date</span>
          <span className="leave-info-value">{formatDate(toDate)}</span>
        </div>
        <div className="leave-info-item">
          <span className="leave-info-label">Total Duration</span>
          <span className="leave-info-value" style={{ color: 'var(--color-primary)' }}>
            {days} {days === 1 ? 'Day' : 'Days'}
          </span>
        </div>
      </div>

      {reason && (
        <div className="leave-reason-box">
          <strong style={{ color: 'var(--color-gray-800)', display: 'block', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
            Reason:
          </strong>
          {reason}
        </div>
      )}

      {reviewRemarks && (
        <div className="leave-review-box">
          <strong>HR Note {reviewedBy ? `(${reviewedBy.name || 'HR'})` : ''}: </strong>
          {reviewRemarks}
        </div>
      )}

      <div className="leave-card-footer">
        <span className="leave-date-meta">
          Requested on {formatDate(createdAt)}
        </span>

        {status === 'pending' && showCancel && onCancel && (
          <button
            onClick={() => onCancel(id)}
            className="btn btn-secondary btn-sm"
            style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger-border)' }}
          >
            Cancel Request
          </button>
        )}
      </div>
    </div>
  );
};

export default LeaveRequestCard;
