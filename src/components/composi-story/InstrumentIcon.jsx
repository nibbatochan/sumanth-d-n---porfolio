// Ported from Composi's InstrumentIcon.tsx (docs/composi-page/references/code/composi/InstrumentIcon.tsx).
import React from 'react';
import { Guitar, HandsClapping } from '@phosphor-icons/react';

// Instruments drawn by Phosphor instead (clear at small sizes)
const PHOSPHOR = {
  clap: HandsClapping,
  taali: HandsClapping,
  guitar: Guitar,
};

// Articulation variants reuse the icon of their base instrument
const ALIAS = {
  violinpizz: 'violin',
  violinspic: 'violin',
  cellopizz: 'cello',
  cellospic: 'cello',
  uprightbass: 'bass',
  ep200: 'wurli',
  cp80: 'piano',
  rbxbass: 'bass',
  fsbsclean: 'eguitar',
  drawbar: 'organ',
  percorgan: 'organ',
  violintrem: 'violin',
  cellotrem: 'cello',
  supersaw: 'sawlead',
  pluck: 'arp',
  leadclassic: 'sawlead',
  pluckfm: 'arp',
  stabsaw: 'stab',
  reese: 'wobble',
  edmkick: 'kick',
  riser: 'trancebass',
  downlifter: 'trancebass',
  impact: 'k808',
  edmsub: 'sub',
  odguitar: 'eguitar',
  glock: 'bell',
  tom: 'cajon',
  tamb: 'shaker',
  vibraphone: 'glock',
  dantranh: 'harp',
  tuba: 'trumpet',
  timpani: 'tom',
  claves: 'rim',
  guiro: 'shaker',
  conga: 'cajon',
  crash: 'hat',
  swleadA: 'sawlead',
  swleadB: 'sawlead',
  swleadC: 'sawlead',
  swpadA: 'pad',
  swpadB: 'pad',
  swbassA: 'trancebass',
  swbassB: 'trancebass',
  swarp: 'arp',
  swkick: 'kick',
  swsnare: 'gsnare',
  lead: 'sawlead',
};

