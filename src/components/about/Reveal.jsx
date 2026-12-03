import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useInView } from '../../utils/aboutMotion';

// The About section stamps `t0` when its first block starts playing. A block with `after` then waits until t0 + after,
// so the photo, words, experience and tools come in as one story, yet a block reached by an anchor link never waits.
export const SeqContext = createContext({ t0: 0 });

// Fades and lifts its children in the first time they scroll into view. `delay` staggers siblings, `from` sets the direction.
export const Reveal = ({ children, delay = 0, after = 0, from = 24, threshold = 0.25, armed = true, className = '', as: Tag = 'div', ...rest }) => {
  const ref = useRef(null);
  const seq = useContext(SeqContext);
  const seen = useInView(ref, { threshold, armed });
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!seen) return undefined;
    const wait = seq.t0 && after ? Math.max(0, seq.t0 + after - performance.now()) : 0;
    const t = setTimeout(() => setGo(true), wait);
    return () => clearTimeout(t);
  }, [seen, after, seq]);
  return (
    <Tag ref={ref} className={`ab-rev ${go ? 'ab-in' : ''} ${className}`} style={{ '--d': `${delay}ms`, '--ry': `${from}px` }} {...rest}>
      {children}
    </Tag>
  );
};
