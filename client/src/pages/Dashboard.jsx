import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../utils/formatters';
import Loader from '../components/Loader';

// Redirects each logged-in role to its dedicated workspace home
const Dashboard = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <Loader />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

export default Dashboard;
