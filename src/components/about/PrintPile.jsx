import React, { useEffect, useRef, useState } from 'react';

// Where a print sits by depth in the pile: top is near straight, the rest are nudged and turned.
const POSE = [
  { x: 0, y: 0, r: 0 },
  { x: 20, y: -10, r: 5 },
  { x: -22, y: -14, r: -6 },
  { x: 14, y: -22, r: 8 }
];
const BOX_W = 0.9; // widest a print may be, as a share of the frame
const BOX_H = 0.9; // tallest a print may be

// Fit a picture of w x h into the box without cropping it. Frame is square.
const fit = (w, h) => {
  const a = Math.min(1.5, Math.max(0.85, w / h)); // tall pictures are cropped a little so they read wider
  let hf = BOX_H;
  let wf = hf * a;
  if (wf > BOX_W) { wf = BOX_W; hf = wf / a; }
  return { wf, hf };
};

// A pile of prints, each at its own size and tilt. While `active`, the top print slides off,
// drops to the bottom of the pile and the next one takes its place.
export const PrintPile = ({ items, active, flipRef }) => {
  const [order, setOrder] = useState(() => items.map((_, i) => i));
  const [out, setOut] = useState(-1);
  const busy = useRef(false);
  const orderRef = useRef(order);
  orderRef.current = order;

  // Send the top print to the back. `fast` is for a click: it should feel instant.
  const flip = (fast) => {
    if (busy.current) return;
    busy.current = true;
    setOut(orderRef.current[0]);
    setTimeout(() => {
      setOrder((o) => [...o.slice(1), o[0]]);
      setOut(-1);
      setTimeout(() => { busy.current = false; }, 360);
    }, fast ? 220 : 320);
  };
  if (flipRef) flipRef.current = flip;

  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => flip(false), 2200);
    return () => clearInterval(t);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="ab-img">
      {order.map((idx, depth) => {
        const it = items[idx];
        const { wf, hf } = fit(it.w, it.h);
        const p = POSE[Math.min(depth, POSE.length - 1)];
        const tilt = p.r + (idx % 2 ? 2 : -2); // each print has its own lean
        const leaving = out === idx;
        return (
          <div
            key={it.src}
            className="ab-print"
            data-out={leaving}
            style={{
              width: `${wf * 100}%`,
              height: `${hf * 100}%`,
              left: `${((1 - wf) / 2) * 100}%`,
              top: `${((1 - hf) / 2) * 100}%`,
              zIndex: items.length - depth,
              transform: leaving ? 'translate(108%, -4%) rotate(9deg)' : `translate(${p.x}px, ${p.y}px) rotate(${tilt}deg)`,
              opacity: depth > 3 && !leaving ? 0 : 1
            }}
          >
            <img src={it.src} alt="" draggable="false" loading="lazy" />
          </div>
        );
      })}
    </div>
  );
};