const P = {
  kick: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>,
  snare: <><ellipse cx="12" cy="8.5" rx="9" ry="3" /><path d="M3 8.5v6.5c0 1.7 4 3 9 3s9-1.3 9-3V8.5" /><path d="M7.5 11.2v6.2M12 11.6v6.4M16.5 11.2v6.2" /></>,
  rim: <><ellipse cx="12" cy="15" rx="8" ry="2.6" /><path d="M4 15v3c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-3" /><path d="M5 3.5l8 9" /><path d="M19 3.5l-8 9" /></>,
  hat: <><ellipse cx="12" cy="7" rx="9" ry="1.8" /><ellipse cx="12" cy="9.8" rx="9" ry="1.8" /><path d="M12 11.6V19" /><path d="M7 21.5l8-3" strokeWidth="2.2" /></>,
  shaker: <><rect x="8" y="3" width="8" height="18" rx="4" /><path d="M8 9h8M8 15h8" /></>,
  tabla: <><ellipse cx="7.5" cy="11" rx="4.5" ry="2" /><path d="M3 11v6c0 1.1 2 2 4.5 2s4.5-.9 4.5-2v-6" /><ellipse cx="17" cy="13" rx="3.5" ry="1.6" /><path d="M13.5 13v4.4c0 .9 1.6 1.6 3.5 1.6s3.5-.7 3.5-1.6V13" /></>,
  tablaFill: <><ellipse cx="7.5" cy="11" rx="4.5" ry="2" /><path d="M3 11v6c0 1.1 2 2 4.5 2s4.5-.9 4.5-2v-6" /><ellipse cx="17" cy="13" rx="3.5" ry="1.6" /><path d="M13.5 13v4.4c0 .9 1.6 1.6 3.5 1.6s3.5-.7 3.5-1.6V13" /><path d="M10.5 6l1 1.5M13.5 5l-.5 2M16.5 6.5l-1 1.2" /></>,
  bansuri: <><path d="M2.5 12.5l19-3" strokeWidth="2.4" /><circle cx="8" cy="11.6" r=".9" fill="currentColor" /><circle cx="12" cy="11" r=".9" fill="currentColor" /><circle cx="16" cy="10.4" r=".9" fill="currentColor" /></>,
  tablaBass: <><ellipse cx="12" cy="7.5" rx="7.5" ry="2.5" /><ellipse cx="13.2" cy="7.5" rx="2.4" ry="1" fill="currentColor" /><path d="M4.5 7.5c0 7 2.4 12.5 7.5 12.5s7.5-5.5 7.5-12.5" /></>,
  piano: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M9 6v12M15 6v12" /><path d="M7.5 6v6M12 6v6M16.5 6v6" strokeWidth="2.4" /></>,
  rhodes: <><rect x="3" y="8" width="18" height="9" rx="2" /><path d="M7 8v9M12 8v9M17 8v9" /><path d="M5 5h14" /></>,
  guitar: null,
  nylon: <><path d="M12 12.5c-2.8 0-4.7 1.6-4.7 3.6 0 1.4.9 2.1 1.6 2.7-.6.7-1 1.4-1 2.3 0 1.3 1.8 2.4 4.1 2.4s4.1-1.1 4.1-2.4c0-.9-.4-1.6-1-2.3.7-.6 1.6-1.3 1.6-2.7 0-2-1.9-3.6-4.7-3.6z" /><circle cx="12" cy="17" r="1.7" /><path d="M10.8 12.5V5.5M13.2 12.5V5.5" /><path d="M10.2 5.5V2.2h3.6v3.3" /><path d="M10.8 8.5h2.4M10.8 10.5h2.4" /></>,
  bass: <><path d="M3.5 17.5c-1-2 0-4.5 2-5.5l3-1.5 3.5 3.5-1.5 3c-1 2-3.5 3-5.5 2z" /><path d="M11.5 13L20 4.5" /><path d="M19 3.5l2.5 2.5" strokeWidth="2.6" /><circle cx="6.5" cy="15" r=".9" fill="currentColor" /></>,
  harp: <><path d="M5 20V6c0-1.7 1.3-3 3-3h0c3.5 0 6 2.5 6 6v11" /><path d="M5 20h12" /><path d="M8 7v11M10.5 6v12M13 8v10" /></>,
  flute: <><g transform="rotate(-35 12 12)"><rect x="0.5" y="10.4" width="23" height="3.2" rx="1.6" /><ellipse cx="5" cy="12" rx="1.3" ry="1" /><circle cx="10" cy="12" r=".8" fill="currentColor" /><circle cx="13" cy="12" r=".8" fill="currentColor" /><circle cx="16" cy="12" r=".8" fill="currentColor" /><circle cx="19" cy="12" r=".8" fill="currentColor" /></g></>,
  violin: <><path d="M12 9c-2.4 0-3.8 1.2-3.8 2.8 0 1.2.9 1.9 1.5 2.4-.8.6-1.8 1.5-1.8 3 0 2 1.9 3.3 4.1 3.3s4.1-1.3 4.1-3.3c0-1.5-1-2.4-1.8-3 .6-.5 1.5-1.2 1.5-2.4C15.8 10.2 14.4 9 12 9z" /><path d="M12 9V3" /><path d="M10.6 14.5l.4 3M13.4 14.5l-.4 3" /></>,
  cello: <><path d="M12 7c-3 0-4.8 1.6-4.8 3.8 0 1.5 1 2.3 1.8 2.9-.9.7-2 1.7-2 3.4 0 2.5 2.3 4.3 5 4.3s5-1.8 5-4.3c0-1.7-1.1-2.7-2-3.4.8-.6 1.8-1.4 1.8-2.9C16.8 8.6 15 7 12 7z" /><path d="M12 7V3.2" /><circle cx="12" cy="2.2" r="1.2" /><path d="M12 21.5V23.5" /></>,
  harmonium: <><rect x="3" y="7" width="18" height="11" rx="2" /><path d="M3 12h18" /><path d="M7 12v6M11 12v6M15 12v6M19 12v6" /><path d="M8 7V4h8v3" /></>,
  sax: <><path d="M8 3h3l1 9c0 5 1 7 5 8" /><path d="M17 20a3 3 0 0 0 3-3v-2" /><circle cx="12.5" cy="9" r=".6" /><circle cx="12.8" cy="13" r=".6" /></>,
  pad: <><path d="M7 18h10.5a3.8 3.8 0 0 0 .6-7.5A5.5 5.5 0 0 0 7.3 9.2 4.4 4.4 0 0 0 7 18z" /></>,
  drone: <><path d="M3 12h18" /><path d="M3 8v8M21 8v8" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /></>,
  bell: <><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4z" /><path d="M10 21a2 2 0 0 0 4 0" /></>,
  k808: <><circle cx="12" cy="12" r="9" /><path d="M5.5 12c1.2-4.5 2.4-4.5 3.6 0s2.4 4.5 3.6 0 2.4-4.5 3.6 0 1 2.5 1.2 1.2" /></>,
  taali: null,
  dholak: <><ellipse cx="5" cy="12" rx="2.5" ry="5" /><ellipse cx="19" cy="12" rx="2.5" ry="5" /><path d="M5 7h14M5 17h14" /><path d="M8 7.5l2.5 9M12.5 7.5l2.5 9M10.5 7.5l-2 9M15 7.5l-2 9" opacity=".6" /></>,
  clap: null,
  oh: <><ellipse cx="12" cy="6.5" rx="8" ry="2" /><ellipse cx="12" cy="14.5" rx="8" ry="2" /><path d="M12 16.5V22" /><path d="M3.5 10.5l2 .6M20.5 10.5l-2 .6M12 9.5v2" /></>,
  sub: <><path d="M2 11c3.5-8 6.5-8 10 0s6.5 8 10 0" /><path d="M2 20h20" opacity=".5" /></>,
  stab: <><path d="M13 2L5 13h6l-1 9 8-12h-6z" /></>,
  trumpet: <><path d="M3 9.5l7 1.5v2l-7 1.5z" /><path d="M10 12h9a2 2 0 0 1 0 4h-4" /><path d="M13 12v-2M16 12v-2" /></>,
  eguitar: <><path d="M4 18c-1-2 0-4 2-5l3-1.5 3.5 3.5-1.5 3c-1 2-3.5 3-5.5 2z" /><path d="M12 12.5L20 4.5" /><path d="M19 3.5l2 2" /><path d="M6.5 15.5h2M8 13.5h2" /></>,
  kalimba: <><rect x="5" y="8" width="14" height="12" rx="2" /><path d="M8 8V3M10.5 8V5M13.5 8V4M16 8V6" /><circle cx="12" cy="15" r="1.5" /></>,
  harmonica: <><rect x="2" y="8" width="20" height="8" rx="2" /><path d="M6 12h.01M9 12h.01M12 12h.01M15 12h.01M18 12h.01" strokeWidth="2" /></>,
  banjo: <><circle cx="8" cy="16" r="5" /><circle cx="8" cy="16" r="2" /><path d="M11.5 12.5L20 4" /><path d="M19 3l2 2" /></>,
  shamisen: <><rect x="3" y="15" width="7" height="6" rx="1.5" /><path d="M8 16L21 3" /><path d="M18 3h3v3" /></>,
  accordion: <><rect x="2" y="6" width="5" height="12" rx="1" /><rect x="17" y="6" width="5" height="12" rx="1" /><path d="M7 7v10M10 8v8M13 8v8M17 7v10" /></>,
  steelpan: <><ellipse cx="12" cy="8" rx="9" ry="3" /><path d="M3 8v8c0 1.7 4 3 9 3s9-1.3 9-3V8" /><ellipse cx="9" cy="8" rx="2" ry=".8" /><ellipse cx="15" cy="8" rx="2" ry=".8" /></>,
  choir: <><circle cx="12" cy="8" r="3" /><circle cx="5.5" cy="10" r="2" /><circle cx="18.5" cy="10" r="2" /><path d="M6 20c0-3.5 2.5-6 6-6s6 2.5 6 6" /></>,
  cajon: <><rect x="5" y="4" width="14" height="16" rx="2" /><circle cx="12" cy="12" r="3" /></>,
  fiddle: <><path d="M12 8c-2.4 0-3.8 1.2-3.8 2.8 0 1.2.9 1.9 1.5 2.4-.8.6-1.8 1.5-1.8 3 0 2 1.9 3.3 4.1 3.3s4.1-1.3 4.1-3.3c0-1.5-1-2.4-1.8-3 .6-.5 1.5-1.2 1.5-2.4C15.8 9.2 14.4 8 12 8z" /><path d="M5 20L19 6" /></>,
  tenorsax: <><path d="M7 3h3l1.5 10c.3 4 2 6 6 6.5" /><path d="M17 19.5a3 3 0 0 0 3.5-3v-3" /><circle cx="12" cy="8" r=".6" /><circle cx="12.5" cy="12" r=".6" /></>,
  ride: <><ellipse cx="12" cy="9" rx="10" ry="2.5" /><path d="M12 11.5V21" /><circle cx="12" cy="9" r="1" fill="currentColor" /></>,
  sawlead: <><path d="M2 17l5-10v10l5-10v10l5-10v10" /><path d="M2 20h20" opacity=".5" /></>,
  organ: <><rect x="3" y="9" width="18" height="10" rx="1.5" /><path d="M7 9v10M11 9v10M15 9v10M19 9v10" /><path d="M5 5h14M7 7h10" /></>,
  sitar: <><circle cx="7" cy="17" r="4" /><path d="M10 14L20.5 3.5" /><path d="M13 11.5l2 2M16 8.5l2 2" /><path d="M19 3l2 2" /></>,
  shehnai: <><path d="M5 20L16 9" strokeWidth="2.2" /><path d="M16 9l3.5-3.5 1.5 1.5L17.5 10.5z" /><circle cx="9" cy="16" r=".7" fill="currentColor" /><circle cx="12" cy="13" r=".7" fill="currentColor" /></>,
  arp: <><path d="M3 19h4v-5h4v-5h4V4h6" /></>,
  synthbass: <><path d="M2 17h5V7h5v10h5V7h5" /><path d="M2 21h20" opacity=".5" /></>,
  analoglead: <><path d="M2 12l5-7 5 14 5-14 5 7" /></>,
  warmpad: <><circle cx="12" cy="12" r="3.6" /><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" /></>,
  synthstrings: <><path d="M3 8h18M3 12h18M3 16h18" opacity=".55" /><path d="M7 21L17 3" /></>,
  vocal: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  gsnare: <><ellipse cx="12" cy="9" rx="8" ry="2.8" /><path d="M4 9v6c0 1.6 3.6 2.8 8 2.8s8-1.2 8-2.8V9" /><path d="M12 20.5h8M12 22h5" opacity=".6" /></>,
  trancebass: <><path d="M2 14l4-7v10l4-10v10l4-10v10l4-7" /><path d="M2 21h20" /></>,
  voctone: <><path d="M4 5h16v11h-8l-4 4v-4H4z" /><path d="M8 10v2M12 8v6M16 10v2" /></>,
  strum: <><path d="M5 3v18M9 3v18M13 3v18M17 3v18" /><path d="M3 15c5-3 13-3 18 0" /><path d="M19 5l-3 6 3-1-2 6" opacity=".7" /></>,
  cowbell: <><path d="M7 5h10l2.5 14h-15z" /><path d="M8 5l1-2h6l1 2" /><path d="M9 11h6" /></>,
  dustypiano: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M9 6v12M15 6v12" /><path d="M7.5 6v6M12 6v6M16.5 6v6" strokeWidth="2.4" /></>,
  dustyrhodes: <><rect x="3" y="8" width="18" height="9" rx="2" /><path d="M7 8v9M12 8v9M17 8v9" /><path d="M5 5h14" /></>,
  wurli: <><rect x="3" y="8" width="18" height="9" rx="2" /><path d="M8 8v9M13 8v9M18 8v9" /><path d="M6 4.5h4M14 4.5h4" /></>,
  mutedguitar: <><path d="M12 12.5c-2.8 0-4.7 1.6-4.7 3.6 0 1.4.9 2.1 1.6 2.7-.6.7-1 1.4-1 2.3 0 1.3 1.8 2.4 4.1 2.4s4.1-1.1 4.1-2.4c0-.9-.4-1.6-1-2.3.7-.6 1.6-1.3 1.6-2.7 0-2-1.9-3.6-4.7-3.6z" /><path d="M10.8 12.5V5.5M13.2 12.5V5.5" /><path d="M10.2 5.5V2.2h3.6v3.3" /><path d="M9 16h6" strokeWidth="2.6" /></>,
  mutetrumpet: <><path d="M3 9.5l7 1.5v2l-7 1.5z" /><path d="M10 12h9a2 2 0 0 1 0 4h-4" /><path d="M13 12v-2M16 12v-2" /><path d="M3 9.5l-1.8-1.2v6.4L3 13.5" /></>,
  dustybass: <><path d="M3.5 17.5c-1-2 0-4.5 2-5.5l3-1.5 3.5 3.5-1.5 3c-1 2-3.5 3-5.5 2z" /><path d="M11.5 13L20 4.5" /><path d="M19 3.5l2.5 2.5" strokeWidth="2.6" /><path d="M4 21.5h9" opacity=".5" /></>,
  vinyl: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 6a6 6 0 0 1 6 6" opacity=".7" /></>,
  wobble: <><path d="M4 10v4M8 8v8M12 4v16M16 8v8M20 10v4" /></>,
};

