import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LabsGridPage from './pages/LabsGridPage';
import AssignPage from './pages/AssignPage';
import ActiveSessionPage from './pages/ActiveSessionPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';

const getHomeByRole = (user) => (user?.rol === 'ADMIN' ? '/admin' : '/labs');

const PrivateRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const { token, user } = useAuth();
  return token ? <Navigate to={getHomeByRole(user)} replace /> : children;
};

const UserOnlyRoute = ({ children }) => {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (user?.rol === 'ADMIN') return <Navigate to="/admin" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (user?.rol !== 'ADMIN') return <Navigate to="/labs" replace />;
  return children;
};

const RoleFallback = () => {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <Navigate to={getHomeByRole(user)} replace />;
};

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            }
          />

          {/* Consulta de laboratorios (solo lectura para ADMIN, interactiva para USER) */}
          <Route
            path="/labs"
            element={
              <PrivateRoute>
                <LabsGridPage />
              </PrivateRoute>
            }
          />

          {/* Flujos exclusivos de USER (bloqueados para ADMIN) */}
          <Route
            path="/assign/:id"
            element={
              <UserOnlyRoute>
                <AssignPage />
              </UserOnlyRoute>
            }
          />
          <Route
            path="/session"
            element={
              <UserOnlyRoute>
                <ActiveSessionPage />
              </UserOnlyRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <ProfilePage />
              </PrivateRoute>
            }
          />

          {/* Flujo exclusivo de ADMIN */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />

          <Route path="*" element={<RoleFallback />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;