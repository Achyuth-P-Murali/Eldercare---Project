import React from 'react';

const LoadingSpinner = ({ message = 'Loading...' }) => (
  <div className="spinner-container">
    <div style={{ textAlign: 'center' }}>
      <div className="spinner" />
      <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: 'var(--font-sm)' }}>{message}</p>
    </div>
  </div>
);

export default LoadingSpinner;
