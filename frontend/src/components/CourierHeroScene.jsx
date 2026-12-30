import React, { useEffect, useState } from 'react';
import { PackageCheck, UserCheck, Truck, Home } from 'lucide-react';

const MILESTONES = [
  { icon: PackageCheck, title: 'ORDER PLACED', desc: 'Instant order confirmation & studio packing.' },
  { icon: UserCheck, title: 'COURIER PICKUP', desc: 'Courier man collects & scans your parcel.' },
  { icon: Truck, title: 'LORRY SHIPPED', desc: 'Fast highway transit with live Shiprocket tracking.' },
  { icon: Home, title: 'DELIVERED!', desc: 'Safe doorstep delivery across Tamil Nadu.' },
];

export default function CourierHeroScene() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % MILESTONES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="freight-split-section" aria-label="Order to Delivery Showcase">
      {/* TOP HALF: White Sky + Giant Watermark + Driving Lorry & Courier */}
      <div className="freight-sky">
        <div className="freight-watermark" aria-hidden="true">AK EXPRESS</div>

        <div className={`freight-vehicle-track stage-${step}`} aria-hidden="true">
          {/* Courier Man */}
          <svg width="34" height="40" viewBox="0 0 64 72" fill="none" className="courier-slim-man">
            <circle cx="32" cy="14" r="9" fill="#FDE68A" />
            <path d="M22 12 C22 6 42 6 42 12 Z" fill="#D97706" />
            <rect x="21" y="24" width="22" height="22" rx="6" fill="#0F766E" />
            <rect x="40" y="26" width="16" height="14" rx="2.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
            <rect x="24" y="46" width="6" height="18" rx="3" fill="#1E293B" />
            <rect x="34" y="46" width="6" height="18" rx="3" fill="#1E293B" />
          </svg>

          {/* Sleek Delivery Lorry */}
          <svg width="118" height="54" viewBox="0 0 130 68" fill="none" className={step === 2 ? 'lorry-driving' : ''}>
            <rect x="6" y="12" width="78" height="40" rx="4" fill="#0f766e" stroke="#064e3b" strokeWidth="2" />
            <text x="45" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="sans-serif">AK EXPRESS</text>
            <path d="M84 20 H110 L122 33 V52 H84 V20 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
            <path d="M90 24 H107 L115 33 H90 V24 Z" fill="#e0f2fe" />
            <circle cx="28" cy="54" r="8" fill="#111827" stroke="#e5e7eb" strokeWidth="2.5" />
            <circle cx="64" cy="54" r="8" fill="#111827" stroke="#e5e7eb" strokeWidth="2.5" />
            <circle cx="106" cy="54" r="8" fill="#111827" stroke="#e5e7eb" strokeWidth="2.5" />
          </svg>
        </div>
      </div>

      {/* BOTTOM HALF: Deep Charcoal Road + Bold Headline + 4 Milestones */}
      <div className="freight-road">
        <div className="container freight-road-inner">
          <div className="freight-headline">
            <h2>
              EVERYTHING YOUR<br />
              <span>ORDER NEEDS.</span>
            </h2>
          </div>

          <div className="freight-milestones">
            {MILESTONES.map((m, idx) => {
              const Icon = m.icon;
              const isActive = idx === step;
              return (
                <button
                  key={m.title}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`freight-milestone ${isActive ? 'is-active' : ''}`}
                >
                  <div className="freight-milestone-icon">
                    <Icon size={18} />
                  </div>
                  <h3>{m.title}</h3>
                  <p>{m.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
