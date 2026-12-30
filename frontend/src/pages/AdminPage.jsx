import React, { useEffect, useState, useCallback } from 'react';
import { LayoutDashboard, Package, ShoppingCart, AlertTriangle, Users, CreditCard, ShieldCheck, Settings, LogOut, Plus, Trash2, Inbox, Eye, EyeOff, Pencil, X, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatINR } from '../lib/api';

const TABS = [
  { id: 'reports', label: 'Reports', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'inventory', label: 'Inventory', icon: AlertTriangle },
  { id: 'enquiries', label: 'Bookings / Enquiries', icon: Inbox },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'staff', label: 'Staff Access', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function PasswordInput({ value, onChange, placeholder, required, minLength }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        className="input"
        type={show ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        style={{ paddingRight: 42 }}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        style={{
          position: 'absolute',
          right: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--muted)',
          display: 'inline-flex',
          alignItems: 'center',
          padding: 4,
        }}
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

export default function AdminPage() {
  const { user, authLoading, login, logout, categories, refreshSettings, notify } = useApp();
  const [tab, setTab] = useState('reports');
  const [authMode, setAuthMode] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [createForm, setCreateForm] = useState({ name: '', email: '', phone: '', password: '', confirm_password: '' });
  const [pendingInfo, setPendingInfo] = useState(null);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [reports, setReports] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [customers, setCustomers] = useState({ registered: [], guests: [] });
  const [payments, setPayments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [logs, setLogs] = useState([]);
  const [siteSettings, setSiteSettings] = useState({});
  const [newProd, setNewProd] = useState({ name: '', category_id: '', price: '', stock_qty: 10, low_stock_threshold: 5, description: '', image: '/images/fancy-store.jpg' });
  const [editingProd, setEditingProd] = useState(null);
  const [rowDrafts, setRowDrafts] = useState({});
  const [savingRowId, setSavingRowId] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productCatFilter, setProductCatFilter] = useState('all');
  const [selectedEnquiries, setSelectedEnquiries] = useState([]);
  const [syncingSr, setSyncingSr] = useState(false);

  function toggleSelected(list, setList, id) {
    setList((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAll(rows, list, setList) {
    if (rows.length > 0 && rows.every((r) => list.includes(r.id))) setList([]);
    else setList(rows.map((r) => r.id));
  }

  function getRowDraft(p) {
    return rowDrafts[p.id] || {
      price: String(p.price ?? 0),
      stock_qty: String(p.stock_qty ?? 0),
      low_stock_threshold: String(p.low_stock_threshold ?? 5),
      stock_status: p.stock_status || 'In Stock',
    };
  }

  function updateRowDraft(p, field, value) {
    setRowDrafts((prev) => ({
      ...prev,
      [p.id]: { ...getRowDraft(p), [field]: value },
    }));
  }

  async function saveRowChanges(p) {
    const draft = getRowDraft(p);
    setSavingRowId(p.id);
    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        body: {
          price: Number(draft.price),
          stock_qty: Number(draft.stock_qty),
          low_stock_threshold: Number(draft.low_stock_threshold),
          stock_status: draft.stock_status,
        },
      });
      setRowDrafts((prev) => {
        const copy = { ...prev };
        delete copy[p.id];
        return copy;
      });
      notify(`Saved "${p.name}" (₹${draft.price})`);
      load(tab);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingRowId('');
    }
  }

  async function handleProdImageUpload(file, onDone) {
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiRequest('/api/admin/upload', { method: 'POST', body: fd });
      onDone(res.file_path);
      notify('Product image uploaded!');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploadingImg(false);
    }
  }
  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', role: 'staff' });

  const load = useCallback(async (t) => {
    if (!user || !['admin', 'staff'].includes(user.role)) return;
    try {
      if (t === 'reports') setReports(await apiRequest('/api/admin/reports'));
      if (t === 'orders') {
        const list = await apiRequest('/api/admin/orders');
        setOrders(list);
        setSelectedOrders([]);
      }
      if (t === 'products' || t === 'inventory') {
        setProducts(await apiRequest('/api/admin/products'));
        setSelectedProducts([]);
      }
      if (t === 'enquiries') {
        setEnquiries(await apiRequest('/api/admin/enquiries'));
        setSelectedEnquiries([]);
      }
      if (t === 'customers') setCustomers(await apiRequest('/api/admin/customers'));
      if (t === 'payments') setPayments(await apiRequest('/api/admin/payments'));
      if (t === 'settings') setSiteSettings(await apiRequest('/api/settings'));
      if (t === 'staff' && user.role === 'admin') {
        setStaff(await apiRequest('/api/admin/staff'));
        setLogs(await apiRequest('/api/admin/logs'));
      }
    } catch (e) { notify(e.message, 'error'); }
  }, [user, notify]);

  useEffect(() => { load(tab); }, [tab, load]);
  useEffect(() => { if (categories.length && !newProd.category_id) setNewProd((p) => ({ ...p, category_id: String(categories[0].id) })); }, [categories, newProd.category_id]);

  if (authLoading) return <div className="container section">Loading...</div>;

  if (!user || !['admin', 'staff'].includes(user.role)) {
    return (
      <section className="section" style={{ minHeight: '76vh', display: 'flex', alignItems: 'center' }}>
        <div className="container" style={{ maxWidth: 460 }}>
          <div className="card" style={{ padding: 34 }}>
            <h2 style={{ fontSize: '1.6rem', marginBottom: 6 }}>
              {authMode === 'login' ? 'Shop Owner Login' : 'Create Admin Account'}
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
              {authMode === 'login'
                ? 'Sign in to manage products, orders, stock alerts, payments & staff.'
                : 'Create your own Admin User ID (email) and password to access the dashboard.'}
            </p>

            <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
              <button
                type="button"
                className={`chip ${authMode === 'login' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => { setAuthMode('login'); setLoginErr(''); }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`chip ${authMode === 'create' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => { setAuthMode('create'); setLoginErr(''); }}
              >
                Create Admin
              </button>
            </div>

            {loginErr && <div className="alert alert-error">{loginErr}</div>}

            {authMode === 'login' ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoginErr('');
                  try { await login(loginForm.email, loginForm.password); } catch (er) { setLoginErr(er.message); }
                }}
                style={{ display: 'grid', gap: 14 }}
              >
                <div className="form-field">
                  <label>User ID or Email</label>
                  <input className="input" type="text" required placeholder="e.g. ADM-2026-XXXX or email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Password</label>
                  <PasswordInput required placeholder="Enter password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary">Sign In</button>
              </form>
            ) : pendingInfo ? (
              <div style={{ display: 'grid', gap: 14 }}>
                <div className={`alert ${pendingInfo.mail_sent ? 'alert-success' : 'alert-info'}`} style={{ marginBottom: 0 }}>
                  <strong>{pendingInfo.mail_sent ? 'Confirmation Email Sent!' : 'Confirmation Ready (SMTP Not Set Yet)'}</strong>
                  <div style={{ fontSize: '0.84rem', marginTop: 4 }}>{pendingInfo.message}</div>
                </div>
                <div style={{ background: 'var(--canvas)', border: '1px solid var(--border)', borderRadius: 12, padding: 14, fontSize: '0.84rem', display: 'grid', gap: 6 }}>
                  <div><strong>Auto-Generated User ID:</strong> <span className="badge badge-teal">{pendingInfo.details?.user_id}</span></div>
                  <div><strong>Name:</strong> {pendingInfo.details?.name}</div>
                  <div><strong>Email:</strong> {pendingInfo.details?.email}</div>
                  <div><strong>Phone:</strong> {pendingInfo.details?.phone}</div>
                  <div><strong>Role:</strong> {pendingInfo.details?.role}</div>
                  <div><strong>Status:</strong> <span className="badge badge-gold">Waiting for Email Confirm</span></div>
                </div>
                {pendingInfo.confirm_url && (
                  <a href={pendingInfo.confirm_url} className="btn btn-gold" style={{ width: '100%' }}>
                    Confirm &amp; Create Account (Preview Link)
                  </a>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => { setPendingInfo(null); setAuthMode('login'); }}
                >
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoginErr('');
                  if (createForm.password !== createForm.confirm_password) {
                    setLoginErr('Passwords do not match.');
                    return;
                  }
                  setCreatingAdmin(true);
                  try {
                    const res = await apiRequest('/api/auth/setup-admin', {
                      method: 'POST',
                      body: {
                        name: createForm.name,
                        email: createForm.email,
                        phone: createForm.phone,
                        password: createForm.password,
                      },
                    });
                    setPendingInfo(res);
                    notify(res.mail_sent ? 'Confirmation email sent!' : 'Confirm link generated!');
                  } catch (er) {
                    setLoginErr(er.message);
                    notify(er.message, 'error');
                  } finally {
                    setCreatingAdmin(false);
                  }
                }}
                style={{ display: 'grid', gap: 12 }}
              >
                <div className="alert alert-info" style={{ marginBottom: 2, fontSize: '0.8rem' }}>
                  Unique <strong>Admin User ID</strong> (e.g. <code>ADM-2026-XXX</code>) will be auto-generated and sent to your email for confirmation.
                </div>
                <div className="form-field"><label>Full Name *</label><input className="input" required placeholder="e.g. Balakrishnan" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} /></div>
                <div className="form-field"><label>Admin Email *</label><input className="input" type="email" required placeholder="e.g. owner@yourshop.com" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} /></div>
                <div className="form-field"><label>Phone Number</label><input className="input" placeholder="e.g. 7305738603" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
                <div className="form-field"><label>Password (6+ chars) *</label><PasswordInput required minLength={6} placeholder="Create strong password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} /></div>
                <div className="form-field"><label>Confirm Password *</label><PasswordInput required minLength={6} placeholder="Re-enter password" value={createForm.confirm_password} onChange={(e) => setCreateForm({ ...createForm, confirm_password: e.target.value })} /></div>
                <button type="submit" className="btn btn-primary" disabled={creatingAdmin}>
                  {creatingAdmin ? 'Sending Confirmation Email...' : 'Send Confirmation Email'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div style={{ padding: '6px 10px 16px', borderBottom: '1px solid rgba(255,255,255,0.12)', marginBottom: 8 }}>
          <strong style={{ display: 'block', color: '#fff' }}>{user.name}</strong>
          <span style={{ fontSize: '0.72rem', color: '#f3d9a4', textTransform: 'uppercase' }}>{user.role}{user.user_id ? ` · ${user.user_id}` : ''}</span>
        </div>
        {TABS.filter((t) => !['staff', 'settings'].includes(t.id) || user.role === 'admin').map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" className={`admin-nav-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              <Icon size={17} /> {t.label}
            </button>
          );
        })}
        <button type="button" className="admin-nav-btn" style={{ marginTop: 'auto', color: '#f8b4b4' }} onClick={logout}><LogOut size={17} /> Sign Out</button>
      </aside>

      <main className="admin-main">
        {tab === 'reports' && reports && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
              <h1 style={{ fontSize: '1.9rem', margin: 0 }}>Reports &amp; Overview <span className="badge badge-success" style={{ verticalAlign: 'middle', marginLeft: 8 }}>MongoDB + Node.js</span></h1>
              {user.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={async () => {
                    const ok = window.confirm('Clear ALL orders, payments, enquiries & logs from Reports? Any linked Shiprocket orders will also be cancelled. This cannot be undone.');
                    if (!ok) return;
                    try {
                      const res = await apiRequest('/api/admin/reports/reset', { method: 'POST' });
                      notify(`Reports cleared! (${res.deleted_orders} orders, ${res.shiprocket_cancelled} Shiprocket cancelled)`);
                      load('reports');
                    } catch (err) {
                      notify(err.message, 'error');
                    }
                  }}
                >
                  <Trash2 size={14} /> Clear All Reports &amp; Orders
                </button>
              )}
            </div>
            <div className="kpi-grid">
              <div className="kpi-card"><span>Paid Sales</span><strong>{formatINR(reports.stats.totalSales)}</strong></div>
              <div className="kpi-card"><span>Total Orders</span><strong>{reports.stats.totalOrders}</strong></div>
              <div className="kpi-card"><span>Low Stock Alerts</span><strong style={{ color: reports.stats.lowStockCount ? 'var(--danger)' : 'var(--success)' }}>{reports.stats.lowStockCount}</strong></div>
              <div className="kpi-card"><span>New Bookings</span><strong>{reports.stats.newEnquiries}</strong></div>
            </div>
            <div className="grid grid-2">
              <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
                <div style={{ padding: '14px 16px', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>Top Products</div>
                <table className="data-table">
                  <thead><tr><th>Product</th><th>Sold</th><th>Revenue</th></tr></thead>
                  <tbody>{reports.topProducts.map((tp) => <tr key={tp.item_name}><td><strong>{tp.item_name}</strong></td><td>{tp.qty_sold}</td><td>{formatINR(tp.revenue)}</td></tr>)}</tbody>
                </table>
              </div>
              <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
                <div style={{ padding: '14px 16px', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>Low Stock Notifications</div>
                <table className="data-table">
                  <thead><tr><th>Item</th><th>Qty</th><th>Threshold</th></tr></thead>
                  <tbody>{reports.lowStockProducts.length === 0 ? <tr><td colSpan={3}>All stock healthy!</td></tr> : reports.lowStockProducts.map((lp) => <tr key={lp.id}><td><strong>{lp.name}</strong></td><td style={{ color: 'var(--danger)', fontWeight: 700 }}>{lp.stock_qty}</td><td>{lp.low_stock_threshold}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === 'orders' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <h1 style={{ fontSize: '1.85rem', margin: 0 }}>Orders Management</h1>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={syncingSr}
                  onClick={async () => {
                    setSyncingSr(true);
                    try {
                      const res = await apiRequest('/api/admin/orders/sync-shiprocket', { method: 'POST' });
                      notify(`Synced ${res.checked} Shiprocket orders (${res.updated} updated)`);
                      load('orders');
                    } catch (err) {
                      notify(err.message, 'error');
                    } finally {
                      setSyncingSr(false);
                    }
                  }}
                >
                  <RefreshCw size={14} /> {syncingSr ? 'Syncing…' : 'Sync Shiprocket'}
                </button>
                {user.role === 'admin' && selectedOrders.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={async () => {
                      if (!window.confirm(`Delete ${selectedOrders.length} selected order(s)? Linked Shiprocket orders will also be cancelled.`)) return;
                      try {
                        const res = await apiRequest('/api/admin/orders/bulk-delete', { method: 'POST', body: { ids: selectedOrders } });
                        notify(`Deleted ${res.deleted} order(s) (${res.shiprocket_cancelled} cancelled in Shiprocket)`);
                        load('orders');
                      } catch (err) {
                        notify(err.message, 'error');
                      }
                    }}
                  >
                    <Trash2 size={14} /> Delete Selected ({selectedOrders.length})
                  </button>
                )}
              </div>
            </div>
            <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {user.role === 'admin' && (
                      <th style={{ width: 38 }}>
                        <input
                          type="checkbox"
                          aria-label="Select all orders"
                          checked={orders.length > 0 && orders.every((o) => selectedOrders.includes(o.id))}
                          onChange={() => toggleSelectAll(orders, selectedOrders, setSelectedOrders)}
                        />
                      </th>
                    )}
                    <th>Order</th><th>Customer</th><th>Total</th><th>Order Status</th><th>Payment</th><th>Shiprocket</th><th>Notes</th><th>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--muted)', padding: 28 }}>No orders yet.</td></tr>
                  ) : orders.map((o) => (
                    <tr key={o.id}>
                      {user.role === 'admin' && (
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select order ${o.order_code}`}
                            checked={selectedOrders.includes(o.id)}
                            onChange={() => toggleSelected(selectedOrders, setSelectedOrders, o.id)}
                          />
                        </td>
                      )}
                      <td>
                        <strong>{o.order_code}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{o.delivery_type}</div>
                        {o.courier_name && (
                          <div style={{ marginTop: 4 }}>
                            <span className="badge badge-teal" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                              {o.courier_name}{Number(o.delivery_charge) > 0 ? ` · ${formatINR(o.delivery_charge)}` : ' · Free'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td>
                        <strong>{o.customer_name}</strong>
                        <div style={{ fontSize: '0.78rem' }}>{o.phone}</div>
                        {o.address && <div style={{ fontSize: '0.74rem', color: 'var(--muted)', maxWidth: 210, marginTop: 2 }}>{o.address}</div>}
                      </td>
                      <td><strong>{formatINR(o.total_amount)}</strong></td>
                      <td>
                        <select
                          className="select"
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          value={o.order_status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value;
                            const res = await apiRequest(`/api/admin/orders/${o.id}`, { method: 'PATCH', body: { order_status: nextStatus } });
                            const note = res.shiprocket?.recreated
                              ? ' & recreated fresh in Shiprocket!'
                              : res.shiprocket?.cancelled
                                ? ' & cancelled in Shiprocket'
                                : res.shiprocket?.error
                                  ? ` (Shiprocket: ${res.shiprocket.error})`
                                  : '';
                            notify(`Order status → ${nextStatus}${note}`);
                            load('orders');
                          }}
                        >
                          {['Pending payment', 'Processing', 'On hold', 'Completed', 'Cancelled', 'Refunded'].map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          value={o.payment_status}
                          onChange={async (e) => {
                            const nextPay = e.target.value;
                            const res = await apiRequest(`/api/admin/orders/${o.id}`, { method: 'PATCH', body: { payment_status: nextPay } });
                            const note = res.shiprocket?.updated
                              ? ' & synced to Shiprocket'
                              : res.shiprocket?.error
                                ? ` (Shiprocket: ${res.shiprocket.error})`
                                : '';
                            notify(`Payment → ${nextPay}${note}`);
                            load('orders');
                          }}
                        >
                          {['Pending', 'Paid', 'Failed', 'Refunded'].map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        {o.shiprocket_order_id ? (
                          <div style={{ fontSize: '0.78rem' }}>
                            <strong style={{ display: 'block', color: 'var(--success)' }}>{o.courier_name || 'Shiprocket'}</strong>
                            <span>AWB: {o.awb_code || o.shiprocket_order_id}</span>
                            {o.tracking_url && (
                              <div><a href={o.tracking_url} target="_blank" rel="noreferrer" style={{ color: 'var(--brand)', textDecoration: 'underline' }}>Track →</a></div>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                            onClick={async () => {
                              try {
                                let payload = {};
                                if (!String(o.address || '').trim()) {
                                  const entered = window.prompt('This order has no shipping address (e.g. Local Pickup). Enter shipping address with 6-digit pincode to ship via Shiprocket:');
                                  if (!entered || !entered.trim()) return;
                                  payload = { address: entered.trim() };
                                }
                                const res = await apiRequest(`/api/admin/orders/${o.id}/shiprocket`, { method: 'POST', body: payload });
                                notify(res.mode === 'demo' ? `Demo Shiprocket AWB: ${res.awb_code}` : `Shiprocket order created!`);
                                load('orders');
                              } catch (err) {
                                notify(err.message, 'error');
                              }
                            }}
                          >
                            Ship Now
                          </button>
                        )}
                      </td>
                      <td>
                        <input className="input" style={{ padding: '5px 8px', fontSize: '0.8rem', minWidth: 140 }} defaultValue={o.internal_notes || ''} placeholder="Internal note" onBlur={async (e) => { await apiRequest(`/api/admin/orders/${o.id}`, { method: 'PATCH', body: { internal_notes: e.target.value } }); }} />
                      </td>
                      <td>
                        {user.role === 'admin' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ padding: '6px 10px' }}
                            title="Delete order (also cancels in Shiprocket)"
                            onClick={async () => {
                              const ok = window.confirm(
                                o.shiprocket_order_id
                                  ? `Delete order ${o.order_code}? It will also be cancelled in Shiprocket.`
                                  : `Delete order ${o.order_code}?`
                              );
                              if (!ok) return;
                              try {
                                const res = await apiRequest(`/api/admin/orders/${o.id}`, { method: 'DELETE' });
                                const srNote = res.shiprocket?.cancelled
                                  ? ' & cancelled in Shiprocket'
                                  : res.shiprocket?.error
                                    ? ` (Shiprocket: ${res.shiprocket.error})`
                                    : '';
                                notify(`Deleted ${o.order_code}${srNote}`);
                                load('orders');
                              } catch (err) {
                                notify(err.message, 'error');
                              }
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {(tab === 'products' || tab === 'inventory') && (
          <>
            <h1 style={{ fontSize: '1.85rem', marginBottom: 18 }}>{tab === 'products' ? 'Products Management' : 'Inventory & Low-Stock Alerts'}</h1>
            {tab === 'products' && (
              <form
                className="card"
                style={{ padding: 20, marginBottom: 20 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/products', { method: 'POST', body: newProd });
                  notify('Product created!');
                  setNewProd({ ...newProd, name: '', price: '', description: '', image: '/images/fancy-store.jpg' });
                  load('products');
                }}
              >
                <div className="form-grid">
                  <div className="form-field"><label>Product Name *</label><input className="input" required placeholder="Product name" value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} /></div>
                  <div className="form-field"><label>Category</label><select className="select" value={newProd.category_id} onChange={(e) => setNewProd({ ...newProd, category_id: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                  <div className="form-field"><label>Price (₹) *</label><input className="input" type="number" required placeholder="Price ₹" value={newProd.price} onChange={(e) => setNewProd({ ...newProd, price: e.target.value })} /></div>
                  <div className="form-field"><label>Stock Qty</label><input className="input" type="number" placeholder="Stock Qty" value={newProd.stock_qty} onChange={(e) => setNewProd({ ...newProd, stock_qty: e.target.value })} /></div>
                  <div className="form-field"><label>Low Stock Threshold</label><input className="input" type="number" placeholder="Low Stock Threshold" value={newProd.low_stock_threshold} onChange={(e) => setNewProd({ ...newProd, low_stock_threshold: e.target.value })} /></div>
                  <div className="form-field"><label>Description</label><input className="input" placeholder="Short product description" value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} /></div>
                  <div className="form-field">
                    <label>Upload Product Image (JPG, PNG, WebP)</label>
                    <input
                      className="input"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.gif"
                      onChange={(e) => handleProdImageUpload(e.target.files?.[0], (path) => setNewProd((p) => ({ ...p, image: path })))}
                    />
                    {uploadingImg && <span style={{ fontSize: '0.78rem', color: 'var(--brand)' }}>Uploading image...</span>}
                  </div>
                  <div className="form-field">
                    <label>Or Image URL / Preview</label>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <input className="input" placeholder="/images/fancy-store.jpg" value={newProd.image} onChange={(e) => setNewProd({ ...newProd, image: e.target.value })} />
                      {newProd.image && (
                        <img src={newProd.image} alt="Preview" style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }} />
                      )}
                    </div>
                  </div>
                  <div className="form-field full"><button type="submit" className="btn btn-primary btn-sm" disabled={uploadingImg}><Plus size={14} /> Add Product</button></div>
                </div>
              </form>
            )}

            {editingProd && (
              <form
                className="card"
                style={{ padding: 22, marginBottom: 20, border: '2px solid var(--brand)' }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest(`/api/admin/products/${editingProd.id}`, {
                    method: 'PUT',
                    body: {
                      name: editingProd.name,
                      category_id: editingProd.category_id,
                      price: Number(editingProd.price),
                      compare_price: editingProd.compare_price === '' || editingProd.compare_price === null ? null : Number(editingProd.compare_price),
                      stock_qty: Number(editingProd.stock_qty),
                      low_stock_threshold: Number(editingProd.low_stock_threshold),
                      stock_status: editingProd.stock_status,
                      turnaround: editingProd.turnaround || '',
                      short_description: editingProd.short_description || '',
                      description: editingProd.description || '',
                      image: editingProd.image || '',
                      active: Boolean(editingProd.active),
                    },
                  });
                  notify(`Updated "${editingProd.name}"!`);
                  setEditingProd(null);
                  load(tab);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Edit Product / Inventory Item</h3>
                  <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setEditingProd(null)} aria-label="Close edit"><X size={16} /></button>
                </div>
                <div className="form-grid">
                  <div className="form-field"><label>Product Name *</label><input className="input" required value={editingProd.name} onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })} /></div>
                  <div className="form-field"><label>Category</label><select className="select" value={editingProd.category_id} onChange={(e) => setEditingProd({ ...editingProd, category_id: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                  <div className="form-field"><label>Price (₹) *</label><input className="input" type="number" required value={editingProd.price} onChange={(e) => setEditingProd({ ...editingProd, price: e.target.value })} /></div>
                  <div className="form-field"><label>Compare / MRP Price (₹)</label><input className="input" type="number" value={editingProd.compare_price ?? ''} onChange={(e) => setEditingProd({ ...editingProd, compare_price: e.target.value })} /></div>
                  <div className="form-field"><label>Stock Qty</label><input className="input" type="number" value={editingProd.stock_qty} onChange={(e) => setEditingProd({ ...editingProd, stock_qty: e.target.value })} /></div>
                  <div className="form-field"><label>Low Stock Threshold</label><input className="input" type="number" value={editingProd.low_stock_threshold} onChange={(e) => setEditingProd({ ...editingProd, low_stock_threshold: e.target.value })} /></div>
                  <div className="form-field">
                    <label>Stock Status</label>
                    <select className="select" value={editingProd.stock_status} onChange={(e) => setEditingProd({ ...editingProd, stock_status: e.target.value })}>
                      {['In Stock', 'Low Stock', 'Out of Stock', 'Made to Order'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-field"><label>Turnaround / Delivery Time</label><input className="input" placeholder="e.g. 2 working days" value={editingProd.turnaround || ''} onChange={(e) => setEditingProd({ ...editingProd, turnaround: e.target.value })} /></div>
                  <div className="form-field full"><label>Short Description</label><input className="input" value={editingProd.short_description || ''} onChange={(e) => setEditingProd({ ...editingProd, short_description: e.target.value })} /></div>
                  <div className="form-field full"><label>Full Description</label><textarea className="textarea" style={{ minHeight: 74 }} value={editingProd.description || ''} onChange={(e) => setEditingProd({ ...editingProd, description: e.target.value })} /></div>
                  <div className="form-field">
                    <label>Upload New Image</label>
                    <input
                      className="input"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.gif"
                      onChange={(e) => handleProdImageUpload(e.target.files?.[0], (path) => setEditingProd((ep) => ({ ...ep, image: path })))}
                    />
                  </div>
                  <div className="form-field">
                    <label>Image URL / Preview</label>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <input className="input" value={editingProd.image || ''} onChange={(e) => setEditingProd({ ...editingProd, image: e.target.value })} />
                      {editingProd.image && <img src={editingProd.image} alt="Preview" style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }} />}
                    </div>
                  </div>
                  <div className="form-field full">
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" checked={Boolean(editingProd.active)} onChange={(e) => setEditingProd({ ...editingProd, active: e.target.checked })} />
                      Active (visible to customers in Shop)
                    </label>
                  </div>
                  <div className="form-field full" style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={uploadingImg}>Save All Changes</button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingProd(null)}>Cancel</button>
                  </div>
                </div>
              </form>
            )}

            {user.role === 'admin' && selectedProducts.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={async () => {
                    if (!window.confirm(`Delete ${selectedProducts.length} selected product(s)? This cannot be undone.`)) return;
                    try {
                      const res = await apiRequest('/api/admin/products/bulk-delete', { method: 'POST', body: { ids: selectedProducts } });
                      notify(`Deleted ${res.deleted} product(s)`);
                      load(tab);
                    } catch (err) {
                      notify(err.message, 'error');
                    }
                  }}
                >
                  <Trash2 size={14} /> Delete Selected ({selectedProducts.length})
                </button>
              </div>
            )}

            <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {user.role === 'admin' && (
                      <th style={{ width: 38 }}>
                        <input
                          type="checkbox"
                          aria-label="Select all products"
                          checked={products.length > 0 && products.filter((p) => productCatFilter === 'all' || p.category_slug === productCatFilter).every((p) => selectedProducts.includes(p.id))}
                          onChange={() => toggleSelectAll(products.filter((p) => productCatFilter === 'all' || p.category_slug === productCatFilter), selectedProducts, setSelectedProducts)}
                        />
                      </th>
                    )}
                    <th>Image</th><th>Product</th><th>Price</th><th>Stock Qty</th><th>Low Threshold</th><th>Status</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.filter((p) => productCatFilter === 'all' || p.category_slug === productCatFilter).map((p) => {
                    const draft = getRowDraft(p);
                    const isDirty = Boolean(rowDrafts[p.id]) && (
                      Number(draft.price) !== Number(p.price) ||
                      Number(draft.stock_qty) !== Number(p.stock_qty) ||
                      Number(draft.low_stock_threshold) !== Number(p.low_stock_threshold) ||
                      draft.stock_status !== p.stock_status
                    );
                    const isSaving = savingRowId === p.id;
                    return (
                    <tr key={p.id}>
                      {user.role === 'admin' && (
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${p.name}`}
                            checked={selectedProducts.includes(p.id)}
                            onChange={() => toggleSelected(selectedProducts, setSelectedProducts, p.id)}
                          />
                        </td>
                      )}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <img src={p.image} alt={p.name} style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }} />
                          <label className="btn btn-outline btn-sm" style={{ padding: '4px 8px', fontSize: '0.72rem', cursor: 'pointer' }}>
                            Change
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.gif"
                              style={{ display: 'none' }}
                              onChange={(e) => handleProdImageUpload(e.target.files?.[0], async (path) => {
                                await apiRequest(`/api/admin/products/${p.id}`, { method: 'PUT', body: { image: path } });
                                notify('Product image updated!');
                                load(tab);
                              })}
                            />
                          </label>
                        </div>
                      </td>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{p.category_name}{p.active === false ? ' · Hidden' : ''}</div>
                      </td>
                      <td>
                        <input
                          className="input"
                          type="number"
                          style={{ width: 96, padding: '6px 8px' }}
                          value={draft.price}
                          onChange={(e) => updateRowDraft(p, 'price', e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') saveRowChanges(p); }}
                        />
                      </td>
                      <td>
                        <input
                          className="input"
                          type="number"
                          style={{ width: 82, padding: '6px 8px' }}
                          value={draft.stock_qty}
                          onChange={(e) => updateRowDraft(p, 'stock_qty', e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') saveRowChanges(p); }}
                        />
                      </td>
                      <td>
                        <input
                          className="input"
                          type="number"
                          style={{ width: 78, padding: '6px 8px' }}
                          value={draft.low_stock_threshold}
                          onChange={(e) => updateRowDraft(p, 'low_stock_threshold', e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') saveRowChanges(p); }}
                        />
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ padding: '6px 8px', fontSize: '0.8rem', minWidth: 122 }}
                          value={draft.stock_status}
                          onChange={(e) => updateRowDraft(p, 'stock_status', e.target.value)}
                        >
                          {['In Stock', 'Low Stock', 'Out of Stock', 'Made to Order'].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <button
                            type="button"
                            className={`btn btn-sm ${isDirty ? 'btn-primary' : 'btn-outline'}`}
                            style={{ padding: '6px 12px', opacity: isDirty || isSaving ? 1 : 0.7 }}
                            disabled={isSaving}
                            onClick={() => saveRowChanges(p)}
                          >
                            {isSaving ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '6px 10px' }}
                            onClick={() => setEditingProd({ ...p })}
                            title="Edit all details"
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          {user.role === 'admin' && (
                            <button type="button" className="btn btn-danger btn-sm" onClick={async () => { await apiRequest(`/api/admin/products/${p.id}`, { method: 'DELETE' }); load(tab); }}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'enquiries' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <h1 style={{ fontSize: '1.85rem', margin: 0 }}>Enquiries &amp; Makeup Bookings</h1>
              {user.role === 'admin' && selectedEnquiries.length > 0 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={async () => {
                    if (!window.confirm(`Delete ${selectedEnquiries.length} selected enquiry(ies)?`)) return;
                    try {
                      const res = await apiRequest('/api/admin/enquiries/bulk-delete', { method: 'POST', body: { ids: selectedEnquiries } });
                      notify(`Deleted ${res.deleted} enquiry(ies)`);
                      load('enquiries');
                    } catch (err) {
                      notify(err.message, 'error');
                    }
                  }}
                >
                  <Trash2 size={14} /> Delete Selected ({selectedEnquiries.length})
                </button>
              )}
            </div>
            <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {user.role === 'admin' && (
                      <th style={{ width: 38 }}>
                        <input
                          type="checkbox"
                          aria-label="Select all enquiries"
                          checked={enquiries.length > 0 && enquiries.every((e) => selectedEnquiries.includes(e.id))}
                          onChange={() => toggleSelectAll(enquiries, selectedEnquiries, setSelectedEnquiries)}
                        />
                      </th>
                    )}
                    <th>Ref</th><th>Customer</th><th>Category</th><th>Details</th><th>Status</th><th>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {enquiries.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: 28 }}>No enquiries yet.</td></tr>
                  ) : enquiries.map((e) => (
                    <tr key={e.id}>
                      {user.role === 'admin' && (
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${e.enquiry_code}`}
                            checked={selectedEnquiries.includes(e.id)}
                            onChange={() => toggleSelected(selectedEnquiries, setSelectedEnquiries, e.id)}
                          />
                        </td>
                      )}
                      <td><strong>{e.enquiry_code}</strong></td>
                      <td><strong>{e.customer_name}</strong><div>{e.phone}</div></td>
                      <td><span className="badge badge-teal">{e.category}</span></td>
                      <td>{e.event_date && <div>Date: {e.event_date} {e.preferred_time}</div>}{e.venue && <div>Venue: {e.venue}</div>}<div style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>{e.message}</div></td>
                      <td>
                        <select className="select" style={{ padding: '5px 8px', fontSize: '0.82rem' }} value={e.status} onChange={async (ev) => { await apiRequest(`/api/admin/enquiries/${e.id}`, { method: 'PATCH', body: { status: ev.target.value } }); notify('Updated'); load('enquiries'); }}>
                          {['New', 'Contacted', 'Confirmed', 'Quoted', 'Closed'].map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        {user.role === 'admin' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ padding: '6px 10px' }}
                            onClick={async () => {
                              if (!window.confirm(`Delete enquiry ${e.enquiry_code}?`)) return;
                              await apiRequest(`/api/admin/enquiries/${e.id}`, { method: 'DELETE' });
                              notify(`Deleted ${e.enquiry_code}`);
                              load('enquiries');
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'customers' && (
          <>
            <h1 style={{ fontSize: '1.85rem', marginBottom: 18 }}>Customers (Registered &amp; Guest)</h1>
            <div className="grid grid-2">
              <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
                <div style={{ padding: '12px 16px', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>Registered Accounts</div>
                <table className="data-table"><thead><tr><th>Name</th><th>Orders</th><th>Spent</th></tr></thead><tbody>{customers.registered.map((c) => <tr key={c.id}><td><strong>{c.name}</strong><div style={{ fontSize: '0.78rem' }}>{c.email}</div></td><td>{c.order_count}</td><td>{formatINR(c.total_spent)}</td></tr>)}</tbody></table>
              </div>
              <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
                <div style={{ padding: '12px 16px', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>Guest Customers</div>
                <table className="data-table"><thead><tr><th>Name</th><th>Phone</th><th>Spent</th></tr></thead><tbody>{customers.guests.map((g, i) => <tr key={i}><td><strong>{g.name}</strong></td><td>{g.phone}</td><td>{formatINR(g.total_spent)}</td></tr>)}</tbody></table>
              </div>
            </div>
          </>
        )}

        {tab === 'payments' && (
          <>
            <h1 style={{ fontSize: '1.85rem', marginBottom: 18 }}>Payments &amp; Transactions</h1>
            <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Order</th><th>Customer</th><th>Gateway</th><th>Payment ID</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>{payments.map((p) => <tr key={p.id}><td><strong>{p.order_code}</strong></td><td>{p.customer_name}</td><td>{p.gateway}</td><td>{p.gateway_payment_id || '—'}</td><td>{formatINR(p.amount)}</td><td><span className={`badge ${p.status === 'Paid' ? 'badge-success' : 'badge-gold'}`}>{p.status}</span></td></tr>)}</tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'staff' && user.role === 'admin' && (
          <>
            <h1 style={{ fontSize: '1.85rem', marginBottom: 18 }}>Staff Access &amp; Activity Logs</h1>
            <form className="card" style={{ padding: 20, marginBottom: 20 }} onSubmit={async (e) => { e.preventDefault(); await apiRequest('/api/admin/staff', { method: 'POST', body: newStaff }); notify('Staff created!'); setNewStaff({ name: '', email: '', password: '', role: 'staff' }); load('staff'); }}>
              <div className="form-grid">
                <input className="input" required placeholder="Name" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} />
                <input className="input" type="email" required placeholder="Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} />
                <PasswordInput required minLength={6} placeholder="Password" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} />
                <select className="select" value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}><option value="staff">Staff (Limited)</option><option value="admin">Admin</option></select>
                <div className="form-field full"><button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Add Account</button></div>
              </div>
            </form>
            <div className="grid grid-2">
              <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>{staff.map((s) => <tr key={s.id}><td><strong>{s.name}</strong></td><td>{s.email}</td><td><span className="badge badge-teal">{s.role}</span></td></tr>)}</tbody></table></div>
              <div className="chip-row" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`chip ${productCatFilter === 'all' ? 'active' : ''}`}
                onClick={() => setProductCatFilter('all')}
              >
                All ({products.length})
              </button>
              {categories.map((c) => {
                const count = products.filter((p) => String(p.category_id) === String(c.id) || p.category_slug === c.slug).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip ${productCatFilter === c.slug ? 'active' : ''}`}
                    onClick={() => setProductCatFilter(c.slug)}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="table-wrap"><table className="data-table"><thead><tr><th>Actor</th><th>Action</th><th>Details</th></tr></thead><tbody>{logs.slice(0, 12).map((l) => <tr key={l.id}><td>{l.actor_name}</td><td><strong>{l.action}</strong></td><td>{l.details}</td></tr>)}</tbody></table></div>
            </div>
          </>
        )}

        {tab === 'settings' && user.role === 'admin' && (
          <>
            <h1 style={{ fontSize: '1.85rem', marginBottom: 18 }}>Shop Settings</h1>
            <form className="card" style={{ padding: 26 }} onSubmit={async (e) => { e.preventDefault(); await apiRequest('/api/admin/settings', { method: 'PUT', body: siteSettings }); await refreshSettings(); notify('Settings saved!'); }}>
              <div className="form-grid">
                {[['shop_name', 'Shop Name'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp Digits'], ['email', 'Email'], ['delivery_charge', 'Delivery Charge (₹)'], ['free_delivery_above', 'Free Delivery Above (₹)'], ['hours', 'Opening Hours'], ['offer_banner', 'Top Offer Banner']].map(([k, lbl]) => (
                  <div key={k} className="form-field"><label>{lbl}</label><input className="input" value={siteSettings[k] || ''} onChange={(e) => setSiteSettings({ ...siteSettings, [k]: e.target.value })} /></div>
                ))}
                <div className="form-field full"><label>Address</label><input className="input" value={siteSettings.address || ''} onChange={(e) => setSiteSettings({ ...siteSettings, address: e.target.value })} /></div>
                <div className="form-field full">
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '10px 14px', borderRadius: 10, background: 'var(--canvas)', border: '1px solid var(--border)' }}>
                    <input
                      type="checkbox"
                      checked={String(siteSettings.auto_shiprocket ?? 'true') === 'true'}
                      onChange={(e) => setSiteSettings({ ...siteSettings, auto_shiprocket: e.target.checked ? 'true' : 'false' })}
                    />
                    <span>
                      <strong>Auto-Send Delivery Orders to Shiprocket</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 400 }}>
                        Automatically creates a Shiprocket shipment as soon as a Delivery order is placed/paid.
                      </div>
                    </span>
                  </label>
                </div>
                <div className="form-field full"><button type="submit" className="btn btn-primary btn-sm">Save Changes</button></div>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
