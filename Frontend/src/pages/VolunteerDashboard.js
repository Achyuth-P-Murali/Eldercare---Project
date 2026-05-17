import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { connectSocket } from '../utils/socket';
import Navbar from '../components/Navbar';
import RequestCard from '../components/RequestCard';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const ALL_SKILLS = [
  'Medical', 'First Aid', 'Grocery', 'Shopping', 'Transportation', 'Driving',
  'Companionship', 'Social', 'Home Repair', 'Handyman', 'Technology', 'Computer',
  'Cooking', 'Nursing', 'Gardening', 'Emergency',
];

const VolunteerDashboard = () => {
  const { user, volunteerProfile, updateVolunteerProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('available');
  const [available, setAvailable] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({ skills: [], bio: '', location: '', availability: true });
  const [savingProfile, setSavingProfile] = useState(false);

  const fetchData = async () => {
    try {
      const [availRes, myRes, profileRes] = await Promise.all([
        api.get('/requests'),
        api.get('/volunteers/my-requests'),
        api.get('/volunteers/profile'),
      ]);
      setAvailable(availRes.data.requests);
      setMyRequests(myRes.data.requests);
      setProfile(profileRes.data.profile);
      setStats(profileRes.data.stats || {});
      const p = profileRes.data.profile;
      setProfileForm({
        skills: p?.skills || [],
        bio: p?.bio || '',
        location: p?.location || '',
        availability: p?.availability ?? true,
      });
    } catch (err) {
      toast.error('Could not load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const socket = connectSocket(user._id);
    socket.on('new_request', () => fetchData());
    socket.on('account_verified', ({ verified }) => {
      if (verified) toast.success('🎉 Your account has been verified by admin!');
    });
    return () => { socket.off('new_request'); socket.off('account_verified'); };
  }, [user._id]);

  const handleAccept = async (requestId) => {
    try {
      await api.post('/volunteers/accept', { requestId });
      toast.success('Request accepted! 🎉');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept request.');
    }
  };

  const handleReject = async (requestId) => {
    try {
      await api.post('/volunteers/reject', { requestId });
      toast('Request passed.', { icon: '👋' });
      fetchData();
    } catch {
      toast.error('Could not pass request.');
    }
  };

  const toggleSkill = (skill) => {
    setProfileForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill],
    }));
  };

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      const { data } = await api.put('/volunteers/availability', profileForm);
      updateVolunteerProfile(data.profile);
      setProfile(data.profile);
      toast.success('Profile updated!');
    } catch {
      toast.error('Could not save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const isVerified = profile?.verified;
  const inProgressRequests = myRequests.filter((r) => r.status === 'in-progress');
  const assignedRequests = myRequests.filter((r) => r.status === 'assigned');
  const completedRequests = myRequests.filter((r) => r.status === 'completed');

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontFamily: 'Lora, serif', fontSize: 'var(--font-2xl)', color: 'var(--primary)' }}>
              Hello, {user.name.split(' ')[0]}! 🙋
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>Volunteer Dashboard</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            {isVerified
              ? <span className="badge" style={{ background: 'var(--low-bg)', color: 'var(--low)', border: '1px solid #86efac' }}>✅ Verified</span>
              : <span className="badge badge-pending">⏳ Pending Verification</span>}
            <button
              className={`btn ${profileForm.availability ? 'btn-primary' : 'btn-ghost'} btn-sm`}
              onClick={() => { setProfileForm((f) => ({ ...f, availability: !f.availability })); }}
            >
              {profileForm.availability ? '🟢 Available' : '🔴 Unavailable'}
            </button>
          </div>
        </div>

        {/* Unverified notice */}
        {!isVerified && (
          <div className="alert alert-warning" style={{ marginBottom: '1.5rem' }}>
            ⚠️ Your account is pending admin verification. You can browse requests but cannot accept them yet.
          </div>
        )}

        {/* Stats */}
        <div className="stats-grid" style={{ marginBottom: '2rem' }}>
          {[
            { icon: '📋', label: 'Available', value: available.length, color: '#4F46E5' },
            { icon: '✅', label: 'Assigned to Me', value: assignedRequests.length, color: '#C2410C' },
            { icon: '🔄', label: 'In Progress', value: inProgressRequests.length, color: '#0F766E' },
            { icon: '🎉', label: 'Completed', value: stats.completed || completedRequests.length, color: 'var(--low)' },
            { icon: '⭐', label: 'Rating', value: profile?.rating?.count > 0 ? `${profile.rating.average.toFixed(1)}/5` : 'N/A', color: '#D97706' },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-number" style={{ color: s.color, fontSize: 'var(--font-xl)' }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tabs">
          {[
            { key: 'available', label: `📋 Available (${available.length})` },
            { key: 'myRequests', label: `🙋 My Requests (${assignedRequests.length + inProgressRequests.length})` },
            { key: 'completed', label: `🎉 Completed (${completedRequests.length})` },
            { key: 'profile', label: '👤 My Profile' },
          ].map((tab) => (
            <button key={tab.key} className={`tab ${activeTab === tab.key ? 'active' : ''}`} onClick={() => setActiveTab(tab.key)}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Available Requests Tab */}
        {activeTab === 'available' && (
          <div>
            {available.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🎉</div>
                <div className="empty-state-title">No pending requests right now</div>
                <p>Check back soon! New requests will appear here.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {available.map((req) => (
                  <RequestCard
                    key={req._id}
                    request={req}
                    showActions={isVerified && profileForm.availability}
                    onAccept={handleAccept}
                    onReject={handleReject}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* My Active Requests Tab */}
        {activeTab === 'myRequests' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[...assignedRequests, ...inProgressRequests].length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📭</div>
                <div className="empty-state-title">No active requests</div>
                <p>Accept a request from the Available tab to get started.</p>
              </div>
            ) : (
              [...inProgressRequests, ...assignedRequests].map((req) => (
                <RequestCard key={req._id} request={req} />
              ))
            )}
          </div>
        )}

        {/* Completed Tab */}
        {activeTab === 'completed' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {completedRequests.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🏆</div>
                <div className="empty-state-title">No completed requests yet</div>
                <p>Complete your first request and it will appear here!</p>
              </div>
            ) : (
              completedRequests.map((req) => (
                <div key={req._id}>
                  <RequestCard request={req} />
                  {req.rating && (
                    <div style={{ padding: '0.5rem 1rem', background: 'var(--bg-subtle)', borderRadius: '0 0 var(--radius-md) var(--radius-md)', fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>
                      Rating: {'⭐'.repeat(req.rating)} {req.feedback && `· "${req.feedback}"`}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="card">
            <h2 style={{ fontFamily: 'Lora, serif', marginBottom: '1.5rem' }}>My Volunteer Profile</h2>

            <div className="form-group">
              <label className="form-label">Availability Status</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {[{ v: true, label: '🟢 Available' }, { v: false, label: '🔴 Unavailable' }].map((opt) => (
                  <label key={String(opt.v)} style={{
                    padding: '0.75rem 1.25rem',
                    border: `2px solid ${profileForm.availability === opt.v ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: profileForm.availability === opt.v ? 'var(--bg-subtle)' : 'white',
                    fontWeight: 600, fontSize: 'var(--font-sm)',
                  }}>
                    <input type="radio" name="availability" checked={profileForm.availability === opt.v} onChange={() => setProfileForm((f) => ({ ...f, availability: opt.v }))} style={{ display: 'none' }} />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Skills (click to select)</label>
              <div className="skills-list">
                {ALL_SKILLS.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    className="skill-tag"
                    style={{
                      cursor: 'pointer',
                      background: profileForm.skills.includes(skill) ? 'var(--primary)' : 'var(--bg-subtle)',
                      color: profileForm.skills.includes(skill) ? 'white' : 'var(--primary-dark)',
                      border: `1.5px solid ${profileForm.skills.includes(skill) ? 'var(--primary)' : 'var(--border)'}`,
                      transition: 'all 0.15s',
                    }}
                    onClick={() => toggleSkill(skill)}
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Location / Service Area</label>
              <input type="text" className="form-input" value={profileForm.location} onChange={(e) => setProfileForm((f) => ({ ...f, location: e.target.value }))} placeholder="e.g. Downtown, North Side" />
            </div>

            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea className="form-textarea" value={profileForm.bio} onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))} placeholder="Tell elderly users about yourself..." rows={4} />
            </div>

            {/* Rating display */}
            {profile?.rating?.count > 0 && (
              <div style={{ padding: '1rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>⭐ Your Rating</div>
                <div className="stars">{'⭐'.repeat(Math.round(profile.rating.average))}</div>
                <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {profile.rating.average.toFixed(1)} out of 5 ({profile.rating.count} reviews)
                </div>
              </div>
            )}

            <button className="btn btn-primary" onClick={saveProfile} disabled={savingProfile}>
              {savingProfile ? '⏳ Saving...' : '💾 Save Profile'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default VolunteerDashboard;
