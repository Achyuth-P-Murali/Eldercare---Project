import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname.startsWith(path) ? 'nav-link active' : 'nav-link';

  const getLinks = () => {
    if (!user) return null;
    if (user.role === 'elderly') {
      return (
        <>
          <Link to="/elderly" className={isActive('/elderly')}>🏠 Home</Link>
          <Link to="/requests" className={isActive('/requests')}>📋 My Requests</Link>
          <Link to="/requests/new" className="btn btn-primary btn-sm">+ New Request</Link>
        </>
      );
    }
    if (user.role === 'volunteer') {
      return (
        <>
          <Link to="/volunteer" className={isActive('/volunteer')}>🙋 Dashboard</Link>
        </>
      );
    }
    if (user.role === 'admin') {
      return (
        <>
          <Link to="/admin" className={isActive('/admin')}>🛡️ Admin</Link>
        </>
      );
    }
  };

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        <span>🌿</span> ElderCare
      </Link>
      <div className="navbar-links">
        {getLinks()}
        {user && (
          <>
            <Link to="/profile" className={isActive('/profile')}>👤 {user.name.split(' ')[0]}</Link>
            <button onClick={logout} className="btn btn-ghost btn-sm">Logout</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
