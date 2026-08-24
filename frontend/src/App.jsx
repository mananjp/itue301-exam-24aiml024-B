import { lazy, Suspense, useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ApplyLeavePage from './pages/ApplyLeavePage.jsx';
import MyLeavesPage from './pages/MyLeavesPage.jsx';
import { AuthContext } from './context/AuthContext.jsx';

const HRPanel = lazy(() => import('./pages/HRPanel.jsx'));

// Protected Route Guard for logged in users
const ProtectedRoute = ({ children }) => {
  const { token } = useContext(AuthContext);
  return token ? children : <Navigate to="/" replace />;
};

// HR Role Route Guard
const HRRoute = ({ children }) => {
  const { token, role } = useContext(AuthContext);
  if (!token) return <Navigate to="/" replace />;
  if (role !== 'hr') return <Navigate to="/my-leaves" replace />;
  return children;
};

// Loading fallback spinner
const LoadingFallback = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
      <p style={{ color: 'var(--color-gray-500)', fontWeight: 600 }}>Loading...</p>
    </div>
  </div>
);

function App() {
  return (
    <div className="app-layout">
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public Login Route */}
          <Route path="/" element={<LoginPage />} />

          {/* Employee Protected Routes */}
          <Route
            path="/apply"
            element={
              <ProtectedRoute>
                <ApplyLeavePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-leaves"
            element={
              <ProtectedRoute>
                <MyLeavesPage />
              </ProtectedRoute>
            }
          />

          {/* HR Management Protected Route */}
          <Route
            path="/hr"
            element={
              <HRRoute>
                <Suspense fallback={<LoadingFallback />}>
                  <HRPanel />
                </Suspense>
              </HRRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
