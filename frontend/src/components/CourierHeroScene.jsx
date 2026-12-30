import React, { useEffect, useState } from 'react';
import { MapPin, CheckCircle2, Navigation, Smartphone, Bike, Store } from 'lucide-react';

const APP_STEPS = [
  {
    badge: 'GPS Route Locked',
    title: 'Rider Checking Route',
    subtitle: 'Trichy Sirugambur → Your Doorstep',
    checks: ['Order Confirmed', 'Studio Packing Done'],
    btn: 'Navigating...',
  },
  {
    badge: 'On The Way',
    title: 'Scooter Dispatched',
    subtitle: 'AK Express Rider · Live Tracking',
    checks: ['Order Confirmed', 'Studio Packing Done', 'Picked Up by Rider'],
    btn: 'In Transit...',
  },
  {
    badge: 'Order Ready',
    title: 'Arriving at Doorstep',
    subtitle: '2 mins away · Call on arrival',
    checks: ['Order Confirmed', 'Studio Packing Done', 'Picked Up by Rider'],
    btn: 'Confirm Handover',
  },
  {
    badge: 'Delivered ✓',
    title: 'Order Delivered!',
    subtitle: 'Thank you for shopping with AK Studio',
    checks: ['Order Confirmed', 'Studio Packing Done', 'Picked Up by Rider', 'Delivered Safely'],
    btn: 'Completed ✓',
  },
];

export default function CourierHeroScene() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % APP_STEPS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const current = APP_STEPS[step];

  return (
    <div className="scooter-hero-visual" aria-label="Scooter Delivery & Live App Tracking">
      {/* Left/Center: Animated Scooter & GPS Map Scene */}
      <div className="scooter-scene-card">
        <div className="scooter-gps-pin">
          <MapPin size={18} />
          <span>{current.badge}</span>
        </div>

        <div className="scooter-road-bg">
          <div className="scooter-shop-badge">
            <Store size={14} /> AK Studio
          </div>
          <div className={`scooter-rider-mover step-${step}`}>
            <div className="scooter-bike-pill">
              <Bike size={28} />
              <span className="scooter-box">📦</span>
            </div>
          </div>
          <div className="scooter-road-dashes" />
        </div>
      </div>

      {/* Right: Interactive Mobile App Order Card (from reference video) */}
      <div className="phone-mockup-card">
        <div className="phone-notch" />
        <div className="phone-header">
          <Smartphone size={14} />
          <span>AK Express App</span>
          <Navigation size={13} className="phone-nav-icon" />
        </div>

        <div className="phone-popup-banner">
          <strong>{current.title}</strong>
          <span>{current.subtitle}</span>
        </div>

        <div className="phone-checklist">
          {current.checks.map((item) => (
            <div key={item} className="phone-check-row">
              <CheckCircle2 size={14} color="#10b981" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setStep((prev) => (prev + 1) % APP_STEPS.length)}
          className={`phone-action-btn ${step === 3 ? 'is-done' : ''}`}
        >
          {current.btn}
        </button>
      </div>
    </div>
  );
}
