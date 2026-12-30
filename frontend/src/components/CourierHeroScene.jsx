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
      {/* TOP HALF: White Sky + Giant Watermark + Real Driving Lorry & Real Courier Man */}
      <div className="freight-sky">
        <div className="freight-watermark" aria-hidden="true">AK EXPRESS</div>

        <div className={`freight-vehicle-track stage-${step}`} aria-hidden="true">
          <img
            src="/images/real-courier-man.jpg"
            alt="Courier Man"
            className="freight-real-man courier-slim-man"
          />
          <img
            src="/images/real-lorry.jpg"
            alt="Delivery Lorry"
            className={`freight-real-lorry ${step === 2 ? 'lorry-driving' : ''}`}
          />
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
