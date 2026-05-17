import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Navbar from '../components/Navbar';
import RequestCard from '../components/RequestCard';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const STATUSES = ['All', 'pending', 'assigned', 'in-progress', 'completed', 'cancelled'];
const CATEGORIES = ['All', 'Medical', 'Grocery', 'Emergency', 'Transportation', 'Companionship', 'Home Repair', 'Technology Help', 'Other'];

const RequestListPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: 'All', category: 'All' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.category !== 'All') params.category = filters.category;
      const { data } = await api.get('/requests', { params });
      setRequests(data.requests);
      setTotalPages(data.pages || 1);
    } catch {
      toast.error('Could not load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, [filters, page]);

  const handleFilterChange = (key, val) => {
    setFilters((f) => ({ ...f, [key]: val }));
    setPage(1);
  };

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">My Requests</h1>
            <p className="page-subtitle">Track and manage all your service requests</p>
          </div>
          <Link to="/requests/new" className="btn btn-primary">+ New Request</Link>
        </div>

        {/* Filters */}
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div>
              <label className="form-label" style={{ marginBottom: '0.25rem', fontSize: 'var(--font-xs)' }}>Status</label>
              <select className="form-select" style={{ width: 'auto', padding: '0.4rem 0.75rem' }} value={filters.status} onChange={(e) => handleFilterChange('status', e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" style={{ marginBottom: '0.25rem', fontSize: 'var(--font-xs)' }}>Category</label>
              <select className="form-select" style={{ width: 'auto', padding: '0.4rem 0.75rem' }} value={filters.category} onChange={(e) => handleFilterChange('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
              </select>
            </div>
            <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-end' }} onClick={() => { setFilters({ status: 'All', category: 'All' }); setPage(1); }}>
              Reset Filters
            </button>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <LoadingSpinner message="Loading requests..." />
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No requests found</div>
            <p>Try adjusting your filters, or create a new request.</p>
            <Link to="/requests/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Create Request
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {requests.map((req) => <RequestCard key={req._id} request={req} />)}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}>← Prev</button>
            <span style={{ padding: '0.4rem 0.75rem', fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages}>Next →</button>
          </div>
        )}
      </main>
    </div>
  );
};

export default RequestListPage;
