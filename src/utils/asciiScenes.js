// ASCII scene engine for the About section.
// Each scene draws into a character grid. frame(step) is deterministic, so a scene can be
// played, paused, or driven by scroll. Shading uses a 4x4 Bayer matrix, so gradients read as dither.

export const RAMP = ' .·:=+*#%@';
export const bayer4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// value 0..1 -> one ramp character, dithered by position
export const shade = (v, x, y) => {
  const n = RAMP.length - 1;
  const f = Math.max(0, Math.min(1, v)) * n;
  const lo = Math.floor(f);
  const t = (bayer4[y & 3][x & 3] + 0.5) / 16;
  return RAMP[Math.min(n, lo + (f - lo > t ? 1 : 0))];
};

class Grid {
  constructor(c, r) {
    this.c = c;
    this.r = r;
    this.d = new Array(c * r).fill(' ');
  }
  set(x, y, ch) {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px >= 0 && px < this.c && py >= 0 && py < this.r) this.d[py * this.c + px] = ch;
  }
  text(x, y, s) {
    for (let i = 0; i < s.length; i += 1) this.set(x + i, y, s[i]);
  }
  fill(fn) {
    for (let y = 0; y < this.r; y += 1) {
      for (let x = 0; x < this.c; x += 1) this.d[y * this.c + x] = fn(x, y);
    }
  }
  toString() {
    let out = '';
    for (let y = 0; y < this.r; y += 1) {
      out += this.d.slice(y * this.c, (y + 1) * this.c).join('');
      if (y < this.r - 1) out += '\n';
    }
    return out;
  }
}

const STEPS = 24;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const bezier = (p0, p1, p2, n) => {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const u = 1 - t;
    pts.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
    ]);
  }
  return pts;
};

// ---------- GAMING: two blades cross, trails fade, sparks burst ----------
const gaming = (cols, rows) => {
  const sx = cols / 44;
  const sy = rows / 20;
  const P = (x, y) => [x * sx, y * sy];
  const N = 46;
  const a1 = bezier(P(3, 2), P(28, 1), P(40, 17), N);
  const a2 = bezier(P(40, 2), P(16, 1), P(4, 17), N);

  const trail = (g, pts, head, boost = 0) => {
    for (let i = 0; i <= head && i < pts.length; i += 1) {
      const [x, y] = pts[i];
      const age = head - i + boost;
      if (age > 18) { if (i % 3 === 0) g.set(x, y, '.'); continue; }
      g.set(x, y, age < 2 ? '@' : age < 5 ? '#' : age < 8 ? '*' : age < 12 ? '+' : ':');
      if (age < 6) g.set(x, y + 1, age < 2 ? '#' : '*');
    }
  };
  const faint = (g, pts) => pts.forEach(([x, y], i) => { if (i % 2 === 0) g.set(x, y, '·'); });
  const hilts = (g) => {
    [a1[0], a2[0]].forEach(([x, y]) => { g.set(x, y, '#'); g.set(x + 1, y, '='); g.set(x - 1, y, '='); });
  };
  const cx = cols / 2;
  const cy = rows / 2 - 0.5;

  const make = (s) => {
    const g = new Grid(cols, rows);
    if (s < 6) {
      trail(g, a1, Math.floor(((s + 1) / 6) * (N - 1)));
    } else if (s < 12) {
      trail(g, a1, N - 1, (s - 5) * 3);
      trail(g, a2, Math.floor(((s - 5) / 6) * (N - 1)));
    } else if (s < 16) {
      faint(g, a1);
      faint(g, a2);
      const r = (s - 11) * 3.4;
      for (let k = 0; k < 12; k += 1) {
        const ang = (k * Math.PI) / 6;
        g.set(cx + Math.cos(ang) * r * 1.7, cy + Math.sin(ang) * r * 0.85, k % 2 ? '*' : '+');
        g.set(cx + Math.cos(ang) * r * 0.9, cy + Math.sin(ang) * r * 0.45, '.');
      }
      g.set(cx, cy, '@');
    } else if (s === 16) {
      g.fill((x, y) => shade(0.8 + 0.2 * Math.sin(x * 0.8 + y), x, y));
    } else {
      faint(g, a1);
      faint(g, a2);
      g.set(cx, cy, '+');
    }
    hilts(g);
    return g.toString();
  };
  const idle = () => {
    const g = new Grid(cols, rows);
    faint(g, a1);
    faint(g, a2);
    hilts(g);
    g.set(cx, cy, '+');
    return g.toString();
  };
  return { steps: STEPS, idle, frame: make };
};

