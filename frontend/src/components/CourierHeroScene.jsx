import React, { useEffect, useRef, useState } from 'react';
import { PackageCheck, DoorOpen, Truck, Home, Volume2, VolumeX } from 'lucide-react';

const MILESTONES = [
  { icon: PackageCheck, title: 'ORDER PLACED', desc: 'Courier man picks up your packed parcel.' },
  { icon: DoorOpen, title: 'DOOR OPEN & BOARD', desc: 'Lorry door opens, courier man gets inside.' },
  { icon: Truck, title: 'ENGINE START & DRIVE', desc: 'Lorry engine starts & dispatches on highway.' },
  { icon: Home, title: 'DELIVERED!', desc: 'Safe doorstep delivery across Tamil Nadu.' },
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

    // Diesel engine low rumble oscillator
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    subOsc.type = 'triangle';

    // Crank -> Start -> Rev -> Cruise
    osc.frequency.setValueAtTime(38, now);
    osc.frequency.linearRampToValueAtTime(52, now + 0.25);
    osc.frequency.linearRampToValueAtTime(44, now + 0.45);
    osc.frequency.linearRampToValueAtTime(78, now + 0.9);
    osc.frequency.linearRampToValueAtTime(62, now + 1.7);

    subOsc.frequency.setValueAtTime(22, now);
    subOsc.frequency.linearRampToValueAtTime(36, now + 0.9);
    subOsc.frequency.linearRampToValueAtTime(30, now + 1.7);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.linearRampToValueAtTime(420, now + 0.9);
    filter.frequency.linearRampToValueAtTime(260, now + 1.7);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.2);
    gain.gain.setValueAtTime(0.16, now + 1.1);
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
    const timer = setInterval(() => {
      setStep((prev) => (prev + 1) % MILESTONES.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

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

        <div className={`freight-vehicle-track stage-${step}`} aria-hidden="true">
          {/* Courier Man: walks up with parcel (stage 0), boards open door (stage 1), inside cab (stage 2 & 3) */}
          <img
            src="/images/real-courier-man.jpg"
            alt="Courier Man"
            className={`freight-real-man ${step === 0 ? 'man-walking' : step === 1 ? 'man-boarding' : 'man-inside'}`}
          />

          {/* Real Lorry with Door Open indicator, Exhaust Puff & Headlight */}
          <div className={`freight-lorry-wrap ${step >= 2 ? 'lorry-engine-on' : ''}`}>
            {step === 1 && <div className="lorry-door-open-tag">DOOR OPEN</div>}
            {step >= 2 && <div className="lorry-exhaust-puff" />}
            <img
              src="/images/real-lorry.jpg"
              alt="Delivery Lorry"
              className={`freight-real-lorry ${step === 2 ? 'lorry-driving' : ''}`}
            />
            {step >= 2 && <div className="lorry-headlight" />}
          </div>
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
