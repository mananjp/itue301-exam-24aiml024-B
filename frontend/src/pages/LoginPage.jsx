import { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import api from '../api/axios.js';

const DEMO_USERS = [
  {
    name: 'Alice Sharma',
    email: 'alice@company.com',
    role: 'Employee',
    department: 'Engineering',
    badge: 'Senior Dev',
  },
  {
    name: 'Bob Mehta',
    email: 'bob.hr@company.com',
    role: 'HR Admin',
    department: 'Human Resources',
    badge: 'HR Approver',
  },
  {
    name: 'Charlie Roy',
    email: 'charlie@company.com',
    role: 'Employee',
    department: 'Product Design',
    badge: 'Designer',
  },
  {
    name: 'Diana Prince',
    email: 'diana@company.com',
    role: 'Employee',
    department: 'Product Management',
    badge: 'Lead PM',
  },
];

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { employee, login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (employee) {
      if (employee.role === 'hr') {
        navigate('/hr');
      } else {
        navigate('/my-leaves');
      }
    }
  }, [employee, navigate]);

  const performLogin = async (targetEmail) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email: targetEmail });
      login(res.data.employee, res.data.token);
      if (res.data.employee.role === 'hr') {
        navigate('/hr');
      } else {
        navigate('/my-leaves');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your email.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    performLogin(email.trim());
  };

  return (
    <div style={{ maxWidth: '460px', margin: '3rem auto 0', padding: '0 1rem' }}>
      <div className="card" style={{ padding: '2.5rem 2rem' }}>
        {/* Brand header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%)',
              color: 'white',
              fontSize: '1.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 'var(--radius-lg)',
              margin: '0 auto 1rem',
              boxShadow: '0 10px 20px rgba(79, 70, 229, 0.3)',
            }}
          >
            ✈️
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-gray-900)' }}>
            Welcome to NexusLeave
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-gray-500)', marginTop: '0.35rem' }}>
            Sign in to apply for leaves and manage workplace absences
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            style={{
              background: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              color: 'var(--color-danger)',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '1.25rem',
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-input">
              Corporate Email Address
            </label>
            <input
              id="email-input"
              type="email"
              placeholder="e.g. alice@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="form-control"
              autoFocus
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.5rem' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : 'Sign In with Email →'}
          </button>
        </form>

        {/* Quick Demo Switcher */}
        <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-gray-200)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-gray-600)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              ⚡ 1-Click Quick Demo Login
            </span>
          </div>

          <div className="demo-accounts-grid">
            {DEMO_USERS.map((user) => (
              <button
                key={user.email}
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail(user.email);
                  performLogin(user.email);
                }}
                disabled={loading}
              >
                <span className="demo-chip-name">{user.name}</span>
                <span className="demo-chip-role">{user.role}</span>
                <span className="demo-chip-dept">{user.department}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