// ---------- ANIME: speed lines, impact flash, a blinking eye ----------
const anime = (cols, rows) => {
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const rx = cols * 0.38;
  const ry0 = rows * 0.36;

  const eye = (g, open, s) => {
    const ox = Math.round(Math.sin(s * 0.55) * 2);
    if (open < 0.22) {
      for (let x = Math.round(cx - rx); x <= Math.round(cx + rx); x += 1) g.set(x, cy, '=');
      for (let k = -3; k <= 3; k += 1) g.set(cx + k * (rx / 3.4), cy + 1, '\\');
      return;
    }
    const ry = ry0 * open;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const u = (x - cx) / rx;
        const v = (y - cy) / ry;
        const d = u * u + v * v;
        if (d > 1.04) continue;
        if (d > 0.8) { g.set(x, y, '#'); continue; }
        const iu = (x - cx - ox) / (rx * 0.32);
        const iv = (y - cy) / Math.max(1.6, ry * 0.62);
        const di = iu * iu + iv * iv;
        if (di <= 0.2) g.set(x, y, '@');
        else if (di <= 1) g.set(x, y, shade(0.35 + di * 0.4, x, y));
        else if ((x + y) % 7 === 0) g.set(x, y, '·');
      }
    }
    g.set(cx + ox + 2, cy - 1, '@');
    g.set(cx + ox + 3, cy - 1, '@');
  };

  const rays = (g, s) => {
    const R = cols * 0.8;
    const reach = ((s + 1) / 4) * 0.55;
    for (let k = 0; k < 28; k += 1) {
      const a = (k / 28) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      let deg = (Math.atan2(dy * 0.5, dx) * 180) / Math.PI;
      deg = (deg + 180) % 180;
      const ch = deg < 22.5 || deg >= 157.5 ? '-' : deg < 67.5 ? '\\' : deg < 112.5 ? '|' : '/';
      for (let r = R; r > R * (1 - reach); r -= 1) g.set(cx + dx * r, cy + dy * r * 0.5, ch);
    }
  };

  const make = (s) => {
    const g = new Grid(cols, rows);
    if (s < 4) rays(g, s);
    else if (s < 6) g.fill((x, y) => ((x * 3 + y * 5) % 11 === 0 ? ' ' : shade(0.96, x, y)));
    else {
      let open = 1;
      if (s <= 8) open = (s - 5) / 3;
      else if (s >= 17 && s <= 19) open = 1 - ((s - 16) / 3) * 0.92;
      else if (s >= 20) open = 0.08 + ((s - 19) / 4) * 0.92;
      eye(g, clamp(open), s);
    }
    return g.toString();
  };
  const idle = () => {
    const g = new Grid(cols, rows);
    eye(g, 0.62, 2);
    return g.toString();
  };
  return { steps: STEPS, idle, frame: make };
};

// ---------- RIDES: synthwave road, striped sun that sinks. opts.steer moves the vanishing point ----------
const rides = (cols, rows) => {
  const H = Math.floor(rows * 0.5);
  const R = Math.max(5, cols * 0.14);
  const make = (s, opts = {}) => {
    const g = new Grid(cols, rows);
    const steer = clamp(opts.steer || 0, -1, 1);
    const ph = opts.phase ?? s; // road phase: scroll can drive it apart from the sun
    const vx = (cols - 1) / 2 + steer * cols * 0.12;
    const sunX = (cols - 1) / 2 + steer * cols * 0.04;
    const sunY = 2 + (clamp(s / (STEPS - 1)) * (H - 2 + 2.5));
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const dx = x - sunX;
        const dy = (y - sunY) * 2;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > R) continue;
        if (y > sunY && (Math.floor(y - sunY) % 3 === 0)) continue;
        g.set(x, y, shade(1 - (dist / R) * 0.45, x, y));
      }
    }
    for (let x = 0; x < cols; x += 1) g.set(x, H, x % 2 ? '─' : '━');
    const gh = rows - 1 - H;
    for (let i = -9; i <= 9; i += 1) {
      const xb = vx + i * (cols / 9);
      for (let y = H + 1; y < rows; y += 1) {
        const t = (y - H) / gh;
        const x = vx + (xb - vx) * t;
        const slope = i === 0 ? '|' : i < 0 ? '\\' : '/';
        g.set(x, y, slope);
      }
    }
    const K = 7;
    for (let k = 0; k < K; k += 1) {
      const d = (k + ((((ph % 6) + 6) % 6) / 6)) / K;
      const y = H + 1 + d * d * gh;
      for (let x = 0; x < cols; x += 1) if ((x + Math.round(y)) % 3 !== 0) g.set(x, y, '·');
    }
    for (let y = H + 2; y < rows; y += 1) if ((((y + Math.floor(ph)) % 3) + 3) % 3 === 0) g.set(vx, y, '#');
    return g.toString();
  };
  return { steps: STEPS, idle: () => make(2), frame: make };
};

