import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, CreditCard, Tag, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatINR } from '../lib/api';

export default function CheckoutPage() {
  const { cart, cartSubtotal, clearCart, settings, user, notify } = useApp();
  const [form, setForm] = useState({
    customer_name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    delivery_type: 'Delivery',
    address: user?.address || '',
    city: 'Tiruchirappalli',
    state: 'Tamil Nadu',
    pincode: '',
    notes: '',
    payment_method: 'razorpay',
  });
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  const [rzpReady, setRzpReady] = useState(false);

  useEffect(() => {
    apiRequest('/api/health').then((h) => setRzpReady(Boolean(h?.razorpay_configured))).catch(() => {});
  }, []);

  const deliveryCharge = form.delivery_type === 'Delivery' && cartSubtotal < Number(settings.free_delivery_above || 999) ? Number(settings.delivery_charge || 60) : 0;
  const total = Math.max(0, cartSubtotal + deliveryCharge - discount);

  async function applyCoupon() {
    setErr('');
    try {
      const res = await apiRequest('/api/coupons/validate', { method: 'POST', body: { code: couponInput, subtotal: cartSubtotal } });
      setAppliedCoupon(res.code);
      setDiscount(res.discount);
      notify(`Coupon ${res.code} applied (-${formatINR(res.discount)})`);
    } catch (e) {
      setAppliedCoupon(null);
      setDiscount(0);
      setErr(e.message);
    }
  }

  async function placeOrder(e) {
    e.preventDefault();
    setErr('');
    setSubmitting(true);
    try {
      const fullAddress = form.address.trim()
        ? [form.address.trim(), form.city.trim(), form.state.trim()].filter(Boolean).join(', ') + (form.pincode.trim() ? ` - ${form.pincode.trim()}` : '')
        : '';
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          ...form,
          address: fullAddress,
          coupon_code: appliedCoupon || '',
          items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity, customisation: i.customisation, attachment_path: i.attachment_path })),
        },
      });
      setOrder(res.order);
      clearCart();
      notify(`Order ${res.order.order_code} created!`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function payRazorpay() {
    if (!order) return;
    setErr('');
    setSubmitting(true);
    try {
      const pay = await apiRequest('/api/payments/razorpay/create-order', { method: 'POST', body: { order_code: order.order_code } });
      if (pay.mode === 'demo') {
        const v = await apiRequest('/api/payments/razorpay/verify', { method: 'POST', body: { order_code: order.order_code, razorpay_order_id: pay.gateway_order_id, mode: 'demo' } });
        setOrder((p) => ({ ...p, payment_status: v.payment_status, order_status: v.order_status }));
        notify('Demo Razorpay payment verified on server!');
        return;
      }
      await new Promise((res, rej) => {
        if (window.Razorpay) return res();
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = res; s.onerror = () => rej(new Error('Razorpay script failed to load'));
        document.body.appendChild(s);
      });
      new window.Razorpay({
        key: pay.key_id, amount: pay.amount, currency: pay.currency, name: settings.shop_name,
        order_id: pay.gateway_order_id, prefill: { name: form.customer_name, contact: form.phone, email: form.email },
        handler: async (resp) => {
          const v = await apiRequest('/api/payments/razorpay/verify', { method: 'POST', body: { order_code: order.order_code, ...resp } });
          setOrder((p) => ({ ...p, payment_status: v.payment_status, order_status: v.order_status }));
          notify('Payment verified!');
        },
        theme: { color: '#0c3d43' },
      }).open();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="page-banner"><div className="container"><span className="eyebrow">Checkout</span><h1>Order Summary &amp; Secure Payment</h1><p>Delivery, Local Pickup, or Service-at-Venue with coupon codes and Razorpay verification.</p></div></section>
      <section className="section">
        <div className="container" style={{ maxWidth: 980 }}>
          {order ? (
            <div className="card" style={{ padding: 36, textAlign: 'center' }}>
              <CheckCircle2 size={48} color="#166a45" style={{ margin: '0 auto 12px' }} />
              <h2>{order.payment_status === 'Paid' ? 'Order Confirmed & Paid!' : 'Order Placed Successfully!'}</h2>
              <p style={{ color: 'var(--muted)' }}>Order ID: <strong>{order.order_code}</strong> · Total: <strong>{formatINR(order.total_amount)}</strong></p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
                <span className="badge badge-teal">Status: {order.order_status}</span>
                <span className="badge badge-gold">Stage: {order.production_stage}</span>
                <span className={`badge ${order.payment_status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>Payment: {order.payment_status}</span>
              </div>
              {order.payment_method === 'razorpay' && order.payment_status !== 'Paid' && (
                <div className={`alert ${rzpReady ? 'alert-success' : 'alert-info'}`} style={{ maxWidth: 560, margin: '0 auto 18px', fontSize: '0.84rem', textAlign: 'left' }}>
                  {rzpReady ? (
                    <><strong>Razorpay Connected:</strong> Clicking Pay opens the official Razorpay Checkout and verifies the signature securely on the server.</>
                  ) : (
                    <><strong>Safe Demo Mode Active:</strong> Add <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> in <code>backend/.env</code> and restart the server to launch live Razorpay Checkout.</>
                  )}
                </div>
              )}
              {err && <div className="alert alert-error">{err}</div>}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                {order.payment_method === 'razorpay' && order.payment_status !== 'Paid' && (
                  <button type="button" className="btn btn-gold" onClick={payRazorpay} disabled={submitting}>
                    <CreditCard size={17} /> {submitting ? 'Processing...' : `Pay ${formatINR(order.total_amount)} (Razorpay)`}
                  </button>
                )}
                <Link to="/track-order" className="btn btn-primary">Track Order</Link>
                <Link to="/shop" className="btn btn-outline">Continue Shopping</Link>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="card" style={{ padding: 52, textAlign: 'center' }}>
              <h2>Your Cart is Empty</h2>
              <Link to="/shop" className="btn btn-primary" style={{ marginTop: 10 }}><ArrowLeft size={16} /> Back to Shop</Link>
            </div>
          ) : (
            <div className="split-grid" style={{ alignItems: 'start' }}>
              <form onSubmit={placeOrder} className="card" style={{ padding: 28 }}>
                <h2 style={{ fontSize: '1.45rem', marginBottom: 16 }}>Customer &amp; Fulfillment Details</h2>
                {err && <div className="alert alert-error">{err}</div>}
                <div className="form-grid">
                  <div className="form-field"><label>Full Name *</label><input className="input" required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
                  <div className="form-field"><label>Phone / WhatsApp *</label><input className="input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                  <div className="form-field full"><label>Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                  <div className="form-field full">
                    <label>Delivery / Service Option</label>
                    <select className="select" value={form.delivery_type} onChange={(e) => setForm({ ...form, delivery_type: e.target.value })}>
                      <option value="Delivery">Home / Shop Delivery (Courier via Shiprocket)</option>
                      <option value="Local Pickup">Local Pickup — Free (Trichy Sirugambur Studio)</option>
                      <option value="Service at Venue">Service at Venue (Makeup Bookings)</option>
                    </select>
                  </div>
                  <div className="form-field full">
                    <label>
                      {form.delivery_type === 'Service at Venue' ? 'Venue Address *' : form.delivery_type === 'Delivery' ? 'Shipping Address (Door No, Street, Landmark) *' : 'Address (Optional for Local Pickup)'}
                    </label>
                    <textarea
                      className="textarea"
                      required={form.delivery_type !== 'Local Pickup'}
                      placeholder="e.g. No. 12, Main Road, Near Bus Stop, Sirugambur"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>City {form.delivery_type === 'Delivery' ? '*' : ''}</label>
                    <input
                      className="input"
                      required={form.delivery_type === 'Delivery'}
                      placeholder="e.g. Tiruchirappalli"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Pincode (6 digits) {form.delivery_type === 'Delivery' ? '*' : ''}</label>
                    <input
                      className="input"
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      required={form.delivery_type === 'Delivery'}
                      placeholder="e.g. 621213"
                      value={form.pincode}
                      onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    />
                  </div>
                  <div className="form-field full">
                    <label>State</label>
                    <input
                      className="input"
                      placeholder="Tamil Nadu"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                    />
                  </div>
                  <div className="form-field full">
                    <label>Payment Method</label>
                    <select className="select" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
                      <option value="razorpay">Online Payment — Razorpay (UPI / Cards / Netbanking)</option>
                      <option value="cod">Pay at Pickup / Cash on Delivery</option>
                    </select>
                  </div>
                  <div className="form-field full"><label>Order Notes</label><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
                  <div className="form-field full"><button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>{submitting ? 'Placing Order...' : `Place Order · ${formatINR(total)}`}</button></div>
                </div>
              </form>

              <div className="card" style={{ padding: 26 }}>
                <h2 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Order Summary</h2>
                {cart.map((i, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 10 }}>
                    <span><strong>{i.name}</strong> × {i.quantity}</span>
                    <span>{formatINR(i.price * i.quantity)}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 8, margin: '18px 0', paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <input className="input" placeholder="Coupon (try WELCOME10)" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
                  <button type="button" className="btn btn-outline btn-sm" onClick={applyCoupon}><Tag size={14} /> Apply</button>
                </div>
                <div style={{ display: 'grid', gap: 7, fontSize: '0.92rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)' }}>Subtotal</span><span>{formatINR(cartSubtotal)}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)' }}>Delivery</span><span>{deliveryCharge === 0 ? 'Free' : formatINR(deliveryCharge)}</span></div>
                  {discount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}><span>Coupon ({appliedCoupon})</span><span>-{formatINR(discount)}</span></div>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.16rem', borderTop: '1px solid var(--border)', paddingTop: 10 }}><span>Total</span><span>{formatINR(total)}</span></div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, fontSize: '0.8rem', color: 'var(--muted)' }}>
                  <ShieldCheck size={16} color="#166a45" /> Amounts &amp; coupons verified on server. Never stores card details.
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
