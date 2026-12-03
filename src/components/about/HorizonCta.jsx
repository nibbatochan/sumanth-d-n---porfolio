import React, { useEffect, useRef, useState } from 'react';
import { ctaChips } from '../../data/aboutData';
import { designerProfile } from '../../data/portfolioData';
import { playSound } from '../../utils/sound';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import './about.css';

// The plane's route, drawn in a 1000 x 680 box: a swoop and a lazy loop across the top, then a squiggle down the
// right-hand side, which would otherwise stay empty, and a landing beside the buttons.
const ROUTE = 'M 40 110 C 150 30 240 190 360 150 C 440 122 420 50 350 72 C 290 92 380 184 520 132 C 640 90 720 130 800 150 C 900 175 960 230 890 290 C 830 340 740 320 750 390 C 760 460 900 440 910 510 C 915 560 860 585 820 575';
const FLY_END = 0.86; // share of the scroll spent flying; the rest is the landing and the words
const TAG = '> open for new projects';
const HEAD = "Have a project in mind? Let's build it together.";
const NOTE = 'I design and build products, brands and interfaces. Send me a few details about what you need and I will reply personally.';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// A round button: the label runs around a slowly turning ring, the icon sits in the middle.
const OrbButton = ({ id, href, label, repeat, icon, onClick, main = false }) => {
  const Tag = href ? 'a' : 'button';
  return (
  <Tag href={href} type={href ? undefined : 'button'} className={`ab-orb ${main ? 'ab-orb-main' : ''}`} onClick={onClick} aria-label={label.replace(/[•]/g, '').trim()}>
    <svg className="ab-orb-ring" viewBox="0 0 200 200" aria-hidden="true">
      <defs><path id={id} d="M 100 100 m -78 0 a 78 78 0 1 1 156 0 a 78 78 0 1 1 -156 0" /></defs>
      <text><textPath href={`#${id}`} textLength="486" lengthAdjust="spacing">{label.repeat(repeat)}</textPath></text>
    </svg>
    <span className="ab-orb-core" aria-hidden="true">{icon}</span>
  </Tag>
  );
};

export const HorizonCta = ({ armed = true, soundEnabled = true, onOpenContact }) => {
  const reduced = usePrefersReducedMotion();
  const secRef = useRef(null);
  const stageRef = useRef(null);
  const routeRef = useRef(null);
  const maskRef = useRef(null);
  const planeRef = useRef(null);
  const cueRef = useRef(null);
  const [simple, setSimple] = useState(false); // phones and reduced motion skip the scroll story
  const [landed, setLanded] = useState(false);
  const [text, setText] = useState({ tag: '', head: '', note: '', done: false });
  const typedOnce = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setSimple(mq.matches || reduced);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [reduced]);

  // Scroll drives the flight.
  useEffect(() => {
    if (simple) { setLanded(true); return undefined; }
    const route = routeRef.current;
    const total = route.getTotalLength();
    let raf = 0;
    const place = (len) => {
      const a = route.getPointAtLength(len);
      const b = route.getPointAtLength(Math.min(total, len + 2));
      const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      planeRef.current.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${(1.25 + 1.0 * Math.pow(len / total, 3.5)).toFixed(2)})`);
      maskRef.current.setAttribute('stroke-dasharray', `${len.toFixed(1)} 99999`);
    };
    let cur = 0;
    let target = 0;
    const measure = () => {
      const r = secRef.current.getBoundingClientRect();
      const span = r.height - stageRef.current.offsetHeight;
      target = clamp((88 - r.top) / span, 0, 1);
    };
    // The plane glides toward where the scroll says it should be, so it never jerks.
    const update = () => {
      raf = 0;
      measure();
      cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      const f = ease(clamp(cur / FLY_END, 0, 1));
      place(total * f);
      cueRef.current.dataset.on = cur < 0.03 ? 'true' : 'false';
      setLanded((was) => (cur >= FLY_END ? true : was && cur > FLY_END - 0.08));
      if (cur !== target) raf = requestAnimationFrame(update);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [simple]);

  // Once the plane lands the words type themselves in, one line after another.
  useEffect(() => {
    if (!landed || typedOnce.current) return undefined;
    typedOnce.current = true;
    if (simple) { setText({ tag: TAG, head: HEAD, note: NOTE, done: true }); return undefined; }
    const timers = [];
    // a few characters per tick keeps every line quick
    const type = (key, full, step, then) => {
      let i = 0;
      const tick = () => {
        i = Math.min(full.length, i + step);
        setText((t) => ({ ...t, [key]: full.slice(0, i) }));
        if (i < full.length) timers.push(setTimeout(tick, 14));
        else timers.push(setTimeout(then, 40));
      };
      tick();
    };
    type('tag', TAG, 3, () => type('head', HEAD, 3, () => type('note', NOTE, 6, () => setText((t) => ({ ...t, done: true })))));
    return () => timers.forEach(clearTimeout);
  }, [landed, simple]);

  const project = ctaChips[0];

  return (
    <div id="connect" className="ab relative z-30">
      <div ref={secRef} className="ab-story" data-simple={simple}>
        <div ref={stageRef} className="ab-story-stage">
          {!simple && (
            <svg className="ab-story-svg text-zinc-900 dark:text-white" viewBox="0 0 1000 680" preserveAspectRatio="xMaxYMin meet" aria-hidden="true">
              <defs>
                <mask id="abTrailMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="680">
                  <path ref={maskRef} d={ROUTE} fill="none" stroke="#fff" strokeWidth="30" strokeDasharray="0 99999" />
                </mask>
              </defs>
              <path ref={routeRef} d={ROUTE} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 11" opacity="0.14" />
              <path d={ROUTE} fill="none" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 11" mask="url(#abTrailMask)" />
              <g ref={planeRef}>
                <g className={`ab-plane ${landed ? 'ab-plane-on' : ''}`}>
                  {/* a folded paper plane: two wings, a keel fold and a tail flap, each a different shade */}
                  <path d="M 34 0 L -26 -23 L -12 0 Z" fill="#fafaf9" />
                  <path d="M 34 0 L -26 23 L -12 0 Z" fill="#d6d3d1" />
                  <path d="M 34 0 L -12 0 L -20 11 Z" fill="#a8a29e" />
                  <path d="M -12 0 L -26 -23 L -21 -7 Z" fill="#f97316" />
                  <path d="M 34 0 L -26 -23 L -12 0 L -26 23 Z" fill="none" stroke="#1c1917" strokeOpacity="0.35" strokeWidth="1" strokeLinejoin="round" />
                  <path d="M 34 0 L -12 0 L -20 11" fill="none" stroke="#1c1917" strokeOpacity="0.3" strokeWidth="1" strokeLinejoin="round" />
                </g>
              </g>
            </svg>
          )}
          <div ref={cueRef} className="ab-story-cue" data-on="true" aria-hidden="true">scroll to fly it ↓</div>

          <div className="ab-story-copy">
            <div className="ab-story-tag">{text.tag}<span className={!text.done && text.tag ? 'ab-caret' : ''} /></div>
            <h3 className="ab-story-h font-display font-bold text-zinc-900 dark:text-white">{text.head}</h3>
            <p className="ab-story-note">{text.note}</p>
            <div className="ab-story-actions" data-on={text.done}>
              <OrbButton id="orbA" label="START A PROJECT • " repeat={3} icon="↗" onClick={() => { playSound('pop', soundEnabled); onOpenContact?.(); }} main />
              <OrbButton id="orbB" href={`mailto:${designerProfile.email}`} label="SEND AN EMAIL • " repeat={3} icon="@" onClick={() => playSound('pop', soundEnabled)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
