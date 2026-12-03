import React, { useEffect, useRef, useState } from 'react';

const W = 264;
const H = 330;

const H_RUN = '+-=-'.repeat(70);
const V_RUN = Array.from({ length: 160 }, (_, i) => '+-=-'[i % 4]).join(String.fromCharCode(10));

// Border drawn in characters, marching around the frame. It speeds up and lights up when the frame is hot.
export const FrameEdge = () => (
  <span className="ab-ab" aria-hidden="true">
    <span className="ab-ab-t"><i>{H_RUN}</i></span>
    <span className="ab-ab-b"><i>{H_RUN}</i></span>
    <span className="ab-ab-l"><i>{V_RUN}</i></span>
    <span className="ab-ab-r"><i>{V_RUN}</i></span>
    <b data-c="tl">+</b><b data-c="tr">+</b><b data-c="bl">+</b><b data-c="br">+</b>
  </span>
);

// Stand-in portrait: a lit bust, so the dither has real form to show before the real photo arrives.
export const drawPlaceholder = (ctx) => {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#080604');
  bg.addColorStop(1, '#1c1108');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const rim = ctx.createRadialGradient(W * 0.85, H * 0.3, 10, W * 0.85, H * 0.3, W * 0.9);
  rim.addColorStop(0, 'rgba(251,191,36,0.42)');
  rim.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, W, H);
  const body = ctx.createLinearGradient(W * 0.2, 0, W * 0.9, 0);
  body.addColorStop(0, '#2a2018');
  body.addColorStop(1, '#e0a95a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(W * 0.08, H);
  ctx.quadraticCurveTo(W * 0.12, H * 0.66, W * 0.38, H * 0.62);
  ctx.lineTo(W * 0.62, H * 0.62);
  ctx.quadraticCurveTo(W * 0.88, H * 0.66, W * 0.92, H);
  ctx.closePath();
  ctx.fill();
  const head = ctx.createRadialGradient(W * 0.56, H * 0.32, 8, W * 0.5, H * 0.38, W * 0.3);
  head.addColorStop(0, '#fff0d2');
  head.addColorStop(1, '#7a5a3a');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.4, W * 0.2, H * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#050403';
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.27, W * 0.21, H * 0.12, 0, Math.PI, 0);
  ctx.fill();
};

export const PhotoFrame = ({ src }) => {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(!src);
  useEffect(() => {
    if (!failed) return;
    const canvas = canvasRef.current;
    canvas.width = W;
    canvas.height = H;
    drawPlaceholder(canvas.getContext('2d'));
  }, [failed]);

  return (
    <figure className="ab ab-photo m-0">
      <div className="ab-win ab-grain">
        <FrameEdge />
        <div className="ab-bar">
          <b>ME.EXE</b><i /><span className="ab-rec" aria-hidden="true" />
        </div>
        <div className="ab-photo-stage">
          {failed
            ? <canvas ref={canvasRef} className="ab-photo-real" role="img" aria-label="Placeholder portrait of Sumanth" />
            : <img src={src} alt="Sumanth" className="ab-photo-real" onError={() => setFailed(true)} />}
        </div>
      </div>
    </figure>
  );
};
