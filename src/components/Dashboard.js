import { useState, useEffect } from 'react';
import axios from 'axios';

export default function Dashboard({ API, token, user }) {
  const [stats, setStats]   = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await axios.get(`${API}/requisitions?limit=5`, { headers });
        const reqs = res.data.data;
        setRecent(reqs);

        // Calculate stats from requisitions
        const all = await axios.get(`${API}/requisitions?limit=100`, { headers });
        const allReqs = all.data.data;
        setStats({
          total:    all.data.pagination.total,
          approved: allReqs.filter(r => r.status === 'approved').length,
          pending:  allReqs.filter(r => r.status === 'submitted').length,
          drafts:   allReqs.filter(r => r.status === 'draft').length,
          totalApproved: allReqs
            .filter(r => r.status === 'approved')
            .reduce((sum, r) => sum + parseFloat(r.total_cost || 0), 0)
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [API, token]);

  const statCards = [
    { label: 'Total Requisitions', value: stats?.total || 0,    color: '#2563eb' },
    { label: 'Pending Approval',   value: stats?.pending || 0,  color: '#f59e0b' },
    { label: 'Approved',           value: stats?.approved || 0, color: '#10b981' },
    { label: 'Drafts',             value: stats?.drafts || 0,   color: '#6b7280' },
  ];

  const statusColors = {
    approved:  { bg: '#d1fae5', color: '#065f46' },
    submitted: { bg: '#dbeafe', color: '#1e40af' },
    rejected:  { bg: '#fee2e2', color: '#991b1b' },
    draft:     { bg: '#f1f5f9', color: '#475569' },
  };

  return (
    <div style={{ padding: 32 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f2057', margin: 0 }}>
          Dashboard
        </h1>
        <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: 14 }}>
          Good day, {user?.name} 👋
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#6b7280' }}>
          Loading...
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 20, marginBottom: 28
          }}>
            {statCards.map(card => (
              <div key={card.label} style={{
                background: 'white', borderRadius: 12, padding: 22,
                border: '1px solid #e2e8f0',
                borderLeft: `4px solid ${card.color}`,
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
              }}>
                <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {card.label}
                </div>
                <div style={{ fontSize: 32, fontWeight: 700, color: card.color }}>
                  {card.value}
                </div>
              </div>
            ))}
            <div style={{
              background: 'white', borderRadius: 12, padding: 22,
              border: '1px solid #e2e8f0',
              borderLeft: '4px solid #7c3aed',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
            }}>
              <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Approved (KES)
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#7c3aed' }}>
                {(stats?.totalApproved || 0).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Recent Requisitions */}
          <div style={{
            background: 'white', borderRadius: 12,
            border: '1px solid #e2e8f0', overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
          }}>
            <div style={{
              padding: '20px 24px', borderBottom: '1px solid #e2e8f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#0f2057' }}>Recent Requisitions</div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>Your latest procurement requests</div>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#0f2057' }}>
                    {['Req #', 'Cost Center', 'Description', 'Amount (KES)', 'Status', 'Date'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: 'white', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#9ca3af' }}>No requisitions yet</td></tr>
                  ) : recent.map((req, i) => (
                    <tr key={req.id} style={{ background: i % 2 === 0 ? 'white' : '#f8fafc' }}>
                      <td style={{ padding: '10px 16px', fontWeight: 700, color: '#0f2057', whiteSpace: 'nowrap' }}>
                        {req.requisition_number}
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ fontWeight: 600 }}>{req.cc_number}</div>
                        <div style={{ fontSize: 11, color: '#6b7280' }}>{req.cc_name}</div>
                      </td>
                      <td style={{ padding: '10px 16px', maxWidth: 200 }}>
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
          </div>
        </>
      )}
    </div>
  );
}