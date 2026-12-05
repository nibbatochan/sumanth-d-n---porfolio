import React, { useEffect, useRef } from 'react';

// A quiet background: a few thin lime sound-wave lines that move slowly across the hero. No glyphs, no grid.
export const WaveBg = ({ reduced = false, className = '' }) => {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current; const g = c.getContext('2d'); let raf = 0; let last = 0; let t = 0; let w = 0; let h = 0; let vis = true;
    const size = () => { const dpr = Math.min(window.devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const ro = new ResizeObserver(size); ro.observe(c); size();
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }); io.observe(c);
    const draw = () => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const y0 = h * (0.22 + i * 0.09); g.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const env = Math.sin((x / w) * Math.PI); // quiet at both edges
          const y = y0 + env * (Math.sin(x * 0.006 + t * 0.5 + i * 0.7) * 16 + Math.sin(x * 0.015 - t * 0.35 + i) * 7);
          if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.strokeStyle = `rgba(198,241,53,${0.1 - i * 0.008})`; g.lineWidth = 1; g.stroke();
      }
    };
    const loop = (now) => { raf = requestAnimationFrame(loop); if (!vis || now - last < 33) return; last = now; t += 0.033; draw(); };
    if (reduced) draw(); else raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [reduced]);
  return <canvas ref={cv} aria-hidden="true" className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />;
};
