import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Package, Calendar, Clock, Truck } from 'lucide-react';
import { apiRequest, formatINR } from '../lib/api';

const STAGES = ['Design Received', 'Design Approved', 'In Production', 'Ready', 'Delivered'];

function formatOrderDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
}

function getFallbackDelivery(iso, deliveryType) {
  if (deliveryType === 'Local Pickup') return 'Ready in 1–2 working days (Store Pickup)';
  if (!iso) return '3–5 working days';
  const d = new Date(new Date(iso).getTime() + 4 * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

export default function TrackOrderPage() {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');

  async function lookup(e) {
    e.preventDefault();
    setErr('');
    setResult(null);
    try {
      setResult(await apiRequest(`/api/orders/track?code=${encodeURIComponent(code.trim())}&phone=${encodeURIComponent(phone.trim())}`));
    } catch (e2) {
      setErr(e2.message);
    }
  }

  const activeIdx = result ? STAGES.indexOf(result.order.production_stage) : -1;

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <span className="eyebrow">Order Progress</span>
          <h1>Track Custom Printing &amp; Shop Orders</h1>
          <p>Live progress from Design Received → Design Approved → In Production → Ready → Delivered.</p>
        </div>
      </section>
      <section className="section">
        <div className="container" style={{ maxWidth: 800 }}>
          <form onSubmit={lookup} className="card" style={{ padding: 26, marginBottom: 22 }}>
            <div className="form-grid">
              <div className="form-field"><label>Order ID *</label><input className="input" required placeholder="e.g. ORD-2026-1001" value={code} onChange={(e) => setCode(e.target.value)} /></div>
              <div className="form-field"><label>Phone Number *</label><input className="input" required placeholder="Last 6+ digits (try 11223)" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div className="form-field full"><button type="submit" className="btn btn-primary"><Search size={16} /> Track Status</button></div>
            </div>
          </form>
          {err && <div className="alert alert-error">{err}</div>}
          {result && (
            <motion.div className="card" style={{ padding: 28 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
                <div>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}><Package size={20} /> {result.order.order_code}</h3>
                  <span style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>{result.order.customer_name} · {result.order.delivery_type}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="badge badge-teal">{result.order.order_status}</span>
                  <span className={`badge ${result.order.payment_status === 'Paid' ? 'badge-success' : 'badge-gold'}`}>{result.order.payment_status}</span>
                </div>
              </div>

              {/* Order Date/Time & Expected Delivery Date */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 22 }}>
                <div style={{ background: 'var(--canvas)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={13} /> ORDERED DATE &amp; TIME
                  </div>
                  <strong style={{ display: 'block', fontSize: '0.94rem', color: 'var(--brand-deep)', marginTop: 4 }}>
                    {formatOrderDateTime(result.order.created_at)}
                  </strong>
                </div>
                <div style={{ background: 'var(--canvas)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={13} /> EXPECTED DELIVERY
                  </div>
                  <strong style={{ display: 'block', fontSize: '0.94rem', color: 'var(--success)', marginTop: 4 }}>
                    {result.order.estimated_delivery || getFallbackDelivery(result.order.created_at, result.order.delivery_type)}
                  </strong>
                </div>
                {result.order.courier_name && (
                  <div style={{ background: 'var(--canvas)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Truck size={13} /> COURIER PARTNER
                    </div>
                    <strong style={{ display: 'block', fontSize: '0.94rem', color: 'var(--brand-deep)', marginTop: 4 }}>
                      {result.order.courier_name}
                    </strong>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 24 }}>
                {STAGES.map((stage, i) => (
                  <div key={stage} style={{ textAlign: 'center' }}>
                    <div style={{ height: 9, borderRadius: 99, background: '#e7e0d4', overflow: 'hidden', marginBottom: 8 }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: i <= activeIdx ? '100%' : '0%' }}
                        transition={{ duration: 0.6, delay: i * 0.12 }}
                        style={{ height: '100%', background: 'var(--brand)' }}
                      />
                    </div>
                    <span style={{ fontSize: '0.74rem', fontWeight: i <= activeIdx ? 700 : 500, color: i <= activeIdx ? 'var(--brand-deep)' : 'var(--muted)' }}>{stage}</span>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                {result.order.awb_code && (
                  <div className="alert alert-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <strong>Courier: {result.order.courier_name || 'Shiprocket'}</strong>
                      <div style={{ fontSize: '0.84rem' }}>AWB / Tracking ID: <strong>{result.order.awb_code}</strong></div>
                    </div>
                    {result.order.tracking_url && (
                      <a href={result.order.tracking_url} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                        Live Courier Track →
                      </a>
                    )}
                  </div>
                )}
                {result.items.map((it) => (
                  <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', marginBottom: 6 }}>
                    <span>{it.item_name} × {it.quantity}</span>
                    <strong>{formatINR(it.unit_price * it.quantity)}</strong>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 8, fontWeight: 700 }}>
                  <span>Total</span><span>{formatINR(result.order.total_amount)}</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>
    </>
  );
}
