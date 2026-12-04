import React, { useEffect, useRef } from 'react';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { renderCatSprite, renderMantisSniper } from './sprites/gameSprites';

// Draws one of the game's canvas sprites. `still` draws once. Otherwise it counts frames at 60 fps while on screen.
export const SpriteCanvas = ({ draw, w, h, scale = 2, still = false, className = '' }) => {
  const cv = useRef(null);
  const seen = useInView(cv, { threshold: 0.01, once: false });
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const c = cv.current;
    if (!c || !seen) return undefined;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let f = 0;
    const loop = () => {
      g.clearRect(0, 0, w, h);
      draw(g, f);
      if (!reduced && !still) { f += 1; raf = requestAnimationFrame(loop); }
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [seen, draw, w, h, reduced, still]);
  return <canvas ref={cv} width={w} height={h} className={className} style={{ width: w * scale, height: h * scale, imageRendering: 'pixelated' }} aria-hidden="true" />;
};

// Stable draw functions (SpriteCanvas re-runs its effect when `draw` changes).
const catDraws = {};
// The sprite spans x -12 to 38 and y -16 to 26 around its origin (tail, hats, head), so the origin sits at x 14 to keep the tail inside a 56 px canvas.
export const catWith = (accessory, run = false) => {
  const k = accessory + (run ? ':run' : '');
  if (!catDraws[k]) catDraws[k] = (g, f) => renderCatSprite(g, 14, 20, true, 0, run ? f : 0, false, accessory, 0);
  return catDraws[k];
};
export const drawMantis = (g, frame) => renderMantisSniper(g, { x: 4, y: 4, w: 36, h: 32, frame, actionState: 'walk' });
