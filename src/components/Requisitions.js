import { useState, useEffect } from 'react';
import axios from 'axios';

export default function Requisitions({ API, token }) {
  const [requisitions, setRequisitions] = useState([]);
  const [pagination, setPagination]     = useState(null);
  const [filter, setFilter]             = useState('all');
  const [page, setPage]                 = useState(1);
  const [loading, setLoading]           = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  const statusColors = {
    approved:  { bg: '#d1fae5', color: '#065f46' },
    submitted: { bg: '#dbeafe', color: '#1e40af' },
    rejected:  { bg: '#fee2e2', color: '#991b1b' },
    draft:     { bg: '#f1f5f9', color: '#475569' },
  };

  useEffect(() => {
    async function fetchRequisitions() {
      setLoading(true);
      try {
        const res = await axios.get(`${API}/requisitions`, {
          headers,
          params: { page, limit: 10, status: filter }
        });
        setRequisitions(res.data.data);
        setPagination(res.data.pagination);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchRequisitions();
  }, [API, token, filter, page]);

  const filters = ['all', 'draft', 'submitted', 'approved', 'rejected'];

  return (
    <div style={{ padding: 32 }}>
      <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f2057', margin: 0 }}>My Requisitions</h1>
          <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: 14 }}>
            {pagination ? `${pagination.total} total requisitions` : ''}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {filters.map(f => (
          <button key={f} onClick={() => { setFilter(f); setPage(1); }} style={{
            padding: '7px 16px', borderRadius: 20, border: 'none',
            background: filter === f ? '#2563eb' : '#e5e7eb',
            color: filter === f ? 'white' : '#374151',
            fontWeight: 600, fontSize: 13, cursor: 'pointer'
          }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{
        background: 'white', borderRadius: 12,
        border: '1px solid #e2e8f0', overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#6b7280' }}>Loading...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#0f2057' }}>
                  {['Req #', 'Cost Center', 'Category', 'Description', 'Amount (KES)', 'Status', 'Date'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: 'white', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {requisitions.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 60, color: '#9ca3af' }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
                    <div>No requisitions found</div>
                  </td></tr>
                ) : requisitions.map((req, i) => (
                  <tr key={req.id} style={{ background: i % 2 === 0 ? 'white' : '#f8fafc' }}>
                    <td style={{ padding: '10px 16px', fontWeight: 700, color: '#0f2057', whiteSpace: 'nowrap', fontSize: 12 }}>
                      {req.requisition_number}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ fontWeight: 600 }}>{req.cc_number}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{req.cc_name}</div>
                    </td>
                    <td style={{ padding: '10px 16px', fontSize: 12 }}>
                      <div>{req.category_name}</div>
                      {req.line_name && <div style={{ fontSize: 11, color: '#6b7280' }}>{req.line_name?.substring(0, 30)}</div>}
                    </td>
                    <td style={{ padding: '10px 16px', maxWidth: 180, fontSize: 12 }}>
                      {req.item_description?.substring(0, 50)}...
                    </td>
                    <td style={{ padding: '10px 16px', fontWeight: 700 }}>
                      {parseFloat(req.total_cost).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <span style={{
                        padding: '3px 10px', borderRadius: 20,
                        fontSize: 11, fontWeight: 700,
                        background: statusColors[req.status]?.bg,
                        color: statusColors[req.status]?.color
                      }}>
                        {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                      </span>
                    </td>
                    <td style={{ padding: '10px 16px', fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap' }}>
                      {new Date(req.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.total_pages > 1 && (
          <div style={{
            padding: '16px 24px', borderTop: '1px solid #e2e8f0',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ fontSize: 13, color: '#6b7280' }}>
              Page {pagination.page} of {pagination.total_pages} — {pagination.total} total
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setPage(p => p - 1)}
                disabled={!pagination.has_prev}
                style={{
                  padding: '7px 16px', borderRadius: 6, border: '1px solid #e2e8f0',
                  background: pagination.has_prev ? 'white' : '#f8fafc',
                  color: pagination.has_prev ? '#374151' : '#9ca3af',
                  cursor: pagination.has_prev ? 'pointer' : 'not-allowed',
                  fontWeight: 600, fontSize: 13
                }}>
                ← Prev
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={!pagination.has_next}
                style={{
                  padding: '7px 16px', borderRadius: 6, border: '1px solid #e2e8f0',
                  background: pagination.has_next ? '#2563eb' : '#f8fafc',
                  color: pagination.has_next ? 'white' : '#9ca3af',
                  cursor: pagination.has_next ? 'pointer' : 'not-allowed',
                  fontWeight: 600, fontSize: 13
                }}>
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}