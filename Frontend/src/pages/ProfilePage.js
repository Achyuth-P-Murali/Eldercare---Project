import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

const ProfilePage = () => {
  const { user, reload } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      await reload();
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const ROLE_INFO = {
    elderly: { icon: '👴', label: 'Elderly User', desc: 'You can create service requests and get matched with volunteers.' },
    volunteer: { icon: '🙋', label: 'Volunteer', desc: 'You help elderly users with their daily needs.' },
    admin: { icon: '🛡️', label: 'Administrator', desc: 'You manage the entire ElderCare platform.' },
  };

  const roleInfo = ROLE_INFO[user?.role] || {};

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main" style={{ maxWidth: 640 }}>
        <div className="page-header">
          <h1 className="page-title">👤 My Profile</h1>
          <p className="page-subtitle">Manage your account information</p>
        </div>

        {/* Role Card */}
        <div className="card" style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, var(--bg-subtle), var(--border-light))' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ fontSize: '3rem' }}>{roleInfo.icon}</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 'var(--font-lg)', color: 'var(--primary)' }}>{roleInfo.label}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 'var(--font-sm)' }}>{roleInfo.desc}</div>
              <div style={{ marginTop: '0.5rem', fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>
                Member since {new Date(user?.createdAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'Lora, serif', marginBottom: '1.5rem', fontSize: 'var(--font-xl)' }}>Personal Information</h2>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                value={user?.email}
                disabled
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              />
              <div className="form-error" style={{ color: 'var(--text-muted)' }}>Email cannot be changed</div>
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555-000-0000"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? '⏳ Saving...' : '💾 Save Changes'}
            </button>
          </form>
        </div>

        {/* Account Info */}
        <div className="card">
          <h2 style={{ fontFamily: 'Lora, serif', marginBottom: '1rem', fontSize: 'var(--font-xl)' }}>Account Details</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: 'var(--font-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>User ID</span>
              <code style={{ fontSize: 'var(--font-xs)', color: 'var(--text-secondary)' }}>{user?._id}</code>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Role</span>
              <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{roleInfo.label}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Account Status</span>
              <span className="badge badge-completed">🟢 Active</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
