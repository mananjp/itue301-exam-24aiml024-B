import { NavLink, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

const Navbar = () => {
  const { employee, role, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.split(' ');
    return parts.length > 1
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        {/* Brand */}
        <NavLink to={employee ? '/my-leaves' : '/'} className="navbar-brand">
          <div className="brand-icon">✈️</div>
          <div>
            Nexus<span>Leave</span>
            <span className="brand-badge">PRO</span>
          </div>
        </NavLink>

        {/* Links */}
        <nav>
          <ul className="nav-links">
            {!employee ? (
              <li>
                <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  Login
                </NavLink>
              </li>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/my-leaves"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    📋 My Leaves
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/apply"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    ➕ Apply Leave
                  </NavLink>
                </li>
                {role === 'hr' && (
                  <li>
                    <NavLink
                      to="/hr"
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    >
                      🛡️ HR Dashboard
                      <span className="nav-link-badge">Admin</span>
                    </NavLink>
                  </li>
                )}
              </>
            )}
          </ul>
        </nav>

        {/* User Info & Actions */}
        {employee && (
          <div className="nav-user-section">
            {/* Live Leave Balance Pill */}
            <div className="leave-balance-badge" title="Your current available leave balance">
              <span>Remaining:</span>
              <span className="num">{employee.leaveBalance ?? 0}</span>
              <span>Days</span>
            </div>

            {/* User Profile */}
            <div className="user-profile-menu">
              <div className="user-avatar" title={`${employee.name} (${employee.department})`}>
                {getInitials(employee.name)}
              </div>
              <div className="user-details">
                <span className="user-name">{employee.name}</span>
                <span className="user-role-tag">
                  {role === 'hr' ? 'HR Manager' : employee.department || 'Employee'}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="btn-logout"
                title="Sign out of your account"
              >
                <span>Logout</span>
                <span>🚪</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
