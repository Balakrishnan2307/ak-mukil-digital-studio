import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Upload, ShoppingBag, Clock, CheckCircle2, Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatINR } from '../lib/api';
import { Reveal } from '../components/MotionPrimitives';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addToCart, notify } = useApp();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [option, setOption] = useState('');
  const [custom, setCustom] = useState({
    size: '', paper: '', dimensions: '', orientation: 'Portrait', cover_type: '',
    required_date: '', event_date: '', preferred_time: '', venue: '', notes: '',
  });
  const [attachment, setAttachment] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    apiRequest(`/api/products/${slug}`)
      .then((p) => {
        setProduct(p);
        setOption(p.options?.[0] || '');
      })
      .catch(() => setProduct(null));
  }, [slug]);

  async function handleFileUpload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiRequest('/api/uploads', { method: 'POST', body: fd });
      setAttachment(res.file_path);
      notify(`Uploaded: ${res.original_name}`);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  if (!product) {
    return (
      <div className="container section" style={{ textAlign: 'center' }}>
        <p style={{ color: 'var(--muted)' }}>Loading product details...</p>
        <Link to="/shop" className="btn btn-outline btn-sm"><ArrowLeft size={15} /> Back to Shop</Link>
      </div>
    );
  }

  const fields = product.custom_fields || [];
  const isBooking = product.item_type === 'booking';

  function handleAdd() {
    const cleanCustom = { ...(option ? { option } : {}) };
    Object.entries(custom).forEach(([k, v]) => { if (v) cleanCustom[k] = v; });
    addToCart(product, qty, cleanCustom, attachment);
  }

  return (
    <section className="section section-white">
      <div className="container">
        <Link to="/shop" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>
          <ArrowLeft size={15} /> Back to Shop
        </Link>

        <div className="split-grid" style={{ alignItems: 'start' }}>
          <Reveal>
            <div className="split-image" style={{ aspectRatio: '4 / 3' }}>
              <img src={product.image} alt={product.name} />
            </div>
            {product.details_prompt && (
              <div className="alert alert-info" style={{ marginTop: 18, fontSize: '0.84rem' }}>
                <strong>Required Details:</strong> {product.details_prompt}
              </div>
            )}
          </Reveal>

          <Reveal delay={0.12}>
            <span className="badge badge-gold" style={{ marginBottom: 10 }}>{product.category_name}</span>
            <h1 style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.7rem)' }}>{product.name}</h1>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, margin: '12px 0 18px' }}>
              <strong style={{ fontSize: '1.8rem', color: 'var(--brand-deep)' }}>{formatINR(product.price)}</strong>
              {product.compare_price && <span style={{ textDecoration: 'line-through', color: 'var(--muted)' }}>{formatINR(product.compare_price)}</span>}
              <span className={`badge ${product.stock_status === 'In Stock' ? 'badge-success' : 'badge-teal'}`}>{product.stock_status}</span>
            </div>
            <p style={{ color: 'var(--muted)' }}>{product.description}</p>
            {product.turnaround && (
              <p style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', fontWeight: 600, color: 'var(--brand)' }}>
                <Clock size={15} /> Estimated Turnaround: {product.turnaround}
              </p>
            )}

            <div className="card" style={{ padding: 22, marginTop: 20, background: 'var(--canvas)' }}>
              <div className="form-grid">
                {product.options?.length > 0 && (
                  <div className="form-field full">
                    <label>Select Option / Package</label>
                    <select className="select" value={option} onChange={(e) => setOption(e.target.value)}>
                      {product.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                )}

                {fields.includes('dimensions') && (
                  <div className="form-field"><label>Width × Height (ft)</label><input className="input" placeholder="e.g. 6 × 4 ft" value={custom.dimensions} onChange={(e) => setCustom({ ...custom, dimensions: e.target.value })} /></div>
                )}
                {fields.includes('size') && (
                  <div className="form-field"><label>Custom Size</label><input className="input" placeholder="e.g. Standard / A4 / A5" value={custom.size} onChange={(e) => setCustom({ ...custom, size: e.target.value })} /></div>
                )}
                {fields.includes('paper') && (
                  <div className="form-field"><label>Paper / Material</label><input className="input" placeholder="e.g. 350 GSM Matte" value={custom.paper} onChange={(e) => setCustom({ ...custom, paper: e.target.value })} /></div>
                )}
                {fields.includes('orientation') && (
                  <div className="form-field">
                    <label>Orientation</label>
                    <select className="select" value={custom.orientation} onChange={(e) => setCustom({ ...custom, orientation: e.target.value })}>
                      <option>Portrait</option><option>Landscape</option><option>Square</option>
                    </select>
                  </div>
                )}
                {fields.includes('cover_type') && (
                  <div className="form-field"><label>Cover Type</label><input className="input" placeholder="Velvet / Leatherette / Acrylic" value={custom.cover_type} onChange={(e) => setCustom({ ...custom, cover_type: e.target.value })} /></div>
                )}
                {fields.includes('required_date') && (
                  <div className="form-field"><label>Required / Delivery Date</label><input className="input" type="date" value={custom.required_date} onChange={(e) => setCustom({ ...custom, required_date: e.target.value })} /></div>
                )}
                {fields.includes('event_date') && (
                  <div className="form-field"><label>Event Date</label><input className="input" type="date" value={custom.event_date} onChange={(e) => setCustom({ ...custom, event_date: e.target.value })} /></div>
                )}
                {fields.includes('preferred_time') && (
                  <div className="form-field"><label>Preferred Time</label><input className="input" placeholder="e.g. 6:00 AM" value={custom.preferred_time} onChange={(e) => setCustom({ ...custom, preferred_time: e.target.value })} /></div>
                )}
                {fields.includes('venue') && (
                  <div className="form-field full"><label>Event Venue / Location</label><input className="input" placeholder="Hall name & area in Trichy Sirugambur" value={custom.venue} onChange={(e) => setCustom({ ...custom, venue: e.target.value })} /></div>
                )}
                {fields.includes('upload') && (
                  <div className="form-field full">
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Upload size={14} /> Upload Design File / Photo (JPG, PNG, PDF — max 10 MB)
                    </label>
                    <input className="input" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => handleFileUpload(e.target.files?.[0])} />
                    {uploading && <span style={{ fontSize: '0.8rem', color: 'var(--brand)' }}>Uploading file...</span>}
                    {attachment && <span style={{ fontSize: '0.8rem', color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: 5 }}><CheckCircle2 size={14} /> File attached securely</span>}
                  </div>
                )}
                <div className="form-field full">
                  <label>Customization Notes</label>
                  <textarea className="textarea" style={{ minHeight: 74 }} placeholder="Any special text, dedication, or instructions..." value={custom.notes} onChange={(e) => setCustom({ ...custom, notes: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                <input className="input" type="number" min={1} max={99} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} style={{ width: 90 }} />
                <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={product.stock_status === 'Out of Stock'} onClick={handleAdd}>
                  {isBooking ? <Calendar size={17} /> : <ShoppingBag size={17} />}
                  {isBooking ? 'Book Appointment / Add to Cart' : 'Add to Cart'}
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
