import React, { useEffect, useState } from 'react';
import { MapPin, CheckCircle2, Bike, Store, Clock } from 'lucide-react';

const APP_STEPS = [
  {
    badge: 'GPS Route Locked',
    eta: 'Est. 25 mins',
    title: 'Rider Checking Route',
    subtitle: 'Trichy Sirugambur → Your Doorstep',
    checks: ['Order Confirmed', 'Studio Packing Done'],
    btn: 'Navigating...',
  },
  {
    badge: 'On The Way',
    eta: 'Est. 14 mins',
    title: 'Scooter Dispatched',
    subtitle: 'AK Express Rider · Live GPS',
    checks: ['Order Confirmed', 'Studio Packing Done', 'Picked Up by Rider'],
    btn: 'In Transit...',
  },
  {
    badge: 'Order Ready',
    eta: '2 mins away',
    title: 'Arriving at Doorstep',
    subtitle: 'Rider is near your location',
    checks: ['Order Confirmed', 'Studio Packing Done', 'Picked Up by Rider'],
    btn: 'Confirm Handover',
  },
  {
    badge: 'Delivered ✓',
    eta: 'Completed',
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
    <div className="gps-hero-stage" aria-label="Live GPS Scooter & Mobile App Tracking">
      {/* Background Dark-Emerald GPS Map Card */}
      <div className="gps-map-board">
        <div className="gps-map-top">
          <span className="gps-live-pill">
            <span className="gps-live-dot" /> {current.badge}
          </span>
          <span className="gps-eta-pill">
            <Clock size={12} /> {current.eta}
          </span>
        </div>

        {/* Curved Route Line & Moving Scooter */}
        <div className="gps-route-area">
          <div className="gps-node-origin">
            <Store size={14} /> AK Studio
          </div>

          <div className="gps-route-line">
            <div className="gps-route-progress" style={{ width: `${(step + 1) * 25}%` }} />
            <div className={`gps-scooter-pin step-${step}`}>
              <Bike size={18} />
            </div>
          </div>

          <div className="gps-node-dest">
            <MapPin size={14} /> Home
          </div>
        </div>
      </div>

      {/* Overlapping Floating Mobile App Card */}
      <div className="gps-phone-float">
        <div className="gps-phone-head">
          <span>AK Express App</span>
          <span className="gps-phone-dot" />
        </div>

        <div className="gps-phone-alert">
          <strong>{current.title}</strong>
          <span>{current.subtitle}</span>
        </div>

        <div className="gps-phone-list">
          {current.checks.map((item) => (
            <div key={item} className="gps-phone-item">
              <CheckCircle2 size={13} color="#10b981" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setStep((prev) => (prev + 1) % APP_STEPS.length)}
          className={`gps-phone-btn ${step === 3 ? 'is-done' : ''}`}
        >
          {current.btn}
        </button>
      </div>
    </div>
  );
}
