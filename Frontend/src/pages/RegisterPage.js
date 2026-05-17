import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ALL_SKILLS = [
  'Medical', 'First Aid', 'Grocery', 'Shopping', 'Transportation', 'Driving',
  'Companionship', 'Social', 'Home Repair', 'Handyman', 'Technology', 'Computer',
  'Cooking', 'Nursing', 'Gardening', 'Emergency',
];

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: 'elderly', phone: '', skills: [], bio: '', location: '',
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleSkill = (skill) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      toast.success('Welcome to ElderCare! 🌿');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 540 }}>
        <div className="auth-logo">
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🌿</div>
          <h1>Join ElderCare</h1>
          <p>Make a difference in someone's life</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Role selector */}
          <div className="form-group">
            <label className="form-label">I am a...</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {[
                { value: 'elderly', label: '👴 Elderly User', desc: 'I need help with daily tasks' },
                { value: 'volunteer', label: '🙋 Volunteer', desc: 'I want to help seniors' },
              ].map((opt) => (
                <label
                  key={opt.value}
                  style={{
                    padding: '0.875rem',
                    border: `2px solid ${form.role === opt.value ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: form.role === opt.value ? 'var(--bg-subtle)' : 'white',
                    transition: 'all 0.2s',
                  }}
                >
                  <input
                    type="radio"
                    name="role"
                    value={opt.value}
                    checked={form.role === opt.value}
                    onChange={handleChange}
                    style={{ display: 'none' }}
                  />
                  <div style={{ fontWeight: 700, fontSize: 'var(--font-sm)' }}>{opt.label}</div>
                  <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{opt.desc}</div>
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input type="text" name="name" className="form-input" placeholder="Your name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="tel" name="phone" className="form-input" placeholder="+1 555-000-0000" value={form.phone} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input type="email" name="email" className="form-input" placeholder="your@email.com" value={form.email} onChange={handleChange} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="password" name="password" className="form-input" placeholder="Min. 6 characters" value={form.password} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input type="password" name="confirmPassword" className="form-input" placeholder="Repeat password" value={form.confirmPassword} onChange={handleChange} required />
            </div>
          </div>

          {/* Volunteer-specific fields */}
          {form.role === 'volunteer' && (
            <>
              <div className="form-group">
                <label className="form-label">Your Skills</label>
                <div className="skills-list">
                  {ALL_SKILLS.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      className={`skill-tag`}
                      style={{
                        cursor: 'pointer',
                        background: form.skills.includes(skill) ? 'var(--primary)' : 'var(--bg-subtle)',
                        color: form.skills.includes(skill) ? 'white' : 'var(--primary-dark)',
                        border: `1.5px solid ${form.skills.includes(skill) ? 'var(--primary)' : 'var(--border)'}`,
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
                <label className="form-label">Location / Area</label>
                <input type="text" name="location" className="form-input" placeholder="e.g. Downtown, North Side" value={form.location} onChange={handleChange} />
              </div>

              <div className="form-group">
                <label className="form-label">Bio (optional)</label>
                <textarea name="bio" className="form-textarea" placeholder="Tell elderly users a bit about yourself..." value={form.bio} onChange={handleChange} rows={3} />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ marginTop: '0.5rem' }}>
            {loading ? '⏳ Creating account...' : '✓ Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: 'var(--font-sm)', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
