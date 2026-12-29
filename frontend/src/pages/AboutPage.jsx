import React from 'react';
import { Link } from 'react-router-dom';
import { Award, HeartHandshake, MapPin, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Reveal, StaggerContainer, StaggerItem } from '../components/MotionPrimitives';

export default function AboutPage() {
  const { settings } = useApp();
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Reveal>
            <span className="eyebrow">About Our Shop</span>
            <h1>Quality Craftsmanship &amp; Personal Service</h1>
            <p>Serving families, couples, students, and businesses across {settings.city} with printing, framing, albums, gifts, and bridal makeup.</p>
          </Reveal>
        </div>
      </section>

      <section className="section section-white">
        <div className="container split-grid">
          <Reveal><div className="split-image"><img src="/images/hero-studio.jpg" alt="Studio showcase" /></div></Reveal>
          <Reveal delay={0.12}>
            <span className="eyebrow">Our Story</span>
            <h2 className="section-title">One Trusted Destination for Every Milestone</h2>
            <p style={{ color: 'var(--muted)' }}>
              {settings.shop_name} brings together six essential creative departments under one roof — modern printing services, bold flex &amp; banner boards, heirloom wedding album designing, bespoke photo framing, curated fancy gifts, and traditional South Indian bridal makeup artistry.
            </p>
            <p style={{ color: 'var(--muted)' }}>
              Every custom order goes through careful proof review before production, and our new online ordering platform makes it effortless to upload files, apply offers, pay via Razorpay, and track your order from Design Received to Delivered.
            </p>
            <Link to="/shop" className="btn btn-primary">Explore Our Shop <ArrowRight size={16} /></Link>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <StaggerContainer className="grid grid-3" stagger={0.1}>
            {[
              [Award, 'Verified Quality', 'Sharp colour calibration, sturdy mounting, and pre-print file checks on every order.'],
              [HeartHandshake, 'Friendly Support', 'Direct WhatsApp guidance at ' + settings.phone + ' for sizing, materials & urgent timelines.'],
              [MapPin, 'Pickup & Local Delivery', 'Convenient Trichy Sirugambur store pickup, local delivery, and on-venue bridal makeup service.'],
            ].map(([Icon, t, d]) => (
              <StaggerItem key={t}>
                <div className="card" style={{ padding: 28, height: '100%' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--brand-tint)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}><Icon size={24} /></div>
                  <h3>{t}</h3>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>{d}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>
    </>
  );
}