export const INST_NAME = {
  violinpizz: 'Violin pizz', violinspic: 'Violin spiccato', cellopizz: 'Cello pizz', cellospic: 'Cello spiccato', uprightbass: 'Upright bass', ep200: 'Wurlitzer EP', cp80: 'CP80 e-grand', rbxbass: 'Finger bass', fsbsclean: 'Clean guitar', drawbar: 'Drawbar organ', percorgan: 'Percussive organ', violintrem: 'Violin tremolo', cellotrem: 'Cello tremolo', supersaw: 'Supersaw', pluck: 'Pluck', reese: 'Reese bass', edmkick: 'EDM kick', riser: 'Riser', downlifter: 'Downlifter', impact: 'Impact', edmsub: 'EDM sub', odguitar: 'Overdriven guitar', glock: 'Glockenspiel', tom: 'Toms', tamb: 'Tambourine',
  kick: 'Kick', snare: 'Snare', rim: 'Rim', hat: 'Hi-hat', shaker: 'Shaker', tabla: 'Tabla', tablaBass: 'Tabla bass', tablaFill: 'Tabla fill', bansuri: 'Bansuri', dustypiano: 'Dusty piano', dustyrhodes: 'Dusty Rhodes', vinyl: 'Vinyl crackle', wurli: 'Wurlitzer', dholak: 'Dholak', taali: 'Taali (claps)', mutedguitar: 'Muted guitar', mutetrumpet: 'Muted trumpet', dustybass: 'Warm bass',
  k808: '808 kick', vibraphone: 'Vibraphone', dantranh: 'Zither (dan tranh)', tuba: 'Tuba', timpani: 'Timpani', claves: 'Claves', guiro: 'Guiro', conga: 'Conga', crash: 'Crash cymbal', clap: 'Clap', oh: 'Open hat', sub: '808 sub', stab: 'Stab',
  piano: 'Piano', rhodes: 'Rhodes', guitar: 'Guitar', nylon: 'Nylon guitar', bass: 'Bass', harp: 'Harp', flute: 'Flute',
  violin: 'Violin', cello: 'Cello', harmonium: 'Harmonium', sax: 'Sax', pad: 'Pad', drone: 'Drone', bell: 'Bells',
  trumpet: 'Trumpet', eguitar: 'Electric guitar', kalimba: 'Kalimba', harmonica: 'Mouth organ', banjo: 'Banjo', shamisen: 'Shamisen',
  accordion: 'Accordion', steelpan: 'Steelpan', choir: 'Choir', cajon: 'Cajon', wobble: 'Wobble bass', cowbell: 'Cowbell', fiddle: 'Fiddle', tenorsax: 'Tenor sax', ride: 'Ride', sawlead: 'Saw lead', organ: 'Organ', sitar: 'Sitar', shehnai: 'Shehnai', arp: 'Arp pluck', synthbass: 'Synth bass', analoglead: 'Analog lead', warmpad: 'Warm pad', synthstrings: 'Synth strings', vocal: 'Vocal ooh', gsnare: 'Gated snare', strum: 'Strum', trancebass: 'Trance bass', leadclassic: 'Lead: classic saw', pluckfm: 'Pluck: FM bell', stabsaw: 'Stab: saw chord', swleadA: 'Retro lead A', swleadB: 'Retro brass B', swleadC: 'Retro hollow C', swpadA: 'Retro pad A', swpadB: 'String machine B', swbassA: 'Retro bass A', swbassB: 'Retro bass B', swarp: 'Retro arp', swkick: 'Retro kick', swsnare: 'Retro gated snare', voctone: 'Vocal tone',
};

export const INSTRUMENT_NAMES = Object.keys(INST_NAME);

const resolveKey = (raw) => {
  if (!raw) return 'kick';
  const s = String(raw);
  if (s in PHOSPHOR || s in ALIAS || s in P) return s;
  const lower = s.toLowerCase();
  if (lower in PHOSPHOR || lower in ALIAS || lower in P) return lower;
  return 'kick';
};

export function InstrumentIcon({ name, inst, size = 18, className = '' }) {
  const key = resolveKey(name ?? inst);
  const iconClass = className ? `shrink-0 overflow-hidden ${className}` : 'shrink-0 overflow-hidden';
  const Ph = PHOSPHOR[key];
  if (Ph) return <Ph size={size} weight="regular" className={iconClass} aria-hidden="true" />;
  const shapeKey = ALIAS[key] ?? key;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={iconClass}
      aria-hidden="true"
    >
      {P[shapeKey] ?? P.kick}
    </svg>
  );
}
