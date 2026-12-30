import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  Tag,
  ArrowLeft,
  MessageCircle,
  Mail,
  Truck,
  Store,
  Banknote,
  Lock,
  MapPin,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatINR, buildWhatsAppUrl } from '../lib/api';
import OrderSuccessOverlay from '../components/OrderSuccessOverlay';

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
  const [placing, setPlacing] = useState(false);
  const [overlayOrder, setOverlayOrder] = useState(null);
  const [paying, setPaying] = useState(false);
  const [order, setOrder] = useState(null);
  const [paymentMeta, setPaymentMeta] = useState({ paymentId: '', receiptEmailSent: false });
  const [err, setErr] = useState('');
  const [rzpReady, setRzpReady] = useState(false);
  const [rateLoading, setRateLoading] = useState(false);
  const [rateInfo, setRateInfo] = useState(null);
  const [rateErr, setRateErr] = useState('');
  const [selectedCourierId, setSelectedCourierId] = useState(null);

  useEffect(() => {
    apiRequest('/api/health').then((h) => setRzpReady(Boolean(h?.razorpay_configured))).catch(() => {});
  }, []);

  const totalItemQty = cart.reduce((s, i) => s + Number(i.quantity || 1), 0);

  // Live Shiprocket rate fetch whenever customer enters a valid 6-digit pincode
  useEffect(() => {
    const cleanPin = String(form.pincode || '').replace(/\D/g, '');
    if (form.delivery_type !== 'Delivery' || cleanPin.length !== 6) {
      setRateInfo(null);
      setRateErr('');
      setSelectedCourierId(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setRateLoading(true);
      setRateErr('');
      try {
        const res = await apiRequest('/api/shipping/rate', {
          method: 'POST',
          body: {
            pincode: cleanPin,
            item_count: totalItemQty || 1,
            cod: form.payment_method === 'cod',
          },
        });
        if (cancelled) return;
        setRateInfo(res);
        if (res.recommended) setSelectedCourierId(res.recommended.courier_company_id);
        else setSelectedCourierId(null);
      } catch (e) {
        if (!cancelled) {
          setRateInfo(null);
          setRateErr(e.message);
        }
      } finally {
        if (!cancelled) setRateLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.pincode, form.delivery_type, form.payment_method, totalItemQty]);

  const activeCourier = rateInfo?.couriers?.find((c) => c.courier_company_id === selectedCourierId) || rateInfo?.recommended || null;
  const freeAbove = Number(settings.free_delivery_above || 999);
  const flatFee = Number(settings.delivery_charge || 60);
  const deliveryCharge = form.delivery_type !== 'Delivery' || cartSubtotal >= freeAbove
    ? 0
    : activeCourier?.rate
      ? Number(activeCourier.rate)
      : flatFee;
  const total = Math.max(0, cartSubtotal + deliveryCharge - discount);
  const autoShipEnabled = String(settings.auto_shiprocket ?? 'true') === 'true';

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
    setPlacing(true);
    try {
      const fullAddress = form.address.trim()
        ? [form.address.trim(), form.city.trim(), form.state.trim()].filter(Boolean).join(', ') + (form.pincode.trim() ? ` - ${form.pincode.trim()}` : '')
        : '';

      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          ...form,
          address: fullAddress,
          pincode: form.pincode,
          courier_company_id: selectedCourierId,
          estimated_delivery: activeCourier?.etd || '',
          coupon_code: appliedCoupon || '',
          items: cart.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            customisation: i.customisation,
            attachment_path: i.attachment_path,
          })),
        },
      });

      setOverlayOrder(res.order);
      notify(`Order ${res.order.order_code} placed!`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setPlacing(false);
    }
  }

  async function payRazorpay() {
    if (!order) return;
    setErr('');
    setPaying(true);
    try {
      const pay = await apiRequest('/api/payments/razorpay/create-order', { method: 'POST', body: { order_code: order.order_code } });
      if (pay.mode === 'demo') {
        const v = await apiRequest('/api/payments/razorpay/verify', {
          method: 'POST',
          body: { order_code: order.order_code, razorpay_order_id: pay.gateway_order_id, mode: 'demo' },
        });
        setOrder((p) => ({ ...(v.order || p), payment_status: v.payment_status, order_status: v.order_status }));
        setPaymentMeta({ paymentId: v.payment_id || '', receiptEmailSent: Boolean(v.receipt_email_sent) });
        notify('Payment verified! Receipt details ready.');
        return;
      }
      await new Promise((res, rej) => {
        if (window.Razorpay) return res();
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = res;
        s.onerror = () => rej(new Error('Razorpay script failed to load'));
        document.body.appendChild(s);
      });
      new window.Razorpay({
        key: pay.key_id,
        amount: pay.amount,
        currency: pay.currency,
        name: settings.shop_name,
        order_id: pay.gateway_order_id,
        prefill: { name: form.customer_name, contact: form.phone, email: form.email },
        handler: async (resp) => {
          const v = await apiRequest('/api/payments/razorpay/verify', {
            method: 'POST',
            body: { order_code: order.order_code, ...resp },
          });
          setOrder((p) => ({ ...(v.order || p), payment_status: v.payment_status, order_status: v.order_status }));
          setPaymentMeta({ paymentId: v.payment_id || resp.razorpay_payment_id || '', receiptEmailSent: Boolean(v.receipt_email_sent) });
          notify('Payment verified! Receipt sent.');
        },
        theme: { color: '#0c3d43' },
      }).open();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setPaying(false);
    }
  }

  function buildReceiptText(ord) {
    return [
      `*AK Mukil Digital Studio — Payment & Order Receipt*`,
      `Order ID: ${ord.order_code}`,
      `Customer: ${ord.customer_name || form.customer_name}`,
      `Phone: ${ord.phone || form.phone}`,
      ord.email ? `Email: ${ord.email}` : null,
      `Payment Status: ${ord.payment_status}`,
      paymentMeta.paymentId ? `Payment ID: ${paymentMeta.paymentId}` : null,
      `Payment Method: ${ord.payment_method === 'cod' ? 'Cash on Delivery / Pickup' : 'Online (Razorpay)'}`,
      `Subtotal: ₹${ord.subtotal}`,
      `Delivery: ₹${ord.delivery_charge || 0}`,
      ord.discount ? `Discount: -₹${ord.discount}` : null,
      `*Total Paid/Payable: ₹${ord.total_amount}*`,
      `Delivery Type: ${ord.delivery_type}`,
      ord.address ? `Address: ${ord.address}` : null,
      ord.awb_code ? `Courier: ${ord.courier_name || 'Shiprocket'} | AWB: ${ord.awb_code}` : null,
      ord.tracking_url ? `Track Courier: ${ord.tracking_url}` : null,
      ``,
      `*Items:*`,
      ...(ord.items || []).map((it) => `• ${it.item_name} × ${it.quantity} = ₹${Number(it.unit_price) * Number(it.quantity)}`),
      ``,
      `Track Order: ${window.location.origin}/track-order`,
      `Support: +91 73057 38603 | ${settings.email}`,
    ].filter((x) => x !== null).join('\n');
  }

  const customerWaPhone = String(order?.phone || form.phone || '').replace(/\D/g, '');
  const customerWaHref = customerWaPhone.length >= 10
    ? buildWhatsAppUrl(`91${customerWaPhone.slice(-10)}`, buildReceiptText(order || {}))
    : buildWhatsAppUrl(settings.whatsapp, buildReceiptText(order || {}));

  const currentStep = order ? 3 : 1;

  return (
    <>
      <OrderSuccessOverlay
        visible={Boolean(overlayOrder)}
        orderCode={overlayOrder?.order_code}
        totalAmount={overlayOrder?.total_amount}
        onComplete={() => {
          if (overlayOrder) {
            setOrder(overlayOrder);
            setOverlayOrder(null);
            clearCart();
          }
        }}
      />
      {/* MODERN LIGHT STEPPER HEADER */}
      <section className="checkout-hero">
        <div className="container">
          <Link to="/shop" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0, marginBottom: 8 }}>
            <ArrowLeft size={15} /> Back to Shop
          </Link>
          <h1 style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.55rem)', margin: 0 }}>
            Order Summary &amp; Secure Payment
          </h1>
          <p style={{ color: 'var(--muted)', margin: '6px 0 0', fontSize: '0.96rem' }}>
            Fast, encrypted checkout with instant Email &amp; WhatsApp receipts and optional auto-Shiprocket dispatch.
          </p>

          <div className="checkout-steps">
            <span className={`checkout-step ${currentStep === 1 ? 'active' : 'done'}`}>
              {currentStep > 1 ? <CheckCircle2 size={15} /> : '1'} Details &amp; Shipping
            </span>
            <span className={`checkout-step ${currentStep === 3 && order?.payment_status !== 'Paid' ? 'active' : currentStep === 3 ? 'done' : ''}`}>
              {order?.payment_status === 'Paid' ? <CheckCircle2 size={15} /> : '2'} Secure Payment
            </span>
            <span className={`checkout-step ${order?.payment_status === 'Paid' ? 'done' : ''}`}>
              3 Receipt &amp; Tracking
            </span>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          {order ? (
            /* STEP 3: REDESIGNED CONFIRMATION & RECEIPT CARD */
            <motion.div
              className="checkout-panel"
              style={{ maxWidth: 720, margin: '0 auto', padding: 38 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    background: 'var(--success-bg)',
                    color: 'var(--success)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14,
                  }}
                >
                  <CheckCircle2 size={38} />
                </div>
                <h2 style={{ fontSize: '1.9rem', marginBottom: 6 }}>
                  {order.payment_status === 'Paid' ? 'Payment Successful & Order Confirmed!' : 'Order Placed Successfully!'}
                </h2>
                <p style={{ color: 'var(--muted)', margin: 0 }}>
                  Order ID: <strong style={{ color: 'var(--brand-deep)' }}>{order.order_code}</strong> · Total:{' '}
                  <strong style={{ color: 'var(--brand-deep)' }}>{formatINR(order.total_amount)}</strong>
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                  <span className="badge badge-teal">Order: {order.order_status}</span>
                  <span className="badge badge-gold">Stage: {order.production_stage}</span>
                  <span className={`badge ${order.payment_status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>
                    Payment: {order.payment_status}
                  </span>
                </div>
              </div>

              {/* Order breakdown receipt box */}
              <div style={{ background: 'var(--canvas)', border: '1px solid var(--border)', borderRadius: 16, padding: 18, marginBottom: 18 }}>
                {(order.items || []).map((it, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', paddingBottom: 8, marginBottom: 8, borderBottom: '1px dashed var(--border)' }}>
                    <span><strong>{it.item_name}</strong> × {it.quantity}</span>
                    <strong>{formatINR(Number(it.unit_price) * Number(it.quantity))}</strong>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--muted)' }}>
                  <span>Delivery ({order.delivery_type})</span>
                  <span>{Number(order.delivery_charge) === 0 ? 'Free' : formatINR(order.delivery_charge)}</span>
                </div>
                {Number(order.discount) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--success)', marginTop: 4 }}>
                    <span>Coupon Discount</span>
                    <span>-{formatINR(order.discount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.08rem', fontWeight: 800, color: 'var(--brand-deep)', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <span>Total Amount</span>
                  <span>{formatINR(order.total_amount)}</span>
                </div>
                {order.address && (
                  <div style={{ marginTop: 10, fontSize: '0.82rem', color: 'var(--muted)', display: 'flex', gap: 6 }}>
                    <MapPin size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{order.address}</span>
                  </div>
                )}
              </div>

              {order.payment_status === 'Paid' && (
                <div className="alert alert-success" style={{ fontSize: '0.85rem', display: 'flex', gap: 10, alignItems: 'center' }}>
                  <Mail size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>Payment Receipt Ready</strong>
                    <div>
                      {paymentMeta.paymentId && <>Payment ID: <code>{paymentMeta.paymentId}</code> · </>}
                      {paymentMeta.receiptEmailSent
                        ? `Full payment receipt emailed to ${order.email}.`
                        : `Send or save your complete receipt to WhatsApp using the buttons below.`}
                    </div>
                  </div>
                </div>
              )}

              {order.shiprocket_order_id && (
                <div className="alert alert-info" style={{ fontSize: '0.85rem', display: 'flex', gap: 10, alignItems: 'center' }}>
                  <Truck size={18} style={{ flexShrink: 0 }} />
                  <div>
                    <strong>Auto-Sent to Shiprocket!</strong>
                    <div>
                      Courier: <strong>{order.courier_name || 'Shiprocket'}</strong> · AWB:{' '}
                      <strong>{order.awb_code || order.shiprocket_order_id}</strong>
                      {order.tracking_url && (
                        <> · <a href={order.tracking_url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline', fontWeight: 700 }}>Track →</a></>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {order.payment_method === 'razorpay' && order.payment_status !== 'Paid' && (
                <div className={`alert ${rzpReady ? 'alert-success' : 'alert-info'}`} style={{ fontSize: '0.84rem' }}>
                  {rzpReady ? (
                    <><strong>Razorpay Connected:</strong> Click Pay below to complete your payment securely via UPI, Card, or Netbanking.</>
                  ) : (
                    <><strong>Demo Verification Mode:</strong> Add Razorpay keys in <code>backend/.env</code> for live checkout.</>
                  )}
                </div>
              )}

              {err && <div className="alert alert-error">{err}</div>}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 22 }}>
                {order.payment_method === 'razorpay' && order.payment_status !== 'Paid' && (
                  <button type="button" className="btn btn-gold" onClick={payRazorpay} disabled={paying}>
                    <CreditCard size={17} /> {paying ? 'Opening Razorpay...' : `Pay ${formatINR(order.total_amount)} Now`}
                  </button>
                )}
                <a href={customerWaHref} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                  <MessageCircle size={17} /> Send Receipt to My WhatsApp
                </a>
                <a
                  href={buildWhatsAppUrl(settings.whatsapp, buildReceiptText(order))}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline"
                >
                  <MessageCircle size={16} /> Share to Studio WhatsApp
                </a>
                <Link to="/track-order" className="btn btn-primary">Track Order</Link>
              </div>
            </motion.div>
          ) : cart.length === 0 ? (
            <div className="checkout-panel" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: 52 }}>
              <ShoppingBag size={44} style={{ opacity: 0.3, margin: '0 auto 12px' }} />
              <h2>Your Cart is Empty</h2>
              <p style={{ color: 'var(--muted)' }}>Add frames, prints, albums, or fancy gifts to continue checkout.</p>
              <Link to="/shop" className="btn btn-primary"><ArrowLeft size={16} /> Browse Shop</Link>
            </div>
          ) : (
            /* STEP 1 & 2: REDESIGNED 2-COLUMN CHECKOUT */
            <form onSubmit={placeOrder} className="checkout-layout">
              <div style={{ display: 'grid', gap: 22 }}>
                {/* Panel 1: Customer Contact */}
                <div className="checkout-panel">
                  <div className="checkout-section-head">
                    <span className="checkout-num">01</span>
                    <div>
                      <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Customer Details</h2>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>We’ll send your payment receipt to your Email &amp; WhatsApp.</span>
                    </div>
                  </div>
                  {err && <div className="alert alert-error">{err}</div>}
                  <div className="form-grid">
                    <div className="form-field">
                      <label>Full Name *</label>
                      <input className="input" required placeholder="Enter your full name" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
                    </div>
                    <div className="form-field">
                      <label>Phone / WhatsApp *</label>
                      <input className="input" required placeholder="10-digit mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </div>
                    <div className="form-field full">
                      <label>Email Address (for Payment Receipt)</label>
                      <input className="input" type="email" placeholder="you@gmail.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </div>
                  </div>
                </div>

                {/* Panel 2: Fulfillment & Shipping Address */}
                <div className="checkout-panel">
                  <div className="checkout-section-head">
                    <span className="checkout-num">02</span>
                    <div>
                      <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Delivery Method &amp; Address</h2>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {autoShipEnabled ? 'Delivery orders auto-sync with Shiprocket courier.' : 'Choose delivery, pickup, or venue service.'}
                      </span>
                    </div>
                  </div>

                  <div className="option-cards">
                    {[
                      {
                        id: 'Delivery',
                        title: 'Home Delivery',
                        sub: cartSubtotal >= freeAbove
                          ? 'Free Shipping'
                          : rateLoading
                            ? 'Checking live rate…'
                            : activeCourier
                              ? `${formatINR(activeCourier.rate)} · ${activeCourier.courier_name}`
                              : 'Enter pincode for live rate',
                        Icon: Truck,
                      },
                      { id: 'Local Pickup', title: 'Store Pickup', sub: 'Free · Sirugambur Studio', Icon: Store },
                    ].map(({ id, title, sub, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        className={`option-card ${form.delivery_type === id ? 'active' : ''}`}
                        onClick={() => setForm({ ...form, delivery_type: id })}
                      >
                        <Icon size={20} color={form.delivery_type === id ? '#0c3d43' : '#526164'} />
                        <strong>{title}</strong>
                        <span>{sub}</span>
                      </button>
                    ))}
                  </div>

                  <div className="form-grid">
                    <div className="form-field full">
                      <label>
                        {form.delivery_type === 'Delivery'
                          ? 'Shipping Address (Door No, Street, Landmark) *'
                          : 'Address (Optional for Local Pickup)'}
                      </label>
                      <textarea
                        className="textarea"
                        style={{ minHeight: 82 }}
                        required={form.delivery_type !== 'Local Pickup'}
                        placeholder="e.g. No. 12, Main Road, Near Bus Stop, Sirugambur"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label>City {form.delivery_type === 'Delivery' ? '*' : ''}</label>
                      <input className="input" required={form.delivery_type === 'Delivery'} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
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
                      {form.delivery_type === 'Delivery' && rateLoading && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--brand)' }}>Checking live Shiprocket rate…</span>
                      )}
                      {form.delivery_type === 'Delivery' && !rateLoading && rateErr && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--danger)' }}>{rateErr}</span>
                      )}
                      {form.delivery_type === 'Delivery' && !rateLoading && rateInfo && !rateInfo.serviceable && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--danger)' }}>{rateInfo.message || 'Not serviceable for this pincode.'}</span>
                      )}
                      {form.delivery_type === 'Delivery' && !rateLoading && activeCourier && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--success)', fontWeight: 600 }}>
                          Live rate: {formatINR(activeCourier.rate)} via {activeCourier.courier_name} (Est. {activeCourier.etd})
                        </span>
                      )}
                    </div>
                    {form.delivery_type === 'Delivery' && rateInfo?.couriers?.length > 1 && (
                      <div className="form-field full">
                        <label>Choose Courier (Live Shiprocket Rates · {rateInfo.weight_kg} kg est.)</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
                          {rateInfo.couriers.map((c, idx) => (
                            <button
                              key={c.courier_company_id}
                              type="button"
                              className={`option-card ${selectedCourierId === c.courier_company_id ? 'active' : ''}`}
                              style={{ padding: 11 }}
                              onClick={() => setSelectedCourierId(c.courier_company_id)}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                <strong style={{ margin: 0, fontSize: '0.84rem' }}>{formatINR(c.rate)}</strong>
                                {idx === 0 && <span className="badge badge-success" style={{ fontSize: '0.62rem', padding: '2px 7px' }}>Cheapest</span>}
                              </div>
                              <strong style={{ marginTop: 4, fontSize: '0.82rem' }}>{c.courier_name}</strong>
                              <span>Est. {c.etd}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="form-field">
                      <label>State</label>
                      <input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                    </div>
                    <div className="form-field">
                      <label>Order Notes</label>
                      <input className="input" placeholder="Gift wrap / special instruction" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                    </div>
                  </div>
                </div>

                {/* Panel 3: Payment Method */}
                <div className="checkout-panel">
                  <div className="checkout-section-head">
                    <span className="checkout-num">03</span>
                    <div>
                      <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Payment Method</h2>
                      <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>All prices verified server-side before checkout.</span>
                    </div>
                  </div>
                  <div className="payment-cards">
                    <button
                      type="button"
                      className={`option-card ${form.payment_method === 'razorpay' ? 'active' : ''}`}
                      onClick={() => setForm({ ...form, payment_method: 'razorpay' })}
                    >
                      <CreditCard size={20} color="#0c3d43" />
                      <strong>Online (Razorpay)</strong>
                      <span>UPI, GPay, PhonePe, Cards</span>
                    </button>
                    <button
                      type="button"
                      className={`option-card ${form.payment_method === 'cod' ? 'active' : ''}`}
                      onClick={() => setForm({ ...form, payment_method: 'cod' })}
                    >
                      <Banknote size={20} color="#0c3d43" />
                      <strong>Cash on Delivery / Pickup</strong>
                      <span>Pay when you receive</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sticky Right Summary Column */}
              <div className="checkout-panel summary-sticky">
                <h2 style={{ fontSize: '1.35rem', marginBottom: 4 }}>Order Summary</h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{cart.length} item(s) in your bag</span>

                <div style={{ marginTop: 14 }}>
                  {cart.map((i, idx) => (
                    <div key={idx} className="summary-item">
                      <img src={i.image} alt={i.name} />
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.88rem', color: 'var(--brand-deep)', lineHeight: 1.25 }}>{i.name}</strong>
                        <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>Qty: {i.quantity}</span>
                      </div>
                      <strong style={{ fontSize: '0.9rem' }}>{formatINR(i.price * i.quantity)}</strong>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div style={{ display: 'flex', gap: 8, margin: '18px 0' }}>
                  <input className="input" placeholder="Coupon (WELCOME10)" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
                  <button type="button" className="btn btn-outline btn-sm" onClick={applyCoupon}><Tag size={14} /> Apply</button>
                </div>

                {/* Totals */}
                <div style={{ display: 'grid', gap: 8, fontSize: '0.92rem', marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--muted)' }}>Subtotal</span>
                    <span>{formatINR(cartSubtotal)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--muted)' }}>
                      Shipping{activeCourier && form.delivery_type === 'Delivery' && cartSubtotal < freeAbove ? ` (${activeCourier.courier_name})` : ''}
                    </span>
                    <span style={{ color: deliveryCharge === 0 ? 'var(--success)' : 'inherit', fontWeight: deliveryCharge === 0 ? 700 : 600 }}>
                      {form.delivery_type === 'Delivery' && cartSubtotal < freeAbove && !activeCourier && String(form.pincode || '').length < 6
                        ? 'Enter pincode'
                        : rateLoading
                          ? 'Checking…'
                          : deliveryCharge === 0
                            ? 'Free'
                            : formatINR(deliveryCharge)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)', fontWeight: 600 }}>
                      <span>Coupon ({appliedCoupon})</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.22rem', color: 'var(--brand-deep)', borderTop: '2px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
                    <span>Total</span>
                    <span>{formatINR(total)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '16px 24px', fontSize: '1rem' }}
                  disabled={placing}
                >
                  <Truck size={18} />
                  {placing ? 'Placing Your Order…' : `Place Order · ${formatINR(total)}`}
                </button>

                {form.delivery_type === 'Delivery' && autoShipEnabled && (
                  <div style={{ marginTop: 12, fontSize: '0.76rem', color: 'var(--brand)', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <Truck size={14} /> Auto-dispatched to Shiprocket upon confirmation
                  </div>
                )}

                <div className="trust-strip">
                  <div><Lock size={14} style={{ margin: '0 auto 3px', display: 'block', color: 'var(--brand)' }} />SSL Secure</div>
                  <div><ShieldCheck size={14} style={{ margin: '0 auto 3px', display: 'block', color: 'var(--success)' }} />Verified Pricing</div>
                  <div><Mail size={14} style={{ margin: '0 auto 3px', display: 'block', color: 'var(--accent-deep)' }} />Instant Receipt</div>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
