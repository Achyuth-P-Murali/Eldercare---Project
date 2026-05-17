import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUS_STEPS = ['pending', 'assigned', 'in-progress', 'completed'];
const STATUS_ICONS = { pending: '⏳', assigned: '✅', 'in-progress': '🔄', completed: '🎉', cancelled: '❌' };

const RequestDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');

  const fetchRequest = async () => {
    try {
      const { data } = await api.get(`/requests/${id}`);
      setRequest(data.request);
      setEditForm({ title: data.request.title, description: data.request.description, location: data.request.location });
    } catch {
      toast.error('Request not found.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequest(); }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this request?')) return;
    try {
      await api.delete(`/requests/${id}`);
      toast.success('Request cancelled.');
      navigate('/requests');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel this request.');
    }
  };

  const handleEditSave = async () => {
    try {
      await api.put(`/requests/${id}`, editForm);
      toast.success('Request updated.');
      setEditing(false);
      fetchRequest();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    }
  };

  const handleRating = async () => {
    try {
      await api.put(`/requests/${id}`, { rating, feedback });
      toast.success('Thank you for your feedback! ⭐');
      fetchRequest();
    } catch {
      toast.error('Could not save rating.');
    }
  };

  const handleStatusUpdate = async (status) => {
    try {
      await api.put(`/requests/${id}`, { status });
      toast.success(`Status updated to ${status}`);
      fetchRequest();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update status.');
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!request) return null;

  const stepIndex = STATUS_STEPS.indexOf(request.status);
  const isCancelled = request.status === 'cancelled';
  const isOwner = user.role === 'elderly' && request.user_id?._id === user._id;
  const isAssignedVolunteer = user.role === 'volunteer' && request.assigned_volunteer?._id === user._id;

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main" style={{ maxWidth: 760 }}>
        {/* Back */}
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '1rem' }}>← Back</button>

        {/* Header */}
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              {editing ? (
                <input className="form-input" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} style={{ fontSize: 'var(--font-xl)', fontWeight: 700 }} />
              ) : (
                <h1 style={{ fontFamily: 'Lora, serif', fontSize: 'var(--font-xl)', color: 'var(--text-primary)' }}>
                  {request.title}
                </h1>
              )}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                <span className={`badge badge-${request.priority.toLowerCase()}`}>
                  {request.priority === 'High' ? '🔴' : request.priority === 'Medium' ? '🟡' : '🟢'} {request.priority} Priority
                </span>
                <span className={`badge badge-${request.status}`}>
                  {STATUS_ICONS[request.status]} {request.status}
                </span>
                <span className="badge" style={{ background: '#EDE9FE', color: '#5B21B6', border: '1px solid #c4b5fd' }}>
                  📂 {request.category}
                </span>
                {request.ai_category_confidence > 0 && (
                  <span className="ai-tag">✨ AI: {request.ai_category_confidence}% confidence</span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {isOwner && request.status === 'pending' && !editing && (
                <>
                  <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>✏️ Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={handleCancel}>Cancel Request</button>
                </>
              )}
              {editing && (
                <>
                  <button className="btn btn-primary btn-sm" onClick={handleEditSave}>💾 Save</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Discard</button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {!isCancelled && (
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: 'var(--font-sm)', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Request Progress
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0', position: 'relative' }}>
              {STATUS_STEPS.map((step, i) => (
                <React.Fragment key={step}>
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%', margin: '0 auto 0.5rem',
                      background: i <= stepIndex ? 'var(--primary)' : 'var(--border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: i <= stepIndex ? 'white' : 'var(--text-muted)',
                      fontSize: '1rem', transition: 'all 0.3s',
                    }}>
                      {i < stepIndex ? '✓' : STATUS_ICONS[step]}
                    </div>
                    <div style={{ fontSize: '11px', color: i <= stepIndex ? 'var(--primary)' : 'var(--text-muted)', fontWeight: i === stepIndex ? 700 : 400, textTransform: 'capitalize' }}>
                      {step}
                    </div>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div style={{ flex: 1, height: 3, background: i < stepIndex ? 'var(--primary)' : 'var(--border)', transition: 'background 0.3s', marginBottom: '1.5rem' }} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Details */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
          <div className="card">
            <h3 style={{ fontSize: 'var(--font-sm)', fontWeight: 700, marginBottom: '0.75rem' }}>📝 Description</h3>
            {editing ? (
              <textarea className="form-textarea" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={4} />
            ) : (
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{request.description}</p>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: 'var(--font-sm)', fontWeight: 700, marginBottom: '0.75rem' }}>ℹ️ Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: 'var(--font-xs)' }}>
              <div><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>📍 Location:</span><br />
                {editing
                  ? <input className="form-input" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} style={{ marginTop: '0.25rem' }} />
                  : <span style={{ color: 'var(--text-secondary)' }}>{request.location}</span>}
              </div>
              <div><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>👤 Requested by:</span><br />
                <span style={{ color: 'var(--text-secondary)' }}>{request.user_id?.name}</span>
              </div>
              {request.assigned_volunteer && (
                <div><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>🙋 Assigned volunteer:</span><br />
                  <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{request.assigned_volunteer.name}</span>
                  {request.assigned_volunteer.phone && <span style={{ color: 'var(--text-muted)' }}> · {request.assigned_volunteer.phone}</span>}
                </div>
              )}
              <div><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>📅 Created:</span><br />
                <span style={{ color: 'var(--text-secondary)' }}>{new Date(request.createdAt).toLocaleString()}</span>
              </div>
              {request.acceptedAt && (
                <div><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>✅ Accepted:</span><br />
                  <span style={{ color: 'var(--text-secondary)' }}>{new Date(request.acceptedAt).toLocaleString()}</span>
                </div>
              )}
              {request.completedAt && (
                <div><span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>🎉 Completed:</span><br />
                  <span style={{ color: 'var(--low)' }}>{new Date(request.completedAt).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Volunteer status update actions */}
        {isAssignedVolunteer && ['assigned', 'in-progress'].includes(request.status) && (
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: 'var(--font-sm)', fontWeight: 700 }}>Update Status</h3>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {request.status === 'assigned' && (
                <button className="btn btn-secondary" onClick={() => handleStatusUpdate('in-progress')}>
                  🔄 Start (Mark In Progress)
                </button>
              )}
              {request.status === 'in-progress' && (
                <button className="btn btn-primary" onClick={() => handleStatusUpdate('completed')}>
                  🎉 Mark as Completed
                </button>
              )}
            </div>
          </div>
        )}

        {/* Rating section */}
        {isOwner && request.status === 'completed' && !request.rating && (
          <div className="card" style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, #fefce8, #fef9c3)', border: '1.5px solid #fde68a' }}>
            <h3 style={{ marginBottom: '0.75rem', fontFamily: 'Lora, serif' }}>⭐ How was the service?</h3>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} style={{ fontSize: '1.75rem', background: 'none', border: 'none', cursor: 'pointer', filter: s <= rating ? 'none' : 'grayscale(1)', transition: 'filter 0.2s' }} onClick={() => setRating(s)}>
                  ⭐
                </button>
              ))}
            </div>
            <textarea className="form-textarea" placeholder="Share your feedback (optional)..." value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} style={{ marginBottom: '0.75rem' }} />
            <button className="btn btn-secondary" onClick={handleRating} disabled={rating === 0}>Submit Rating</button>
          </div>
        )}

        {/* Existing rating */}
        {request.rating && (
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.5rem', fontSize: 'var(--font-sm)', fontWeight: 700 }}>Your Rating</h3>
            <div className="stars">{'⭐'.repeat(request.rating)}</div>
            {request.feedback && <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontStyle: 'italic' }}>"{request.feedback}"</p>}
          </div>
        )}
      </main>
    </div>
  );
};

export default RequestDetailPage;
