import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

// Client-side mini AI preview (mirrors server logic for instant feedback)
const previewAI = (title, description) => {
  const text = `${title} ${description}`.toLowerCase();
  const urgentWords = ['urgent', 'emergency', 'immediately', 'asap', 'critical', 'help now', 'today', 'serious', 'pain', 'fallen', 'accident', 'bleeding'];
  const medWords = ['medicine', 'doctor', 'hospital', 'pharmacy', 'prescription', 'medical', 'pill', 'fever', 'health'];
  const groceryWords = ['grocery', 'food', 'shopping', 'supermarket', 'vegetables', 'milk'];
  const transportWords = ['ride', 'drive', 'car', 'transport', 'pick up', 'airport'];
  const companionWords = ['lonely', 'company', 'talk', 'visit', 'companion', 'alone'];
  const techWords = ['computer', 'phone', 'internet', 'wifi', 'email', 'app', 'tech'];
  const repairWords = ['fix', 'repair', 'broken', 'leak', 'plumbing', 'bulb', 'door'];

  let category = 'Other';
  let priority = 'Medium';

  if (urgentWords.some((w) => text.includes(w))) priority = 'High';
  if (medWords.some((w) => text.includes(w))) category = 'Medical';
  else if (groceryWords.some((w) => text.includes(w))) category = 'Grocery';
  else if (transportWords.some((w) => text.includes(w))) category = 'Transportation';
  else if (companionWords.some((w) => text.includes(w))) category = 'Companionship';
  else if (techWords.some((w) => text.includes(w))) category = 'Technology Help';
  else if (repairWords.some((w) => text.includes(w))) category = 'Home Repair';
  if (urgentWords.slice(0, 6).some((w) => text.includes(w))) category = category === 'Other' ? 'Emergency' : category;

  return { category, priority };
};

const CreateRequestPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState({ category: '', priority: '' });
  const [form, setForm] = useState({ title: '', description: '', location: '' });
  const debounceRef = useRef(null);

  const handleChange = (e) => {
    const newForm = { ...form, [e.target.name]: e.target.value };
    setForm(newForm);
    // Debounce AI preview
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (newForm.title.length > 3 || newForm.description.length > 10) {
        setAiPreview(previewAI(newForm.title, newForm.description));
      }
    }, 400);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.location.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/requests', form);
      toast.success('Request created! 🎉 Our AI matched the best volunteers for you.');
      navigate(`/requests/${data.request._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create request.');
    } finally {
      setLoading(false);
    }
  };

  const PRIORITY_COLORS = { High: 'var(--high)', Medium: 'var(--medium)', Low: 'var(--low)' };

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main" style={{ maxWidth: 720 }}>
        <div className="page-header">
          <h1 className="page-title">✨ Create a Service Request</h1>
          <p className="page-subtitle">Our AI will automatically categorize and prioritize your request, then match you with the best volunteer.</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Request Title *</label>
              <input
                type="text"
                name="title"
                className="form-input"
                placeholder="e.g. Need help picking up groceries"
                value={form.title}
                onChange={handleChange}
                required
                maxLength={100}
              />
              <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {form.title.length}/100 characters
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Describe What You Need *</label>
              <textarea
                name="description"
                className="form-textarea"
                placeholder="Please describe in detail what kind of help you need. The more detail you provide, the better we can match you with the right volunteer..."
                value={form.description}
                onChange={handleChange}
                required
                rows={6}
                maxLength={1000}
              />
              <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {form.description.length}/1000 characters
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Your Location / Address *</label>
              <input
                type="text"
                name="location"
                className="form-input"
                placeholder="e.g. 123 Maple Street, Apt 4B"
                value={form.location}
                onChange={handleChange}
                required
              />
            </div>

            {/* AI Preview */}
            {(aiPreview.category || aiPreview.priority) && (
              <div style={{
                padding: '1.25rem',
                background: 'linear-gradient(135deg, #f0f0ff, #fff0ff)',
                border: '1.5px solid #c4b5fd',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.5rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <span>✨</span>
                  <strong style={{ color: '#5B21B6', fontSize: 'var(--font-sm)' }}>AI Analysis Preview</strong>
                  <span style={{ fontSize: 'var(--font-xs)', color: '#7C3AED' }}>(updates as you type)</span>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 'var(--font-xs)', color: '#6D28D9', fontWeight: 600, marginBottom: '0.25rem' }}>CATEGORY</div>
                    <span className="badge" style={{ background: '#EDE9FE', color: '#5B21B6', border: '1px solid #c4b5fd' }}>
                      📂 {aiPreview.category}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--font-xs)', color: '#6D28D9', fontWeight: 600, marginBottom: '0.25rem' }}>PRIORITY</div>
                    <span className="badge" style={{ background: `${PRIORITY_COLORS[aiPreview.priority]}22`, color: PRIORITY_COLORS[aiPreview.priority], border: `1px solid ${PRIORITY_COLORS[aiPreview.priority]}44` }}>
                      {aiPreview.priority === 'High' ? '🔴' : aiPreview.priority === 'Medium' ? '🟡' : '🟢'} {aiPreview.priority}
                    </span>
                  </div>
                </div>
                <p style={{ fontSize: 'var(--font-xs)', color: '#7C3AED', marginTop: '0.75rem' }}>
                  💡 These are auto-detected. The server will confirm the final values.
                </p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                {loading ? '⏳ Submitting...' : '🚀 Submit Request'}
              </button>
            </div>
          </form>
        </div>

        {/* Tips */}
        <div className="alert alert-info" style={{ marginTop: '1.5rem' }}>
          <strong>💡 Tips for better matches:</strong>
          <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', fontSize: 'var(--font-xs)' }}>
            <li>Use words like "urgent" or "emergency" for high-priority requests</li>
            <li>Mention the type of help needed (medical, grocery, transportation, etc.)</li>
            <li>Include your exact location so volunteers can plan</li>
          </ul>
        </div>
      </main>
    </div>
  );
};

export default CreateRequestPage;
