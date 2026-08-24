import { createContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [employee, setEmployee] = useState(() => {
    try {
      const stored = localStorage.getItem('employee');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [role, setRole] = useState(() => localStorage.getItem('role'));
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const login = (employeeData, authToken) => {
    setEmployee(employeeData);
    setToken(authToken);
    setRole(employeeData.role);
    localStorage.setItem('employee', JSON.stringify(employeeData));
    localStorage.setItem('token', authToken);
    localStorage.setItem('role', employeeData.role);
    showToast(`Welcome back, ${employeeData.name}!`, 'success');
  };

  const logout = () => {
    setEmployee(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('employee');
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    showToast('You have been logged out.', 'info');
  };

  const refreshProfile = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get('/auth/me');
      if (res.data.success && res.data.employee) {
        setEmployee(res.data.employee);
        setRole(res.data.employee.role);
        localStorage.setItem('employee', JSON.stringify(res.data.employee));
        localStorage.setItem('role', res.data.employee.role);
      }
    } catch (err) {
      console.error('Failed to refresh employee profile:', err);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token, refreshProfile]);

  return (
    <AuthContext.Provider
      value={{
        employee,
        token,
        role,
        login,
        logout,
        refreshProfile,
        showToast,
      }}
    >
      {children}
      {/* Toast Notification Container */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`} onClick={() => removeToast(toast.id)}>
            <div className="toast-message">{toast.message}</div>
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
};
