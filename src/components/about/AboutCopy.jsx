import React, { useRef } from 'react';
import { useInView } from '../../utils/aboutMotion';
import { KeywordPreview } from './KeywordPreview';

const MARK = /\{(\w+)\|([^}]*)\}/g;

const renderSentence = (text, soundEnabled) => {
  const out = [];
  let last = 0;
  let m;
  MARK.lastIndex = 0;
  while ((m = MARK.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] === 'star') out.push(<span key={`s${m.index}`} className="ab-star" aria-hidden="true">*</span>);
    else if (m[1] === 'agents') out.push(m[2]);
    else out.push(<KeywordPreview key={`k${m.index}`} id={m[1]} soundEnabled={soundEnabled}>{m[2]}</KeywordPreview>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

// One paragraph. Sentences print in one by one, then the Morse marks tap in under the key words.
export const Paragraph = ({ sentences, armed = true, soundEnabled, className = '', mark = false }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { threshold: 0.3, armed });
  return (
    <p ref={ref} className={`ab ${inView ? 'ab-in' : ''} ${className}`}>
      {mark && <b className="ab-par-mark" aria-hidden="true">// </b>}
      {sentences.map((s, i) => (
        <React.Fragment key={i}>
          <span className="ab-sent" style={{ '--i': i }}>{renderSentence(s, soundEnabled)}</span>
          {' '}
        </React.Fragment>
      ))}
    </p>
  );
};
