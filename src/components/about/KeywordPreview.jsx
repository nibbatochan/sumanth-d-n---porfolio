import React, { useEffect, useId, useRef, useState } from 'react';
import { playSound } from '../../utils/sound';
import { useTypedLines } from '../../utils/aboutMotion';

// Hover popups: a small window that prints ASCII, line by line.
const PREVIEWS = {
  nokia: {
    title: 'NOKIA.EXE',
    ms: 60,
    lines: [' .-------.', ' | [###] |', ' |  <3   |', ' | 1 2 3 |', " '-------'", ' :)  *  ~  <3']
  },
  cycle: {
    title: 'NEW.MEDIUM',
    ms: 55,
    lines: ['> pencil', '> pen', '> book', '> phone', '> desktop', '> AI', '> ???_']
  }
};

const Body = ({ cfg }) => {
  const lines = useTypedLines(cfg.lines, true, cfg.ms);
  return (
    <pre className="ab-pop-pre">
      {lines.map((l, i) => (i < lines.length ? l : '')).join(String.fromCharCode(10)) || ' '}
    </pre>
  );
};

// A key word that opens a small ASCII window when the reader hovers, focuses or taps it.
export const KeywordPreview = ({ id, children, soundEnabled }) => {
  const cfg = PREVIEWS[id];
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const tipId = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  if (!cfg) return <span>{children}</span>;

  const show = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setOpen((was) => {
        if (!was) playSound('pop', soundEnabled);
        return true;
      });
    }, 60);
  };
  const hide = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 70);
  };

  return (
    <span
      className="ab-kw"
      tabIndex={0}
      role="button"
      aria-describedby={open ? tipId : undefined}
      aria-expanded={open}
      data-open={open}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={() => (open ? hide() : show())}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
    >
      {children}
      {id === 'cycle' && (
        <span className="ab-cycle" aria-hidden="true">
          {['pencil', 'pen', 'book', 'phone', 'desktop', 'AI'].map((w, i) => (<span key={w} style={{ '--c': i }}>[{w}]</span>))}
        </span>
      )}
      <span id={tipId} role="tooltip" className="ab-pop ab-win" data-hot={open}>
        <span className="ab-bar"><b>{cfg.title}</b><i /><span className="ab-rec" aria-hidden="true" /></span>
        {open && <Body cfg={cfg} />}
      </span>
    </span>
  );
};