// ---------- GRAPHIC & 3D: dither-shaded torus, flips to wireframe now and then ----------
const graphic3d = (cols, rows) => {
  const K2 = 5;
  const K1 = (cols * K2 * 3) / (8 * 3);
  const draw = (s, wire) => {
    const g = new Grid(cols, rows);
    const zbuf = new Array(cols * rows).fill(0);
    const A = 1 + s * 0.17;
    const B = 0.6 + s * 0.09;
    const cA = Math.cos(A); const sA = Math.sin(A);
    const cB = Math.cos(B); const sB = Math.sin(B);
    const stepP = wire ? 0.16 : 0.05;
    const stepT = wire ? 0.3 : 0.08;
    for (let th = 0; th < 6.283; th += stepT) {
      const cT = Math.cos(th); const sT = Math.sin(th);
      for (let ph = 0; ph < 6.283; ph += stepP) {
        const cP = Math.cos(ph); const sP = Math.sin(ph);
        const cx2 = 2 + cT;
        const x = cx2 * (cB * cP + sA * sB * sP) - sT * cA * sB;
        const y = cx2 * (sB * cP - sA * cB * sP) + sT * cA * cB;
        const z = K2 + cA * cx2 * sP + sT * sA;
        const ooz = 1 / z;
        const xp = Math.round(cols / 2 + K1 * ooz * x);
        const yp = Math.round(rows / 2 - K1 * ooz * y * 0.5);
        const L = cP * cT * sB - cA * cT * sP - sA * sT + cB * (cA * sT - cT * sA * sP);
        if (L > 0 && xp >= 0 && xp < cols && yp >= 0 && yp < rows && ooz > zbuf[yp * cols + xp]) {
          zbuf[yp * cols + xp] = ooz;
          g.set(xp, yp, wire ? (L > 0.6 ? '+' : '.') : shade(L / 1.41, xp, yp));
        }
      }
    }
    return g.toString();
  };
  return { steps: STEPS, idle: () => draw(3, false), frame: (s) => draw(s, s % 12 >= 9) };
};

// ---------- AI: a prompt types, a UI builds itself, "hmm, not quite", the button shifts ----------
const ai = (cols, rows) => {
  const bx = Math.floor(cols * 0.2);
  const bw = Math.floor(cols * 0.6);
  const by = 4;
  const bh = Math.min(rows - 7, 11);
  const typed = (txt, from, perStep, s) => txt.slice(0, Math.max(0, Math.floor((s - from) * perStep)));
  const make = (s) => {
    const g = new Grid(cols, rows);
    g.text(1, 1, typed('> describe it', 0, 2, s));
    const caret = s % 2 === 0 ? '█' : ' ';
    if (s < 8) g.text(1 + Math.min(13, Math.floor(s * 2)), 1, caret);
    if (s >= 8) {
      g.text(bx, by, `┌${'─'.repeat(bw - 2)}┐`);
      g.text(bx, by + bh, `└${'─'.repeat(bw - 2)}┘`);
    }
    if (s >= 9) for (let y = by + 1; y < by + bh; y += 1) { g.set(bx, y, '│'); g.set(bx + bw - 1, y, '│'); }
    if (s >= 10) g.text(bx + 2, by + 1, '[ my idea ]');
    if (s >= 11) g.text(bx + 2, by + 3, '#'.repeat(bw - 8));
    if (s >= 12) g.text(bx + 2, by + 4, '='.repeat(Math.floor((bw - 8) * 0.7)));
    if (s >= 13) g.text(bx + 2, by + 6, '-'.repeat(bw - 8));
    if (s >= 14) {
      const shift = s >= 22 ? 2 : s >= 21 ? 1 : 0;
      g.text(bx + 2 + shift, by + bh - 2, '[ ship it ]');
    }
    if (s >= 16) g.text(1, rows - 2, typed('> hmm, not quite', 16, 4, s));
    if (s >= 20) g.text(1 + 16, rows - 2, caret);
    return g.toString();
  };
  const idle = () => make(15);
  return { steps: STEPS, idle, frame: make };
};

const builders = { gaming, anime, rides, graphic3d, ai };

export const createScene = (id, cols = 44, rows = 20) => (builders[id] || builders.ai)(cols, rows);
