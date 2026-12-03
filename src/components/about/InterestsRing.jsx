import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { interests, aboutVoice } from '../../data/aboutData';
import { playSound } from '../../utils/sound';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { PrintPile } from './PrintPile';
import { ClassicEdge } from './ClassicEdge';

const COUNT = interests.length;
const STEP = 360 / COUNT;
const AUTO = 5; // degrees per second while nobody is touching the ring

const Card = ({ item, hot, front, flipRef }) => (
  <div className="ab-stackbox">
    <div className="ab-win" data-hot={hot}>
      <ClassicEdge />
      <div className="ab-bar">
        <b>[{item.tag}]</b><i /><span className="ab-spin" aria-hidden="true" />
      </div>
      <PrintPile items={item.items} active={front} flipRef={flipRef} />
      <div className="ab-cap2">
        <div className="ab-cap2-t">{item.title}</div>
        {item.sub && <div className="ab-cap2-s">{item.sub}</div>}
      </div>
    </div>
  </div>
);

export const InterestsRing = ({ armed = true, soundEnabled, play = true, onIntroDone, spinRef }) => {
  const reduced = usePrefersReducedMotion();
  const stageRef = useRef(null);
  const itemRefs = useRef([]);
  const dimsRef = useRef({ w: 320, rx: 340, rz: 210 });
  const st = useRef({ angle: 0, vel: 0, drag: false, lastX: 0, lastT: 0, moved: 0, downIdx: -1, hover: -1, focus: false, anim: null, vis: false });
  const frontRef = useRef(0);
  const intro = useRef({ start: 0, done: false });
  const [introState, setIntroState] = useState(false);
  const flips = useRef([]);
  const [dims, setDims] = useState({ w: 320, rx: 340, rz: 210 });
  const [front, setFront] = useState(0);
  const [hoverIdx, setHoverIdx] = useState(-1);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inView = useInView(stageRef, { threshold: 0.2, armed });

  const h = Math.round(Math.round(dims.w + 24 + 64));

  const playRef = useRef(play);
  playRef.current = play;

  const apply = useCallback(() => {
    const s = st.current;
    let best = 0;
    let bestC = -2;
    const now = performance.now();
    const it = intro.current;
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      // intro: each group spirals up from below into its place on the ellipse, one after another
      let q = 1;
      if (!it.done) {
        q = it.start ? Math.min(1, Math.max(0, (now - it.start - i * 150) / 1150)) : 0;
        q = 1 - Math.pow(1 - q, 3);
      }
      const swirl = (1 - q) * 300;
      const baseRad = (((s.angle + i * STEP) % 360) * Math.PI) / 180;
      const rad = (((s.angle + i * STEP + swirl) % 360) * Math.PI) / 180;
      const c = Math.cos(rad);
      const cFinal = Math.cos(baseRad);
      const { rx, rz } = dimsRef.current;
      const k = (0.88 + 0.12 * (c + 1) / 2) * (0.55 + 0.45 * q); // front 1.0, back 0.88; small while arriving
      el.style.transform = `translate3d(${(rx * q * Math.sin(rad)).toFixed(1)}px,${((1 - q) * 460).toFixed(1)}px,${(rz * q * c).toFixed(1)}px) rotateY(${(Math.sin(rad) * 28).toFixed(1)}deg) scale(${k.toFixed(3)})`;
      el.style.zIndex = String(Math.round(c * 100) + 200); // depth order without 3D intersections
      el.style.opacity = String((0.08 + 0.92 * Math.pow((c + 1) / 2, 2.6)) * Math.min(1, q * 1.6));
      el.style.pointerEvents = it.done && c > 0.1 ? 'auto' : 'none';
      if (cFinal > bestC) { bestC = cFinal; best = i; }
    });
    if (!it.done && it.start && now - it.start > 1150 + (COUNT - 1) * 150 + 40) {
      it.done = true;
      setIntroState(true);
      onIntroDone?.();
    }
    if (best !== frontRef.current) { frontRef.current = best; setFront(best); }
  }, []);

  // Size the ellipse to the screen.
  useEffect(() => {
    const size = () => {
      const mobile = window.innerWidth < 700;
      const w = mobile ? 200 : 300;
      const stageW = stageRef.current?.clientWidth || 900;
      const rx = mobile ? Math.max(90, stageW / 2 - w / 2 - 14) : Math.max(300, stageW / 2 - w / 2 + 40); // wide ellipse; outer cards stay on the page
      const rz = mobile ? 100 : 150;
      dimsRef.current = { w, rx, rz };
      setDims({ w, rx, rz });
    };
    size();
    window.addEventListener('resize', size);
    return () => window.removeEventListener('resize', size);
  }, []);

  useLayoutEffect(() => { apply(); }, [apply, dims]);

  // Keep the ring turning slowly; stop the moment someone reaches for it.
  useEffect(() => {
    let raf;
    let prev = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const s = st.current;
      if (!s.vis || document.hidden) return;
      // the intro starts once the header has played AND the ring is on screen, so it is always seen
      if (playRef.current && !intro.current.start) {
        intro.current.start = performance.now();
        if (reduced) { intro.current.done = true; setIntroState(true); onIntroDone?.(); }
      }
      if (!s.drag && !s.anim && intro.current.done) {
        const paused = s.hover >= 0 || s.focus || reduced;
        const target = paused ? 0 : AUTO;
        s.vel += (target - s.vel) * (1 - Math.exp(-dt * (paused ? 7 : 0.6)));
        s.angle += s.vel * dt;
      }
      apply();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [apply, reduced]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { st.current.vis = e.isIntersecting; }, { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Ease the ring so group `i` sits in front.
  // Turn the ring one full round, then call back.
  const spinRound = useCallback((done) => {
    const s = st.current;
    if (reduced) { done?.(); return; }
    cancelAnimationFrame(s.anim?.raf);
    s.vel = 0;
    const from = s.angle;
    const t0 = performance.now();
    const state = { raf: 0 };
    s.anim = state;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 2400);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      s.angle = from + 360 * e;
      if (k < 1) state.raf = requestAnimationFrame(tick);
      else { s.anim = null; done?.(); }
    };
    state.raf = requestAnimationFrame(tick);
  }, [reduced]);
  if (spinRef) spinRef.current = spinRound;

  const goTo = useCallback((i) => {
    const s = st.current;
    cancelAnimationFrame(s.anim?.raf);
    let target = -i * STEP;
    target += Math.round((s.angle - target) / 360) * 360;
    s.vel = 0;
    if (reduced) { s.angle = target; apply(); return; }
    const from = s.angle;
    const t0 = performance.now();
    const state = { raf: 0 };
    s.anim = state;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 900);
      const e = 1 - Math.pow(1 - k, 4); // ease out
      s.angle = from + (target - from) * e;
      if (k < 1) state.raf = requestAnimationFrame(tick);
      else s.anim = null;
    };
    state.raf = requestAnimationFrame(tick);
  }, [apply, reduced]);

  const onDown = (e) => {
    const s = st.current;
    if (!intro.current.done) return;
    cancelAnimationFrame(s.anim?.raf);
    s.anim = null;
    s.drag = true;
    s.moved = 0;
    s.lastX = e.clientX;
    s.lastT = performance.now();
    s.downIdx = Number(e.target.closest?.('[data-i]')?.dataset.i ?? -1);
    s.downPic = !!e.target.closest?.('.ab-print');
    stageRef.current.setPointerCapture?.(e.pointerId);
    setDragging(true);
  };
  const onMove = (e) => {
    const s = st.current;
    if (!s.drag) return;
    const dx = e.clientX - s.lastX;
    const now = performance.now();
    const dt = Math.max(0.008, (now - s.lastT) / 1000);
    s.angle += dx * 0.32;
    s.vel = Math.max(-420, Math.min(420, 0.7 * s.vel + 0.3 * ((dx * 0.32) / dt)));
    s.moved += Math.abs(dx);
    s.lastX = e.clientX;
    s.lastT = now;
  };
  const onUp = (e) => {
    const s = st.current;
    if (!s.drag) return;
    s.drag = false;
    setDragging(false);
    stageRef.current.releasePointerCapture?.(e.pointerId);
    if (s.moved < 5 && s.downIdx >= 0) {
      playSound('tap', soundEnabled);
      if (s.downPic) flips.current[s.downIdx]?.(true);
      if (s.downIdx !== frontRef.current) goTo(s.downIdx);
    } else if (s.moved >= 5) {
      playSound('whoosh', soundEnabled);
    }
  };

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo((frontRef.current + 1) % COUNT); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo((frontRef.current - 1 + COUNT) % COUNT); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(COUNT - 1); }
  };

  const label = aboutVoice.ring.front(front + 1, COUNT, interests[front].title);

  return (
    <div className="ab">
      <div
        ref={stageRef}
        className="ab-stage"
        data-drag={dragging}
        style={{ height: h + 70, '--ab-w': `${dims.w}px`, '--ab-h': `${h}px` }}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Photo groups in a slowly turning ring"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onFocus={(e) => { if (e.target === e.currentTarget) { st.current.focus = true; setFocused(true); } }}
        onBlur={() => { st.current.focus = false; setFocused(false); }}
        onKeyDown={onKey}
      >
        <div className="ab-ring">
          {interests.map((item, i) => (
            <div
              key={item.id}
              ref={(el) => { itemRefs.current[i] = el; }}
              data-i={i}
              className="ab-item"
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') { st.current.hover = i; setHoverIdx(i); } }}
              onPointerLeave={() => { if (st.current.hover === i) { st.current.hover = -1; setHoverIdx(-1); } }}
            >
              <Card item={item} hot={hoverIdx === i || (focused && front === i)} flipRef={{ get current() { return flips.current[i]; }, set current(f) { flips.current[i] = f; } }} front={inView && introState && front === i} />
            </div>
          ))}
        </div>
      </div>
      <div className="sr-only" aria-live="polite">{label}</div>
    </div>
  );
};
