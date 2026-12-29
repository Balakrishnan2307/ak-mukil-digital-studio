import React, { useEffect, useState } from 'react';
import { User, LogOut, Package, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatINR } from '../lib/api';

export default function AccountPage() {
  const { user, login, register, logout, setUser, notify } = useApp();
  const [mode, setMode] = useState('login');
  const [showPwd, setShowPwd] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', password: '' });
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState({ name: '', phone: '', address: '' });
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name || '', phone: user.phone || '', address: user.address || '' });
      apiRequest('/api/auth/my-orders').then(setOrders).catch(() => {});
    }
  }, [user]);

  async function handleAuth(e) {
    e.preventDefault();
    setErr('');
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form);
      notify(mode === 'login' ? 'Signed in!' : 'Account created!');
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    const res = await apiRequest('/api/auth/profile', { method: 'PUT', body: profile });
    setUser(res.user);
    notify('Profile updated!');
  }

  if (!user) {
    return (
      <>
        <section className="page-banner"><div className="container"><span className="eyebrow">My Account</span><h1>{mode === 'login' ? 'Customer Login' : 'Create Account'}</h1><p>Access saved addresses, profile details, and your full order history.</p></div></section>
        <section className="section">
          <div className="container" style={{ maxWidth: 460 }}>
            <div className="card" style={{ padding: 32 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                <button type="button" className={`chip ${mode === 'login' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setMode('login')}>Login</button>
                <button type="button" className={`chip ${mode === 'register' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setMode('register')}>Register</button>
              </div>
              {err && <div className="alert alert-error">{err}</div>}
              <form onSubmit={handleAuth} style={{ display: 'grid', gap: 13 }}>
                {mode === 'register' && (
                  <>
                    <div className="form-field"><label>Full Name *</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                    <div className="form-field"><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                  </>
                )}
                <div className="form-field"><label>Email *</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-field">
                  <label>Password *</label>
                  <div style={{ position: 'relative' }}>
                    <input className="input" type={showPwd ? 'text' : 'password'} required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ paddingRight: 42 }} />
                    <button type="button" onClick={() => setShowPwd((s) => !s)} aria-label={showPwd ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', display: 'inline-flex', padding: 4 }}>
                      {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary">{mode === 'login' ? 'Sign In' : 'Create Account'}</button>
              </form>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="page-banner">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div><span className="eyebrow">My Account</span><h1>Hello, {user.name}</h1><p>{user.email}</p></div>
          <button type="button" className="btn btn-outline-light" onClick={logout}><LogOut size={16} /> Sign Out</button>
        </div>
      </section>
      <section className="section">
        <div className="container split-grid" style={{ alignItems: 'start' }}>
          <form onSubmit={saveProfile} className="card" style={{ padding: 26 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><User size={18} /> Profile &amp; Saved Address</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              <div className="form-field"><label>Name</label><input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
              <div className="form-field"><label>Phone</label><input className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
              <div className="form-field"><label>Address</label><textarea className="textarea" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary btn-sm">Save Profile</button>
            </div>
          </form>

          <div className="card" style={{ padding: 26 }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><Package size={18} /> Order History</h3>
            {orders.length === 0 ? <p style={{ color: 'var(--muted)' }}>No orders placed yet.</p> : orders.map((o) => (
              <div key={o.id} style={{ borderTop: '1px solid var(--border)', padding: '12px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong>{o.order_code}</strong>
                  <strong>{formatINR(o.total_amount)}</strong>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="badge badge-teal">{o.order_status}</span>
                  <span className="badge badge-gold">{o.production_stage}</span>
                  <span className={`badge ${o.payment_status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>{o.payment_status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
