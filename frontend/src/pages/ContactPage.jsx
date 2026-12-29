import React, { useState } from 'react';
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildWhatsAppUrl } from '../lib/api';
import { Reveal } from '../components/MotionPrimitives';

export default function ContactPage() {
  const { settings, notify } = useApp();
  const [form, setForm] = useState({ customer_name: '', phone: '', email: '', category: 'General', event_date: '', preferred_time: '', venue: '', message: '' });
  const [file, setFile] = useState(null);
  const [doneCode, setDoneCode] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('attachment', file);
      const res = await apiRequest('/api/enquiries', { method: 'POST', body: fd });
      setDoneCode(res.enquiry_code);
      notify('Enquiry sent!');
      setForm({ customer_name: '', phone: '', email: '', category: 'General', event_date: '', preferred_time: '', venue: '', message: '' });
      setFile(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Reveal>
            <span className="eyebrow">Contact Us</span>
            <h1>Get in Touch With Our Studio</h1>
            <p>Reach out for custom printing quotes, bulk orders, album designs, or wedding makeup slot availability.</p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container split-grid" style={{ alignItems: 'start' }}>
          <Reveal style={{ display: 'grid', gap: 18 }}>
            <div className="card" style={{ padding: 28 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: 18 }}>Studio Contact Details</h2>
              <div style={{ display: 'grid', gap: 16 }}>
                <div style={{ display: 'flex', gap: 12 }}><MapPin size={20} color="#0c3d43" /><div><strong>Address</strong><div style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>{settings.address}</div></div></div>
                <div style={{ display: 'flex', gap: 12 }}><Phone size={20} color="#0c3d43" /><div><strong>Phone / WhatsApp</strong><div><a href={`tel:${settings.phone}`} style={{ color: 'var(--muted)' }}>{settings.phone}</a></div></div></div>
                <div style={{ display: 'flex', gap: 12 }}><Mail size={20} color="#0c3d43" /><div><strong>Email</strong><div><a href={`mailto:${settings.email}`} style={{ color: 'var(--muted)' }}>{settings.email}</a></div></div></div>
                <div style={{ display: 'flex', gap: 12 }}><Clock size={20} color="#0c3d43" /><div><strong>Hours</strong><div style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>{settings.hours}</div></div></div>
              </div>
              <a href={buildWhatsAppUrl(settings.whatsapp)} target="_blank" rel="noreferrer" className="btn btn-whatsapp" style={{ marginTop: 22 }}><MessageCircle size={17} /> WhatsApp Studio</a>
            </div>
            <div className="card" style={{ overflow: 'hidden' }}>
              <iframe title="Studio Map" src={`https://maps.google.com/maps?q=${encodeURIComponent(settings.maps_query || 'Sirugambur, Trichy, Tamil Nadu')}&t=&z=14&ie=UTF8&iwloc=&output=embed`} style={{ width: '100%', height: 240, border: 0 }} loading="lazy" />
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <form onSubmit={handleSubmit} className="card" style={{ padding: 30 }}>
              <span className="eyebrow">Enquiry / Appointment</span>
              <h2 style={{ fontSize: '1.7rem', marginBottom: 12 }}>Send Custom Requirement</h2>
              {doneCode && <div className="alert alert-success">Submitted! Reference ID: <strong>{doneCode}</strong>.</div>}
              <div className="form-grid">
                <div className="form-field"><label>Name *</label><input className="input" required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
                <div className="form-field"><label>Phone *</label><input className="input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="form-field"><label>Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-field">
                  <label>Category</label>
                  <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option>General</option><option>Printing Services</option><option>Flex &amp; Banner</option>
                    <option>Wedding Makeup</option><option>Photo Frames</option><option>Album Designing</option><option>Fancy Store</option>
                  </select>
                </div>
                {form.category === 'Wedding Makeup' && (
                  <>
                    <div className="form-field"><label>Event Date</label><input className="input" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></div>
                    <div className="form-field"><label>Preferred Time</label><input className="input" placeholder="e.g. 6:00 AM" value={form.preferred_time} onChange={(e) => setForm({ ...form, preferred_time: e.target.value })} /></div>
                    <div className="form-field full"><label>Venue</label><input className="input" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></div>
                  </>
                )}
                <div className="form-field full"><label>Requirement / Message *</label><textarea className="textarea" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
                <div className="form-field full"><label>Attach Design / Photo (optional)</label><input className="input" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} /></div>
                <div className="form-field full"><button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Sending...' : 'Submit Enquiry'}</button></div>
              </div>
            </form>
          </Reveal>
        </div>
      </section>
    </>
  );
}
