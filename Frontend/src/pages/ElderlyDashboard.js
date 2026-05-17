import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { connectSocket } from '../utils/socket';
import Navbar from '../components/Navbar';
import RequestCard from '../components/RequestCard';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const ElderlyDashboard = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({ pending: 0, assigned: 0, completed: 0 });
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const { data } = await api.get('/requests');
      setRequests(data.requests);
      const s = { pending: 0, assigned: 0, completed: 0, inProgress: 0, cancelled: 0 };
      data.requests.forEach((r) => {
        if (r.status === 'pending') s.pending++;
        else if (r.status === 'assigned') s.assigned++;
        else if (r.status === 'in-progress') s.inProgress++;
        else if (r.status === 'completed') s.completed++;
        else if (r.status === 'cancelled') s.cancelled++;
      });
      setStats(s);
    } catch (err) {
      toast.error('Could not load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    const socket = connectSocket(user._id);
    socket.on('request_updated', () => fetchRequests());
    socket.on('request_accepted', ({ volunteerName }) => {
      toast.success(`🙋 ${volunteerName} accepted your request!`);
      fetchRequests();
    });
    return () => {
      socket.off('request_updated');
      socket.off('request_accepted');
    };
  }, [user._id]);

  const recentRequests = requests.slice(0, 5);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main">
        {/* Welcome */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'Lora, serif', fontSize: 'var(--font-2xl)', color: 'var(--primary)' }}>
            Good day, {user.name.split(' ')[0]}! 🌞
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>Here's an overview of your care requests.</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          {[
            { icon: '⏳', label: 'Pending', value: stats.pending, color: '#4F46E5' },
            { icon: '✅', label: 'Assigned', value: stats.assigned, color: '#C2410C' },
            { icon: '🔄', label: 'In Progress', value: stats.inProgress || 0, color: '#0F766E' },
            { icon: '🎉', label: 'Completed', value: stats.completed, color: 'var(--low)' },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-number" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Quick action */}
        <div className="card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)', border: 'none', color: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ color: 'white', fontFamily: 'Lora, serif', fontSize: 'var(--font-xl)', marginBottom: '0.25rem' }}>
                Need help with something?
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 'var(--font-sm)' }}>
                Our AI will match you with the best available volunteer.
              </p>
            </div>
            <Link to="/requests/new" className="btn btn-secondary btn-lg">
              ✨ Create New Request
            </Link>
          </div>
        </div>

        {/* Recent Requests */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontFamily: 'Lora, serif', fontSize: 'var(--font-xl)' }}>Recent Requests</h2>
            <Link to="/requests" className="btn btn-outline btn-sm">View All →</Link>
          </div>

          {recentRequests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <div className="empty-state-title">No requests yet</div>
              <p>Create your first care request and we'll find you a volunteer!</p>
              <Link to="/requests/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
                Create Request
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {recentRequests.map((req) => (
                <RequestCard key={req._id} request={req} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ElderlyDashboard;
