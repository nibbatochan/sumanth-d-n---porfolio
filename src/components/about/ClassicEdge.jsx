import React from 'react';

// Marching dashes and blinking corners around a frame.
export const ClassicEdge = () => (
  <span className="ab-edge" aria-hidden="true">
    <svg className="ab-march"><rect /></svg>
    <span className="ab-corner" data-c="tl">┌</span>
    <span className="ab-corner" data-c="tr">┐</span>
    <span className="ab-corner" data-c="br">┘</span>
    <span className="ab-corner" data-c="bl">└</span>
  </span>
);

