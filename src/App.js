import { useState } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Requisitions from './components/Requisitions';
import CreateRequisition from './components/CreateRequisition';

const API = 'https://ochys.top/BudgetWebFlow/api/v1';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('bwf_token') || null);
  const [user, setUser]   = useState(JSON.parse(localStorage.getItem('bwf_user') || 'null'));
  const [page, setPage]   = useState('dashboard');

  function handleLogin(token, user) {
    localStorage.setItem('bwf_token', token);
    localStorage.setItem('bwf_user', JSON.stringify(user));
    setToken(token);
    setUser(user);
    setPage('dashboard');
  }

  function handleLogout() {
    localStorage.removeItem('bwf_token');
    localStorage.removeItem('bwf_user');
    setToken(null);
    setUser(null);
    setPage('dashboard');
  }

  if (!token) return <Login API={API} onLogin={handleLogin} />;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      {/* Sidebar */}
      <div style={{
        width: 240, background: '#0f2057', color: 'white',
        display: 'flex', flexDirection: 'column', padding: '20px 0'
      }}>
        <div style={{ padding: '0 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>💼 BudgetWebFlow</div>
          <div style={{ fontSize: 11, opacity: 0.5, marginTop: 4 }}>KENGEN PROCUREMENT</div>
        </div>

        <nav style={{ marginTop: 16, flex: 1 }}>
          {[
            { id: 'dashboard',     label: '📊 Dashboard' },
            { id: 'create-requisition', label: '➕ New Requisition' },
            { id: 'requisitions',  label: '📋 Requisitions' },
          ].map(item => (
            <div key={item.id}
              onClick={() => setPage(item.id)}
              style={{
                padding: '11px 20px', cursor: 'pointer', fontSize: 13,
                background: page === item.id ? '#2563eb' : 'transparent',
                color: page === item.id ? 'white' : 'rgba(255,255,255,0.7)',
                borderRadius: 8, margin: '2px 8px'
              }}>
              {item.label}
            </div>
          ))}
        </nav>

        <div style={{ padding: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'white' }}>{user?.name}</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 10 }}>{user?.email}</div>
          <button onClick={handleLogout} style={{
            background: 'rgba(255,255,255,0.1)', color: 'white',
            border: 'none', padding: '7px 14px', borderRadius: 6,
            cursor: 'pointer', fontSize: 12, width: '100%'
          }}>Logout</button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, background: '#f8fafc', overflow: 'auto' }}>
        {page === 'dashboard'    && <Dashboard API={API} token={token} user={user} />}
        {page === 'create-requisition' && <CreateRequisition API={API} token={token} />}
        {page === 'requisitions' && <Requisitions API={API} token={token} />}
      </div>
    </div>
  );
}
