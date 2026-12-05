import React, { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import { ACCENT, CELL, cellOff } from './ComposiNode';
import { InstrumentIcon } from './InstrumentIcon';

// 3D model of a Composi node: 8 instrument rows, 6 knobs, play key, 16-step grid, and chained phase shells.
// Turns and frames the active part over 900 ms with no idle spinning; pointer drag lets visitors inspect freely.
const COLS = 16;
const STEP_CELL = 15;
const ROW_H = 16;
const GUTTER = 74;
const PAD_X = 14;
const HEAD = 46;

const ROWS = [
  { name: 'Kick', inst: 'kick', steps: [0, 4, 8, 12] },
  { name: 'Snare', inst: 'snare', steps: [4, 12] },
  { name: 'Hat', inst: 'hat', steps: [2, 6, 10, 14] },
  { name: 'Bass', inst: 'bass', steps: [0, 3, 6, 10, 11, 14] },
  { name: 'Piano', inst: 'piano', steps: [0, 3, 7, 10, 12] },
  { name: 'Guitar', inst: 'guitar', steps: [2, 5, 10, 13] },
  { name: 'Lead', inst: 'sawlead', steps: [0, 2, 5, 8, 11, 14] },
  { name: 'Pad', inst: 'pad', steps: [0, 8] },
];

const KNOBS = [['VOL', 0.8], ['TON', 1], ['WGT', 0.5], ['REV', 0.3], ['ECH', 0], ['DRV', 0]];
const W = PAD_X * 2 + GUTTER + COLS * STEP_CELL;
const H = HEAD + ROWS.length * ROW_H + 14;

const A0 = -135;
const A1 = 135;
const pt = (deg, r) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [20 + r * Math.cos(a), 20 + r * Math.sin(a)];
};
const arc = (from, to) => {
  const [x0, y0] = pt(from, 15);
  const [x1, y1] = pt(to, 15);
  return `M${x0} ${y0}A15 15 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

const NodeKnob = ({ short, v, lit }) => {
  const deg = A0 + v * (A1 - A0);
  const [kx, ky] = pt(deg, 7);
  const stroke = lit ? ACCENT : 'rgba(255,255,255,0.62)';
  return (
    <div className="flex flex-col items-center gap-[2px]">
      <svg viewBox="0 0 40 40" className="w-[22px] h-[22px]" aria-hidden="true">
        <path
          d={arc(A0, A1)}
          fill="none"
          stroke={lit ? 'rgba(198,241,53,0.22)' : 'rgba(255,255,255,0.12)'}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {v > 0.01 && (
          <path d={arc(A0, deg)} fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
        )}
        <line x1="20" y1="20" x2={kx} y2={ky} stroke={lit ? ACCENT : 'rgba(255,255,255,0.75)'} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className={`font-mono text-[6.5px] tracking-wider transition-colors duration-200 ${lit ? 'text-[#c6f135]' : 'text-white/40'}`}>
        {short}
      </span>
    </div>
  );
};

const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// The old tilted, pulled-apart view is the base pose. Each part only nudges the camera a little, so nothing clips.
const REST_POSE = { rx: 52, ry: 0, rz: -28, tx: 0, ty: 0, zoom: 1 };
const POSES = [
  { rx: 50, ry: 0, rz: -40, tx: 14, ty: 0, zoom: 1.06 }, // 0: Instrument rows
  { rx: 52, ry: 0, rz: -28, tx: 0, ty: 0, zoom: 1.08 }, // 1: Notes
  { rx: 58, ry: 0, rz: -22, tx: 0, ty: 16, zoom: 1.06 }, // 2: Knobs
  { rx: 46, ry: 0, rz: -30, tx: 0, ty: 0, zoom: 1.06 }, // 3: Steps
  { rx: 52, ry: 0, rz: -12, tx: 0, ty: 0, zoom: 1.04 }, // 4: Phases
];

// active: 0 Instrument rows, 1 Notes, 2 Knobs, 3 Steps, 4 Phases
export const Node3D = ({ build = 1, active = -1 }) => {
  const reduced = usePrefersReducedMotion();
  const targetPose = POSES[active] || REST_POSE;
  const [dragPose, setDragPose] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fitScale, setFitScale] = useState(1);
  const drag = useRef(null);
  const box = useRef(null);
  const [flyP, setFlyP] = useState(0);
  const flyStarted = useRef(false);
  const flyRaf = useRef(0);

  useEffect(() => {
    if (flyStarted.current || reduced || build <= 0.004) return;
    flyStarted.current = true;
    const t0 = performance.now();
    const DUR = 1700;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / DUR);
      setFlyP(1 - Math.pow(1 - k, 4)); // ease-out quart: quick start, long soft landing
      if (k < 1) flyRaf.current = requestAnimationFrame(step);
    };
    flyRaf.current = requestAnimationFrame(step);
  }, [build, reduced]);
  useEffect(() => () => cancelAnimationFrame(flyRaf.current), []);

  useEffect(() => {
    setDragPose(null);
  }, [active]);

  // Measure the 3D wrapper so the scaled model fits inside it at every viewport width.
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const sx = (w - 40) / (W * 1.3);
      const sy = (h - 40) / (H * 1.95);
      setFitScale(Math.min(1.2, Math.max(0.5, Math.min(sx, sy))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pose = dragPose ?? targetPose;

  const down = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, p: pose };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    setDragPose({
      ...d.p,
      rx: Math.max(-20, Math.min(76, d.p.rx - (e.clientY - d.y) * 0.4)),
      ry: Math.max(-75, Math.min(75, d.p.ry + (e.clientX - d.x) * 0.4)),
    });
  };
  const up = () => {
    drag.current = null;
    setIsDragging(false);
  };

  const gap = 8 + 34 * easeOut(seg(build, 0.1, 0.7));
  // The whole model glides in from the left once, on a timer (not tied to scroll speed), and then stays at rest.
  const flyX = reduced ? 0 : -(1 - flyP) * 560;
  const hasActive = active >= 0;
  const litRows = active === 0;
  const litNotes = active === 1;
  const litKnobs = active === 2;
  const litSteps = active === 3;
  const litPhases = active === 4;
  const opacityTransition = reduced ? undefined : 'opacity 350ms ease';

  const layer = (depth, zIndex, children, extra = {}) => (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        transform: `translateZ(${depth}px)`,
        zIndex,
        transition: opacityTransition,
        ...extra,
      }}
    >
      {children}
    </div>
  );

  const phaseOpacity = litPhases
    ? 0.95
    : hasActive
      ? 0.16
      : seg(build, 0.5, 0.9) * 0.55;

  return (
    <div
      ref={box}
      role="img"
      aria-label="3D model of a Composi node showing eight instrument rows, six knobs, a play key, and a 16-step grid. Drag to turn it."
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      className="relative w-full h-[320px] md:h-[360px] lg:h-[400px] overflow-visible flex items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none"
      style={{ isolation: 'isolate', perspective: 1300 }}
    >
      <div
        className="relative shrink-0"
        style={{
          width: W,
          height: H,
          transformStyle: 'preserve-3d',
          transform: `translate3d(${flyX}px, 0, 0) scale(${fitScale * pose.zoom}) translate3d(${pose.tx}px, ${pose.ty}px, 0) rotateX(${pose.rx}deg) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg)`,
          transition:
            isDragging || reduced
              ? 'none'
              : 'transform 900ms cubic-bezier(0.45, 0, 0.55, 1)',
        }}
      >
        {/* Phase ghost cards behind the primary card when Phases is active or story advances */}
        {layer(
          -gap * 1.5,
          0,
          <div
            className={`absolute inset-0 rounded-[10px] bg-[#0e0e10] transition-colors duration-[350ms] ${
              litPhases
                ? 'ring-1 ring-[#c6f135]/60'
                : 'ring-1 ring-white/[0.06]'
            }`}
          />,
          { opacity: litPhases ? 0.65 : phaseOpacity * 0.5 }
        )}
        {layer(
          -gap * 0.75,
          1,
          <div
            className={`absolute inset-0 rounded-[10px] bg-[#0e0e10] transition-colors duration-[350ms] ${
              litPhases
                ? 'ring-1 ring-[#c6f135]/75'
                : 'ring-1 ring-white/[0.08]'
            }`}
          />,
          { opacity: litPhases ? 0.85 : phaseOpacity * 0.8 }
        )}

        {/* Layer 0: Base card shell */}
        {layer(
          0,
          2,
          <div
            className={`absolute inset-0 rounded-[10px] bg-[#0e0e10] transition-colors duration-[350ms] ${
              litPhases
                ? 'ring-1 ring-[#c6f135] shadow-[0_24px_45px_-18px_rgba(0,0,0,0.9)]'
                : 'ring-1 ring-white/10 shadow-[0_24px_45px_-18px_rgba(0,0,0,0.9)]'
            }`}
          />,
          { opacity: litPhases ? 1 : hasActive ? 0.72 : 0.55 + 0.45 * seg(build, 0, 0.25) }
        )}

        {/* Layer 1: 16-step grid */}
        {layer(
          gap * 1,
          3,
          <div
            className={`absolute rounded-[4px] transition-shadow duration-[350ms] ${
              litSteps ? 'ring-1 ring-[#c6f135]/75' : ''
            }`}
            style={{ left: PAD_X + GUTTER, top: HEAD, width: COLS * STEP_CELL, height: ROWS.length * ROW_H }}
          >
            {ROWS.map((r) => (
              <div key={r.name} className="flex items-center" style={{ height: ROW_H }}>
                {Array.from({ length: COLS }, (_, c) => {
                  const beat = c % 4 === 0;
                  return (
                    <span
                      key={c}
                      style={{
                        width: STEP_CELL,
                        height: CELL - 1,
                        borderRadius: 3,
                        background: litSteps && beat ? 'rgba(198,241,53,0.14)' : cellOff(c),
                        boxShadow: litSteps
                          ? beat
                            ? 'inset 0 0 0 0.75px rgba(198,241,53,0.6)'
                            : 'inset 0 0 0 0.5px rgba(255,255,255,0.2)'
                          : 'inset 0 0 0 0.5px rgba(255,255,255,0.06)',
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>,
          { opacity: litSteps ? 1 : hasActive ? (litNotes ? 0.28 : 0.2) : 0.45 + 0.55 * seg(build, 0.05, 0.35) }
        )}

        {/* Layer 2: Eight instrument rows (icon + name) */}
        {layer(
          gap * 2,
          4,
          <div
            className={`absolute rounded-[4px] transition-colors duration-[350ms] ${
              litRows ? 'ring-1 ring-[#c6f135]/75 bg-[#c6f135]/[0.05]' : ''
            }`}
            style={{ left: PAD_X, top: HEAD, width: GUTTER - 4, height: ROWS.length * ROW_H }}
          >
            {ROWS.map((r) => (
              <div
                key={r.name}
                className={`flex items-center gap-1.5 px-1 transition-colors duration-[350ms] ${
                  litRows ? 'text-white' : 'text-white/60'
                }`}
                style={{ height: ROW_H }}
              >
                <InstrumentIcon name={r.inst} size={11} className={litRows ? 'shrink-0 text-[#c6f135]' : 'shrink-0'} />
                <span className="font-mono text-[8px] uppercase tracking-wider truncate">{r.name}</span>
              </div>
            ))}
          </div>,
          { opacity: litRows ? 1 : hasActive ? 0.2 : 0.5 + 0.5 * seg(build, 0.05, 0.3) }
        )}

        {/* Layer 3: Header controls (play key + six knobs) */}
        {layer(
          gap * 3,
          5,
          <div
            className="absolute top-0 flex h-[46px] items-center justify-between"
            style={{ left: PAD_X, right: PAD_X }}
          >
            <span
              className={`grid h-7 w-7 place-items-center rounded-full transition-colors duration-[350ms] ${
                litKnobs ? 'bg-white/25 text-black/80' : 'bg-white/90 text-black'
              }`}
            >
              <svg width="11" height="11" viewBox="0 0 256 256" fill="currentColor" className="ml-px" aria-hidden="true">
                <path d="M232 128a15.9 15.9 0 0 1-7.6 13.5L88.3 224.1A16 16 0 0 1 64 210.3V45.7a16 16 0 0 1 24.3-13.8l136.1 82.6A15.9 15.9 0 0 1 232 128Z" />
              </svg>
            </span>
            <div
              className={`flex items-start gap-[7px] rounded-md px-1.5 py-1 transition-colors duration-[350ms] ${
                litKnobs ? 'ring-1 ring-[#c6f135]/75 bg-[#c6f135]/[0.06]' : ''
              }`}
            >
              {KNOBS.map(([s, v]) => (
                <NodeKnob key={s} short={s} v={v} lit={litKnobs} />
              ))}
            </div>
          </div>,
          { opacity: litKnobs ? 1 : hasActive ? 0.2 : 0.45 + 0.55 * seg(build, 0.1, 0.4) }
        )}

        {/* Layer 4: Green notes sliding in from the left first */}
        {layer(
          gap * 4,
          6,
          <div
            className="absolute"
            style={{ left: PAD_X + GUTTER, top: HEAD, width: COLS * STEP_CELL, height: ROWS.length * ROW_H }}
          >
            {ROWS.map((r) => (
              <div key={r.name} className="relative" style={{ height: ROW_H, width: COLS * STEP_CELL }}>
                {r.steps.map((c) => {
                  const e = litNotes ? 1 : easeOut(seg(build, c * 0.008, 0.14 + c * 0.008));
                  return (
                    <span
                      key={c}
                      className="absolute transition-transform duration-[350ms]"
                      style={{
                        left: c * STEP_CELL,
                        top: 0.5,
                        width: STEP_CELL,
                        height: CELL - 1,
                        borderRadius: 3,
                        background: ACCENT,
                        opacity: e,
                        transform: `translateX(${-(1 - e) * 240}px)${litNotes ? ' scale(1.06)' : ''}`,
                        boxShadow: litNotes
                          ? '0 0 8px rgba(198,241,53,0.55), inset 0 0 0 0.5px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.45)'
                          : 'inset 0 0 0 0.5px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)',
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>,
          { opacity: litNotes ? 1 : hasActive ? 0.18 : 1 }
        )}
      </div>
    </div>
  );
};
