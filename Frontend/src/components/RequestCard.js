import React from 'react';
import { useNavigate } from 'react-router-dom';

const STATUS_LABELS = {
  pending: '⏳ Pending',
  assigned: '✅ Assigned',
  'in-progress': '🔄 In Progress',
  completed: '🎉 Completed',
  cancelled: '❌ Cancelled',
};

const CATEGORY_ICONS = {
  Medical: '🏥',
  Grocery: '🛒',
  Emergency: '🚨',
  Transportation: '🚗',
  Companionship: '🤝',
  'Home Repair': '🔧',
  'Technology Help': '💻',
  Other: '📌',
};

const RequestCard = ({ request, onClick, showActions, onAccept, onReject }) => {
  const navigate = useNavigate();
  const handleClick = () => onClick ? onClick(request) : navigate(`/requests/${request._id}`);

  return (
    <div
      className={`request-card priority-${request.priority}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyPress={(e) => e.key === 'Enter' && handleClick()}
    >
      <div className="request-card-header">
        <div>
          <div className="request-card-title">
            {CATEGORY_ICONS[request.category] || '📌'} {request.title}
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)', marginTop: '0.25rem', lineClamp: 2 }}>
            {request.description.length > 100 ? request.description.slice(0, 100) + '...' : request.description}
          </p>
        </div>
        <div className="request-card-badges">
          <span className={`badge badge-${request.priority.toLowerCase()}`}>
            {request.priority === 'High' ? '🔴' : request.priority === 'Medium' ? '🟡' : '🟢'} {request.priority}
          </span>
          <span className={`badge badge-${request.status.replace(' ', '-')}`}>
            {STATUS_LABELS[request.status]}
          </span>
        </div>
      </div>

      <div className="request-card-meta">
        <span>📂 {request.category}</span>
        <span>📍 {request.location}</span>
        {request.user_id?.name && <span>👤 {request.user_id.name}</span>}
        {request.assigned_volunteer?.name && <span>🙋 {request.assigned_volunteer.name}</span>}
        <span>🕐 {new Date(request.createdAt).toLocaleDateString()}</span>
      </div>

      {/* AI tag */}
      {request.ai_category_confidence > 0 && (
        <div style={{ marginTop: '0.75rem' }}>
          <span className="ai-tag">✨ AI: {request.ai_category_confidence}% confidence</span>
        </div>
      )}

      {/* Volunteer action buttons */}
      {showActions && request.status === 'pending' && (
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }} onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-primary btn-sm" onClick={() => onAccept(request._id)}>✅ Accept</button>
          <button className="btn btn-ghost btn-sm" onClick={() => onReject(request._id)}>❌ Pass</button>
        </div>
      )}
    </div>
  );
};

export default RequestCard;
