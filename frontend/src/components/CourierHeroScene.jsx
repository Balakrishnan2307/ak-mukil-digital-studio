import React, { useEffect, useState } from 'react';
import { Store, Home, CheckCircle2 } from 'lucide-react';

const STEPS = [
  { label: '1. Order Placed', badge: '#f59e0b', progress: '10%' },
  { label: '2. Courier Pickup', badge: '#0ea5e9', progress: '36%' },
  { label: '3. Lorry Shipped', badge: '#10b981', progress: '70%' },
  { label: '4. Delivered!', badge: '#22c55e', progress: '100%' },
];

export default function CourierHeroScene() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % STEPS.length);
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="courier-story-strip" aria-label="Order to Delivery Animation">
      {/* Left: AK Studio Shop */}
      <div className={`courier-story-node courier-story-shop ${step === 0 ? 'is-active-node' : ''}`}>
        <Store size={18} />
        <span>AK Studio</span>
      </div>

      {/* Road & Moving Lorry + Courier Man */}
      <div className="courier-story-road-wrap">
        <div className="courier-story-road" aria-hidden="true" />
        <div
          className="courier-story-progress"
          style={{ width: STEPS[step].progress, background: STEPS[step].badge }}
          aria-hidden="true"
        />

        {/* Parcel at Shop (step 0) */}
        <div className={`courier-story-parcel ${step === 0 ? 'is-visible' : ''}`} aria-hidden="true">
          📦
        </div>

        {/* Courier Man + Lorry moving across stages */}
        <div className={`courier-story-vehicle stage-${step}`} aria-hidden="true">
          {step === 2 && (
            <div className="courier-speed-lines">
              <span />
              <span />
            </div>
          )}

          <svg width="26" height="30" viewBox="0 0 64 72" fill="none" className="courier-slim-man">
            <circle cx="32" cy="14" r="9" fill="#FDE68A" />
            <path d="M22 12 C22 6 42 6 42 12 Z" fill="#D97706" />
            <rect x="21" y="24" width="22" height="22" rx="6" fill="#0F766E" />
            <rect x="40" y="26" width="16" height="14" rx="2.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
            <rect x="24" y="46" width="6" height="18" rx="3" fill="#1E293B" />
            <rect x="34" y="46" width="6" height="18" rx="3" fill="#1E293B" />
          </svg>

          <svg width="68" height="34" viewBox="0 0 130 68" fill="none" className={step === 2 ? 'lorry-driving' : ''}>
            <rect x="6" y="14" width="76" height="38" rx="5" fill="#10B981" stroke="#047857" strokeWidth="2" />
            <text x="44" y="37" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="sans-serif">AK EXPRESS</text>
            <path d="M82 22 H108 L120 34 V52 H82 V22 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            <path d="M88 26 H105 L113 34 H88 V26 Z" fill="#E0F2FE" />
            <circle cx="28" cy="54" r="8" fill="#111827" stroke="#E5E7EB" strokeWidth="2.5" />
            <circle cx="64" cy="54" r="8" fill="#111827" stroke="#E5E7EB" strokeWidth="2.5" />
            <circle cx="104" cy="54" r="8" fill="#111827" stroke="#E5E7EB" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Center Status Pill */}
        <div className="courier-story-pill" style={{ borderColor: STEPS[step].badge }}>
          <span className="courier-story-dot" style={{ background: STEPS[step].badge }} />
          {STEPS[step].label}
        </div>
      </div>

      {/* Right: Customer Home */}
      <div className={`courier-story-node courier-story-home ${step === 3 ? 'is-delivered' : ''}`}>
        {step === 3 ? <CheckCircle2 size={18} color="#22c55e" /> : <Home size={18} />}
        <span>{step === 3 ? 'Delivered!' : 'Your Home'}</span>
      </div>
    </div>
  );
}
