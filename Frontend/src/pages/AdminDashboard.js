import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const TABS = ['overview', 'users', 'requests', 'logs'];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userFilter, setUserFilter] = useState('');
  const [requestFilter, setRequestFilter] = useState({ status: '', priority: '' });

  const fetchStats = async () => {
    const { data } = await api.get('/admin/stats');
    setStats(data.stats);
  };

  const fetchUsers = async () => {
    const params = userFilter ? { role: userFilter } : {};
    const { data } = await api.get('/admin/users', { params });
    setUsers(data.users);
  };

  const fetchRequests = async () => {
    const { data } = await api.get('/admin/requests', { params: requestFilter });
    setRequests(data.requests);
  };

  const fetchLogs = async () => {
    const { data } = await api.get('/admin/logs');
    setLogs(data.logs);
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchStats(), fetchUsers(), fetchRequests(), fetchLogs()]);
    } catch {
      toast.error('Could not load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);
  useEffect(() => { if (!loading) fetchUsers(); }, [userFilter]);
  useEffect(() => { if (!loading) fetchRequests(); }, [requestFilter]);

  const handleVerify = async (userId, verified) => {
    try {
      await api.put('/admin/verify-volunteer', { userId, verified });
      toast.success(verified ? '✅ Volunteer verified!' : '❌ Volunteer unverified.');
      fetchUsers();
    } catch { toast.error('Action failed.'); }
  };

  const handleToggleUser = async (userId) => {
    try {
      await api.put(`/admin/users/${userId}/toggle`);
      toast.success('User status updated.');
      fetchUsers();
    } catch { toast.error('Action failed.'); }
  };

  if (loading) return <LoadingSpinner />;

  const s = stats || {};

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main">
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontFamily: 'Lora, serif', fontSize: 'var(--font-2xl)', color: 'var(--primary)' }}>🛡️ Admin Panel</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage users, requests, and system health</p>
        </div>

        {/* Tabs */}
        <div className="tabs">
          {TABS.map((tab) => (
            <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab === 'overview' ? '📊 Overview' : tab === 'users' ? `👥 Users (${users.length})` : tab === 'requests' ? `📋 Requests (${requests.length})` : '📜 Logs'}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW ── */}
        {activeTab === 'overview' && (
          <div>
            <div className="stats-grid">
              {[
                { icon: '👴', label: 'Elderly Users', value: s.users?.elderly || 0, color: '#7C3AED' },
                { icon: '🙋', label: 'Volunteers', value: s.users?.volunteers || 0, color: '#2563EB' },
                { icon: '✅', label: 'Verified Vols', value: s.users?.verified || 0, color: 'var(--low)' },
                { icon: '📋', label: 'Total Requests', value: s.requests?.total || 0, color: 'var(--primary)' },
                { icon: '⏳', label: 'Pending', value: s.requests?.pending || 0, color: '#4F46E5' },
                { icon: '🎉', label: 'Completed', value: s.requests?.completed || 0, color: 'var(--low)' },
                { icon: '🚨', label: 'High Priority', value: s.requests?.highPriority || 0, color: 'var(--high)' },
              ].map((stat) => (
                <div key={stat.label} className="stat-card">
                  <div className="stat-icon">{stat.icon}</div>
                  <div className="stat-number" style={{ color: stat.color }}>{stat.value}</div>
                  <div className="stat-label">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Category breakdown */}
            {s.categoryBreakdown?.length > 0 && (
              <div className="card">
                <h3 style={{ fontFamily: 'Lora, serif', marginBottom: '1.5rem' }}>📂 Requests by Category</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {s.categoryBreakdown.map((cat) => {
                    const pct = Math.round((cat.count / (s.requests?.total || 1)) * 100);
                    return (
                      <div key={cat._id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem', fontSize: 'var(--font-xs)' }}>
                          <span style={{ fontWeight: 600 }}>{cat._id}</span>
                          <span style={{ color: 'var(--text-muted)' }}>{cat.count} ({pct}%)</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── USERS ── */}
        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select className="form-select" style={{ width: 'auto', padding: '0.4rem 0.75rem' }} value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
                <option value="">All Roles</option>
                <option value="elderly">👴 Elderly</option>
                <option value="volunteer">🙋 Volunteer</option>
                <option value="admin">🛡️ Admin</option>
              </select>
              <span style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>{users.length} users found</span>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Verified</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                      <td>
                        <span className={`badge ${u.role === 'elderly' ? 'badge-low' : u.role === 'volunteer' ? 'badge-pending' : 'badge-high'}`}>
                          {u.role === 'elderly' ? '👴' : u.role === 'volunteer' ? '🙋' : '🛡️'} {u.role}
                        </span>
                      </td>
                      <td>
                        {u.role === 'volunteer' ? (
                          <span>{u.volunteerVerified ? '✅ Yes' : '⏳ No'}</span>
                        ) : '—'}
                      </td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-completed' : 'badge-cancelled'}`}>
                          {u.isActive ? '🟢 Active' : '🔴 Inactive'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)' }}>
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {u.role === 'volunteer' && (
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={() => handleVerify(u._id, true)}
                              title="Verify volunteer"
                            >
                              ✅ Verify
                            </button>
                          )}
                          {u.role !== 'admin' && (
                            <button
                              className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-primary'}`}
                              onClick={() => handleToggleUser(u._id)}
                            >
                              {u.isActive ? '🔴 Deactivate' : '🟢 Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── REQUESTS ── */}
        {activeTab === 'requests' && (
          <div>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <select className="form-select" style={{ width: 'auto', padding: '0.4rem 0.75rem' }} value={requestFilter.status} onChange={(e) => setRequestFilter((f) => ({ ...f, status: e.target.value }))}>
                <option value="">All Statuses</option>
                {['pending', 'assigned', 'in-progress', 'completed', 'cancelled'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select className="form-select" style={{ width: 'auto', padding: '0.4rem 0.75rem' }} value={requestFilter.priority} onChange={(e) => setRequestFilter((f) => ({ ...f, priority: e.target.value }))}>
                <option value="">All Priorities</option>
                {['High', 'Medium', 'Low'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>From</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Volunteer</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req._id}>
                      <td style={{ fontWeight: 600, maxWidth: 200 }}>{req.title}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{req.user_id?.name}</td>
                      <td>
                        <span className="badge" style={{ background: '#EDE9FE', color: '#5B21B6', border: '1px solid #c4b5fd' }}>
                          {req.category}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${req.priority.toLowerCase()}`}>
                          {req.priority === 'High' ? '🔴' : req.priority === 'Medium' ? '🟡' : '🟢'} {req.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${req.status}`}>{req.status}</span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{req.assigned_volunteer?.name || '—'}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)' }}>
                        {new Date(req.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── LOGS ── */}
        {activeTab === 'logs' && (
          <div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>User</th>
                    <th>Level</th>
                    <th>Details</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td>
                        <code style={{ fontSize: '11px', background: 'var(--bg-subtle)', padding: '0.15rem 0.4rem', borderRadius: 4 }}>
                          {log.action}
                        </code>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{log.user_id?.name || 'System'}</td>
                      <td>
                        <span className={`badge ${log.level === 'error' ? 'badge-high' : log.level === 'warning' ? 'badge-medium' : 'badge-completed'}`}>
                          {log.level}
                        </span>
                      </td>
                      <td style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: 200 }}>
                        {log.details ? JSON.stringify(log.details).slice(0, 80) : '—'}
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)', whiteSpace: 'nowrap' }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
