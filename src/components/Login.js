import { useState } from 'react';
import axios from 'axios';

export default function Login({ API, onLogin }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API}/auth/login`, { email, password });
      onLogin(res.data.data.token, res.data.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: '#0f2057'
    }}>
      {/* Left Panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: 60,
        background: 'linear-gradient(135deg, #0f2057 0%, #1e3a8a 100%)'
      }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: 'white', marginBottom: 12 }}>
          💼 BudgetWebFlow
        </div>
        <div style={{ fontSize: 16, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6, maxWidth: 400 }}>
          Enterprise Procurement Budget Management System for KenGen —
          secure, auditable, and built for scale.
        </div>
        <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[
            ['🏢', '404 Cost Centers with auto-population'],
            ['🔐', 'Role-based access control with 5 roles'],
            ['📦', '149,259 UNSPSC codes with live search'],
            ['📊', 'Excel export with 26 columns'],
            ['🔍', 'Full audit trail on every action'],
          ].map(([icon, text]) => (
            <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: 'rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18
              }}>{icon}</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>{text}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div style={{
        width: 480, background: 'white',
        display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: 60
      }}>
        <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace', marginBottom: 8 }}>
          BUDGETWEBFLOW / KENGEN
        </div>
        <div style={{ fontSize: 26, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>
          Welcome back
        </div>
        <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 32 }}>
          Sign in to your account to continue
        </div>

        {error && (
          <div style={{
            background: '#fee2e2', color: '#991b1b', padding: '12px 16px',
            borderRadius: 8, marginBottom: 20, fontSize: 13,
            borderLeft: '4px solid #dc2626'
          }}>
            ✗ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Email Address
            </label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="you@kengen.co.ke" required
              style={{
                width: '100%', padding: '10px 14px', border: '2px solid #e5e7eb',
                borderRadius: 8, fontSize: 13, boxSizing: 'border-box',
                outline: 'none', fontFamily: 'Arial'
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Password
            </label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required
              style={{
                width: '100%', padding: '10px 14px', border: '2px solid #e5e7eb',
                borderRadius: 8, fontSize: 13, boxSizing: 'border-box',
                outline: 'none', fontFamily: 'Arial'
              }}
            />
          </div>
          <button type="submit" disabled={loading} style={{
            background: '#2563eb', color: 'white', border: 'none',
            padding: '12px', borderRadius: 8, fontSize: 14, fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, marginTop: 8
          }}>
            {loading ? 'Signing in...' : 'Sign In →'}
          </button>
        </form>

        {/* Demo credentials */}
        <div style={{
          marginTop: 40, padding: 16, background: '#f8fafc',
          borderRadius: 10, border: '1px solid #e5e7eb'
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Demo Account
          </div>
          <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#374151' }}>
            <div>📧 youngochy99@gmail.com</div>
            <div>🔑 87654321</div>
          </div>
          <button
            onClick={() => { setEmail('youngochy99@gmail.com'); setPassword('87654321'); }}
            style={{
              marginTop: 10, background: '#e5e7eb', border: 'none',
              padding: '6px 12px', borderRadius: 6, fontSize: 12,
              cursor: 'pointer', fontWeight: 600
            }}>
            Fill Demo Credentials
          </button>
        </div>
      </div>
    </div>
  );
}