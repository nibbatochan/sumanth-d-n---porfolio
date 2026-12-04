// Quiet ASCII field. Content stays the hero: use at low opacity, with a faded mask.
// Source: 21st.dev "Background ASCII Dither" by nikolas-sapa (id 32067), adapted. Author licence not stated: check before shipping.
// 30 fps cap, pauses off screen and on a hidden tab, sizes in CSS px (safe under html zoom), accent only on the densest glyphs, one still frame for reduced motion.
import React, { useEffect, useRef } from 'react';

const RAMP = ' .:-=+*#%@';

const noise = (x, y, t) => {
  const v = Math.sin(x * 1.7 + t * 0.6) + Math.sin(y * 2.3 - t * 0.4) + Math.sin((x + y) * 1.1 + t * 0.25) + Math.sin(Math.hypot(x - 6, y - 4) * 1.9 - t * 0.7);
  return v / 8 + 0.5;
};

export function AsciiField({ cell = 14, radius = 120, accent = '#EA580C', reduced = false, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext('2d');
    let raf = 0; let t = 0; let cols = 0; let rows = 0; let w = 0; let h = 0; let last = 0; let on = true;
    const cur = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    let fg = getComputedStyle(cv).color;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight; // CSS px, so html zoom does not change the cell size
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / cell); rows = Math.ceil(h / cell);
      ctx.font = `${cell * 0.85}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      cur.x += (cur.tx - cur.x) * 0.12; cur.y += (cur.ty - cur.y) * 0.12;
      const r2 = radius * radius;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          let lum = Math.pow(noise(gx * 0.35 + t * 0.22, gy * 0.35, t), 1.7);
          const px = gx * cell + cell / 2; const py = gy * cell + cell / 2;
          const dx = px - cur.x; const dy = py - cur.y; const d2 = dx * dx + dy * dy;
          if (d2 < r2 * 4) lum = Math.min(1, lum + Math.exp(-d2 / r2) * 0.7);
          const ch = RAMP[Math.floor(lum * (RAMP.length - 1))];
          if (ch === ' ') continue;
          ctx.globalAlpha = 0.25 + lum * 0.75;
          ctx.fillStyle = lum > 0.82 ? accent : fg; // accent only on the densest glyphs
          ctx.fillText(ch, px, py);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!on || document.hidden || now - last < 33) return; // 30 fps cap
      last = now; t += 0.034; draw();
    };

    const onMove = (e) => {
      const r = cv.getBoundingClientRect();
      const k = w / r.width; // visual px to CSS px (zoom)
      cur.tx = (e.clientX - r.left) * k; cur.ty = (e.clientY - r.top) * k;
    };
    const onLeave = () => { cur.tx = -1e4; cur.ty = -1e4; };
    const mo = new MutationObserver(() => { fg = getComputedStyle(cv).color; if (reduced) draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; });
    io.observe(cv);

    size(); fg = getComputedStyle(cv).color;
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerleave', onLeave);
    if (reduced) draw(); else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf); mo.disconnect(); io.disconnect();
      window.removeEventListener('resize', size); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerleave', onLeave);
    };
  }, [cell, radius, accent, reduced]);
  return <canvas ref={ref} aria-hidden="true" className={`block w-full h-full ${className}`} />;
}

