import React, { useEffect, useRef } from 'react';

// Five wireframe 3D nodes, one for each row of the hero card. They turn slowly and travel left to right as `t` (0..1) grows.
const ROWS = [[0, 4, 8, 12], [4, 12], [2, 6, 10, 14], [2, 3, 6, 10, 11, 14], [0, 3, 6, 8, 11, 13]];
const rot = ([x, y, z], ax, ay) => {
  const cy = Math.cos(ay); const sy = Math.sin(ay); const cx = Math.cos(ax); const sx = Math.sin(ax);
  const x1 = x * cy + z * sy; const z1 = -x * sy + z * cy; const y1 = y * cx - z1 * sx; const z2 = y * sx + z1 * cx;
  return [x1, y1, z2];
};
const box = (w, h, d) => [[-w, -h, -d], [w, -h, -d], [w, h, -d], [-w, h, -d], [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

export const WireNodes = ({ t, className = '' }) => {
  const cv = useRef(null); const tRef = useRef(t); tRef.current = t; const sm = useRef(0);
  useEffect(() => {
    const c = cv.current; const g = c.getContext('2d'); let raf = 0; let last = 0; let time = 0; let w = 0; let h = 0;
    const size = () => { const dpr = Math.min(window.devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const ro = new ResizeObserver(size); ro.observe(c); size();
    const proj = (p, cx, cy, s) => { const k = 3.2 / (3.2 + p[2]); return [cx + p[0] * s * k, cy + p[1] * s * k]; };
    const draw = (now) => {
      raf = requestAnimationFrame(draw); if (now - last < 33) return; last = now; time += 0.033;
      g.clearRect(0, 0, w, h); sm.current += (tRef.current - sm.current) * 0.06; const tt = sm.current; if (tt <= 0.001) return;
      ROWS.forEach((steps, i) => {
        const k = Math.min(1, Math.max(0, tt * 1.45 - i * 0.1)); if (k <= 0) return;
        const cx = -0.12 * w + k * 1.24 * w; const cy = h * (0.5 + (i - 2) * 0.07 + Math.sin(time * 0.8 + i) * 0.015);
        const s = Math.min(w, 1400) * 0.075; const ay = time * 0.3 + i * 0.7; const ax = 0.45;
        const draw3 = (pts, edges) => edges.forEach(([a, b]) => { const A = proj(rot(pts[a], ax, ay), cx, cy, s); const B = proj(rot(pts[b], ax, ay), cx, cy, s); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); });
        g.lineWidth = 1; g.strokeStyle = 'rgba(198,241,53,0.85)'; g.shadowColor = '#c6f135'; g.shadowBlur = 8;
        g.beginPath(); draw3(box(2.6, 0.5, 0.7), EDGES); g.stroke();
        // sixteen cell lines on the top face, lit cells as small cubes
        g.shadowBlur = 0; g.strokeStyle = 'rgba(198,241,53,0.28)'; g.beginPath();
        for (let n = 1; n < 16; n++) { const x = -2.6 + (5.2 * n) / 16; const a = proj(rot([x, -0.5, -0.7], ax, ay), cx, cy, s); const b = proj(rot([x, -0.5, 0.7], ax, ay), cx, cy, s); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
        g.stroke(); g.strokeStyle = 'rgba(198,241,53,0.95)'; g.beginPath();
        steps.forEach((n) => { const x = -2.6 + (5.2 * (n + 0.5)) / 16; const small = box(0.14, 0.14, 0.26).map(([a, b, d]) => [a + x, b - 0.64, d]); draw3(small, EDGES); });
        g.stroke();
      });
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={cv} aria-hidden="true" className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />;
};
