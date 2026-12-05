import React from 'react';

// The node card as it looks in the Composi app (src/components/NodeCard.tsx, Knob.tsx, InstGutter.tsx):
// a #0e0e10 card, a header with a round play key and six grayscale knobs, rows with a gutter of tiny dots,
// 16 px cells with no gap, every fourth column a little lighter, lit cells in the accent #c6f135.
export const CELL = 16;
export const GUTTER = 40;
export const ACCENT = '#c6f135';
export const cellOff = (c) => (Math.floor(c / 4) % 2 === 0 ? '#1a1a1d' : '#212125');

const KNOBS = [['VOL', 0.8], ['TON', 1], ['WGT', 0.5], ['REV', 0.3], ['ECH', 0], ['DRV', 0]];
const A0 = -135; const A1 = 135;
const pt = (deg, r) => { const a = ((deg - 90) * Math.PI) / 180; return [20 + r * Math.cos(a), 20 + r * Math.sin(a)]; };
const arc = (from, to) => { const [x0, y0] = pt(from, 15); const [x1, y1] = pt(to, 15); return `M${x0} ${y0}A15 15 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`; };

export const Knob = ({ short, v }) => {
  const deg = A0 + v * (A1 - A0);
  const [kx, ky] = pt(deg, 7);
  return (
    <div className="flex flex-col items-center gap-[3px]">
      <svg viewBox="0 0 40 40" className="w-[24px] h-[24px]" aria-hidden="true">
        <path d={arc(A0, A1)} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" strokeLinecap="round" />
        {v > 0.01 && <path d={arc(A0, deg)} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="3" strokeLinecap="round" />}
        <line x1="20" y1="20" x2={kx} y2={ky} stroke="rgba(255,255,255,0.7)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className="font-mono text-[7px] tracking-wider text-white/35">{short}</span>
    </div>
  );
};

// The card chrome. `children` is the body.
export const NodeShell = ({ playing = true, onPlay, className = '', children }) => {
  const keyClass = `grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 ${
    playing ? 'bg-white/90 text-black ring-transparent' : 'bg-white/[0.08] text-white/70 ring-white/10'
  }`;
  const icon = playing
    ? <svg width="13" height="13" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216 48v160a16 16 0 0 1-16 16h-40a16 16 0 0 1-16-16V48a16 16 0 0 1 16-16h40a16 16 0 0 1 16 16ZM96 32H56a16 16 0 0 0-16 16v160a16 16 0 0 0 16 16h40a16 16 0 0 0 16-16V48a16 16 0 0 0-16-16Z" /></svg>
    : <svg width="13" height="13" viewBox="0 0 256 256" fill="currentColor" className="ml-px" aria-hidden="true"><path d="M232 128a15.9 15.9 0 0 1-7.6 13.5L88.3 224.1A16 16 0 0 1 64 210.3V45.7a16 16 0 0 1 24.3-13.8l136.1 82.6A15.9 15.9 0 0 1 232 128Z" /></svg>;

  return (
    <div className={`relative rounded-[10px] p-4 space-y-3 bg-[#0e0e10] bg-[linear-gradient(180deg,rgba(255,255,255,0.04),transparent_45%)] ring-1 ring-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_1px_0_rgba(0,0,0,0.6),0_30px_60px_-24px_rgba(0,0,0,0.95)] select-none ${className}`}>
      <header className="flex items-center justify-between">
        {onPlay ? (
          <button
            type="button"
            onClick={onPlay}
            aria-label={playing ? 'Pause loop' : 'Play loop'}
            aria-pressed={playing}
            className={`${keyClass} cursor-pointer transition hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f135]`}
          >
            {icon}
          </button>
        ) : (
          <span className={keyClass} aria-hidden="true">{icon}</span>
        )}
        <div className="flex items-start gap-[9px]" aria-hidden="true">{KNOBS.map(([s, v]) => <Knob key={s} short={s} v={v} />)}</div>
      </header>
      <div>{children}</div>
    </div>
  );
};

// One gutter: an instrument name and one tiny dot for each note, 4 to a line.
export const Gutter = ({ label, dots }) => (
  <div className="flex items-center justify-between pr-1.5" style={{ width: GUTTER }}>
    <span className="font-mono text-[8px] uppercase tracking-wider text-white/45">{label}</span>
    <span className="grid grid-cols-[repeat(4,3px)] auto-rows-[3px] gap-px">{Array.from({ length: dots }, (_, i) => <span key={i} className="block rounded-full bg-white/35" />)}</span>
  </div>
);

// A cell, drawn like the app's: seamless, 3 px radius, hairline inset edge.
export const cellStyle = (c, on) => ({
  width: CELL, height: CELL, borderRadius: 3,
  background: on ? ACCENT : cellOff(c),
  boxShadow: on ? 'inset 0 0 0 0.5px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)' : 'inset 0 0 0 0.5px rgba(255,255,255,0.06)',
});

// A static, readable node: rows of {label, dots, steps: [column numbers that are lit]}. `step` is the playhead.
export const ComposiNode = ({ rows, cols = 16, step = -1, className = '' }) => (
  <NodeShell className={className}>
    {rows.map((r) => (
      <div key={r.label} className="flex items-center" style={{ height: CELL }}>
        <Gutter label={r.label} dots={r.dots} />
        <div className="flex">
          {Array.from({ length: cols }, (_, c) => {
            const on = r.steps.includes(c);
            return <span key={c} style={{ ...cellStyle(c, on), filter: on && step === c ? 'brightness(1.35)' : undefined, outline: step === c ? '0' : undefined }} />;
          })}
        </div>
      </div>
    ))}
  </NodeShell>
);
