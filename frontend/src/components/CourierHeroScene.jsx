import React, { useEffect, useRef, useState } from 'react';
import { PackageCheck, DoorOpen, Power, Truck, UserCheck, HandHeart, Volume2, VolumeX } from 'lucide-react';

const MILESTONES = [
  { icon: PackageCheck, title: '1. LOAD & LOCK', desc: 'Lorry stops, parcel loaded & locked inside.', duration: 2400 },
  { icon: DoorOpen, title: '2. DOOR OPEN', desc: 'Cab door opens, courier man gets inside.', duration: 2200 },
  { icon: Power, title: '3. ENGINE START', desc: 'Engine starts & warms up before moving.', duration: 2000 },
  { icon: Truck, title: '4. LORRY MOVES', desc: 'Lorry dispatches & drives to destination.', duration: 2600 },
  { icon: UserCheck, title: '5. COURIER EXITS', desc: 'Lorry stops, courier man steps out with parcel.', duration: 2200 },
  { icon: HandHeart, title: '6. HANDOVER', desc: 'Parcel handed over to customer safely!', duration: 2600 },
];

function playLorryEngineSound(audioCtxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    subOsc.type = 'triangle';

    osc.frequency.setValueAtTime(36, now);
    osc.frequency.linearRampToValueAtTime(50, now + 0.25);
    osc.frequency.linearRampToValueAtTime(42, now + 0.45);
    osc.frequency.linearRampToValueAtTime(76, now + 0.95);
    osc.frequency.linearRampToValueAtTime(60, now + 1.75);

    subOsc.frequency.setValueAtTime(20, now);
    subOsc.frequency.linearRampToValueAtTime(34, now + 0.95);
    subOsc.frequency.linearRampToValueAtTime(28, now + 1.75);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(210, now);
    filter.frequency.linearRampToValueAtTime(400, now + 0.95);
    filter.frequency.linearRampToValueAtTime(250, now + 1.75);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.2);
    gain.gain.setValueAtTime(0.16, now + 1.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 1.9);
    subOsc.stop(now + 1.9);
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}

export default function CourierHeroScene() {
  const [step, setStep] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStep((prev) => (prev + 1) % MILESTONES.length);
    }, MILESTONES[step].duration);
    return () => clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    if (step === 2 && soundOn) {
      playLorryEngineSound(audioCtxRef);
    }
  }, [step, soundOn]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) {
      playLorryEngineSound(audioCtxRef);
    }
  };

  // Lorry stays parked on left for stages 0,1,2; drives in stage 3; parked on right for stages 4,5
  const lorryPosClass = step <= 2 ? 'pos-left' : 'pos-right';
  const engineOn = step === 2 || step === 3;

  return (
    <section className="freight-split-section" aria-label="Order to Delivery Showcase">
      {/* TOP HALF: White Sky + Watermark + Sound Toggle + Real Lorry & Courier Man */}
      <div className="freight-sky">
        <div className="freight-watermark" aria-hidden="true">AK EXPRESS</div>

        <button
          type="button"
          onClick={toggleSound}
          className={`freight-sound-btn ${soundOn ? 'is-on' : ''}`}
          title={soundOn ? 'Mute Lorry Engine Sound' : 'Turn On Lorry Engine Sound'}
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span>{soundOn ? 'Engine Sound ON' : 'Engine Sound OFF'}</span>
        </button>

        {/* Lorry + Courier Man Track */}
        <div className={`freight-vehicle-track ${lorryPosClass}`} aria-hidden="true">
          {/* Courier Man:
              Stage 0: stands beside lorry loading & locking parcel
              Stage 1: boards open cab door
              Stage 2-3: inside cab driving
              Stage 4: exits lorry with parcel
              Stage 5: walks to customer & hands over */}
          <img
            src="/images/real-courier-man.jpg"
            alt="Courier Man"
            className={`freight-real-man ${
              step === 0
                ? 'man-loading'
                : step === 1
                ? 'man-boarding'
                : step === 2 || step === 3
                ? 'man-inside'
                : step === 4
                ? 'man-exiting'
                : 'man-handover'
            }`}
          />

          <div className={`freight-lorry-wrap ${engineOn ? 'lorry-engine-on' : ''}`}>
            {step === 0 && <div className="lorry-status-tag tag-lock">PARCEL LOCKED 🔒</div>}
            {step === 1 && <div className="lorry-status-tag tag-door">DOOR OPEN</div>}
            {step === 2 && <div className="lorry-status-tag tag-start">ENGINE START!</div>}
            {engineOn && <div className="lorry-exhaust-puff" />}
            <img
              src="/images/real-lorry.jpg"
              alt="Delivery Lorry"
              className={`freight-real-lorry ${step === 3 ? 'lorry-driving' : step === 2 ? 'lorry-idling' : ''}`}
            />
            {engineOn && <div className="lorry-headlight" />}
          </div>
        </div>

        {/* Customer waiting on the right */}
        <div className={`freight-customer-spot ${step === 5 ? 'is-receiving' : ''}`} aria-hidden="true">
          <span className="customer-avatar">🧑🏽‍💼</span>
          <span className="customer-label">{step === 5 ? 'Received ✓' : 'Customer'}</span>
        </div>
      </div>

      {/* BOTTOM HALF: Deep Charcoal Road + Bold Headline + 6 Milestones */}
      <div className="freight-road">
        <div className="container freight-road-inner">
          <div className="freight-headline">
            <h2>
              EVERYTHING YOUR<br />
              <span>ORDER NEEDS.</span>
            </h2>
          </div>

          <div className="freight-milestones-6">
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
                    <Icon size={16} />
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
