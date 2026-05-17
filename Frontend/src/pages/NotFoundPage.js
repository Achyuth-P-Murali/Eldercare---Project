import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <div className="app-layout">
      <main className="app-main" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        
        {/* Icon */}
        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🌿</div>

        {/* Title */}
        <h1 style={{ fontSize: 'var(--font-3xl)', marginBottom: '0.5rem' }}>
          404 - Page Not Found
        </h1>

        {/* Subtitle */}
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Oops! The page you’re looking for doesn’t exist or has been moved.
        </p>

        {/* Button */}
        <Link to="/dashboard" className="btn btn-primary">
          ← Go to Dashboard
        </Link>

      </main>
    </div>
  );
};

export default NotFoundPage;