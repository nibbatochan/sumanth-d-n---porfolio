import React, { useEffect, useRef } from 'react';

// A wireframe piano keyboard in 3D. It drifts slowly from left to right behind the node card and fades out toward both edges.
// `t` (0..1) is how far the hero has scrolled. It fades the keys in and out. The drift runs on time, so it never jumps.
const OCT = [[0, 'w'], [0.68, 'b'], [1, 'w'], [1.78, 'b'], [2, 'w'], [3, 'w'], [3.66, 'b'], [4, 'w'], [4.74, 'b'], [5, 'w'], [5.82, 'b'], [6, 'w']];
const rot = ([x, y, z], ax) => { const c = Math.cos(ax); const s = Math.sin(ax); return [x, y * c - z * s, y * s + z * c]; };
const corners = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

export const WireKeys = ({ t, reduced = false, className = '' }) => {
  const cv = useRef(null); const tRef = useRef(t); tRef.current = t; const sm = useRef(0);
  useEffect(() => {
    const c = cv.current;
    if (!c) return undefined;
    const g = c.getContext('2d');
    if (!g) return undefined;
    let raf = 0; let last = 0; let clock = 0; let w = 0; let h = 0; let visible = true; let disposed = false;

    const frame = (dt) => {
      if (!w || !h) return;
      sm.current += ((reduced ? 1 : tRef.current) - sm.current) * Math.min(1, dt * 3.5);
      g.clearRect(0, 0, w, h);
      const k = sm.current;
      if (k < 0.01) return;

      // Scale up slightly and align key tops with the top of the node card's knob row at scroll 0.
      const unit = Math.min(w / 20, h * 0.09);
      const ax = 1.05;
      const persp = 9;
      const knobTop = Math.max(h * 0.72, 1.085 * h - 139);
      const cy = knobTop - unit * 0.7;
      const shift = (clock * 0.45) % 7; // keys per second, slow. The pattern repeats every 7 white keys, so the loop is seamless.
      const proj = ([x, y, z]) => {
        const p = rot([x, y, z], ax);
        const f = persp / (persp + p[2]);
        return [w / 2 + p[0] * unit * f, cy + p[1] * unit * f, f];
      };
      const box = (x0, x1, y0, y1, z0, z1) => {
        const P = corners(x0, x1, y0, y1, z0, z1).map(proj);
        g.beginPath();
        EDGES.forEach(([a, b]) => { g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); });
        g.stroke();
      };
      for (let oct = -4; oct <= 4; oct++) {
        OCT.forEach(([off, kind]) => {
          const x = off + oct * 7 + shift - 3.5; // key left edge in key units, centred
          const sx = (x * unit) / w; // -0.5 .. 0.5 across
          if (sx < -0.65 || sx > 0.65) return;
          const fall = Math.max(0, 0.55 * (1 - 0.82 * Math.pow(Math.min(1, Math.abs(sx) * 2), 1.5))); // fainter toward both edges
          g.lineWidth = 1;
          g.strokeStyle = `rgba(198,241,53,${(fall * k).toFixed(3)})`;
          if (kind === 'w') box(x + 0.04, x + 0.96, 0, 0.26, -1.7, 1.7);
          else box(x + 0.02, x + 0.58, -0.26, 0.0, -0.25, 1.7);
        });
      }
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      frame(reduced ? 0.5 : 0.016);
    };

    const loop = (now) => {
      raf = 0;
      if (disposed || !visible || document.hidden) return;
      if (!last) last = now;
      const elapsed = now - last;
      if (elapsed >= 33) {
        const dt = Math.min(0.1, elapsed / 1000);
        last = now;
        clock += dt;
        frame(dt);
      }
      raf = requestAnimationFrame(loop);
    };

    const wake = () => {
      if (!reduced && !disposed && !raf && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    const ro = new ResizeObserver(size);
    ro.observe(c);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) wake();
    });
    io.observe(c);
    const onVis = () => { if (!document.hidden) wake(); };
    document.addEventListener('visibilitychange', onVis);

    size();
    if (reduced) frame(0.5);
    else wake();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduced]);
  return <canvas ref={cv} aria-hidden="true" className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />;
};
