import React from 'react';
import { Reveal, StaggerContainer, StaggerItem } from '../components/MotionPrimitives';

const POLICIES = [
  ['Privacy Policy', 'We collect only the customer contact details, address, and uploaded design/photo files required to fulfill your order or bridal appointment. We never sell or share customer data.'],
  ['Terms & Conditions', 'Custom printing, flex banners, photo frames, and wedding albums enter production only after customer confirmation of specifications, spellings, and pricing.'],
  ['Shipping / Delivery Policy', 'Free local pickup is available from our Trichy Sirugambur studio. Local delivery charges are shown transparently before payment. Service-at-venue applies to bridal makeup bookings.'],
  ['Cancellation / Refund Policy', 'Standard non-customized items may be cancelled before dispatch. Custom printed items, frames, and albums are made to order and cannot be refunded once production begins.'],
];

export default function PoliciesPage() {
  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Reveal><span className="eyebrow">Policies</span><h1>Store Policies &amp; Customer Terms</h1><p>Clear policies for privacy, terms, delivery/pickup, cancellations, and refunds.</p></Reveal>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <StaggerContainer className="grid grid-2" stagger={0.08}>
            {POLICIES.map(([t, d]) => (
              <StaggerItem key={t}>
                <div className="card" style={{ padding: 28, height: '100%' }}>
                  <h2 style={{ fontSize: '1.35rem', marginBottom: 10 }}>{t}</h2>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.94rem' }}>{d}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>
    </>
  );
}
