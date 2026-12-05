// Wireframe edge shader technique adapted from Canvas UI "WireframeObject" (MIT + Commons Clause License v1.0, Copyright (c) 2026 David Haz).
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';

const COLS = 16;
const ROWS = 8;
const SLAB_W = 4.4;
const SLAB_H = 0.26;
const SLAB_D = 2.55;
const TOP_Y = SLAB_H * 0.5;
const PLINTH_H = 0.04;
const GRID_TOP_Y = TOP_Y + PLINTH_H;
const GRID_X0 = -1.56;
const GRID_X1 = 2.04;
const GRID_Z0 = -0.46;
const GRID_Z1 = 1.06;
const GRID_W = GRID_X1 - GRID_X0;
const GRID_D = GRID_Z1 - GRID_Z0;
const CELL_W = GRID_W / COLS;
const CELL_D = GRID_D / ROWS;

const EDGE_STRIDE = 14;
const TONE_STRIDE = 6;
const STILL_TIME = 1.65;
const CAMERA_DIR = new THREE.Vector3(0.08, 2.05, 4.55).normalize();
const CAMERA_DIST = 5.6;

const PATTERN_STEPS = [
  [0, 6, 12],
  [3, 10, 14],
  [2, 7, 11, 15],
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [0, 3, 6, 10, 14],
  [4, 12],
  [0, 2, 4, 8, 10, 12],
];

const GLYPHS = ['♪', '♫', '.', ':', '*', '+', '#', 'C', 'D#', 'F', 'G', 'A#'];
const ATLAS_COLS = 4;
const ATLAS_ROWS = 3;
const ATLAS_CELL_W = 128;
const ATLAS_CELL_H = 96;

// Soft white, cyan, magenta, amber, violet — never all lime.
const ORBITS = [
  {
    color: [0.96, 0.96, 0.98],
    rx: 2.85,
    rz: 1.72,
    wave: 0.34,
    tiltX: 0.32,
    tiltZ: 0.22,
    speed: 0.38,
    phase: 0.0,
    tokens: [
      { glyph: '♪', size: 35, alpha: 1.0 },
      { glyph: 'C', size: 27, alpha: 0.96 },
      { glyph: '*', size: 26, alpha: 0.86 },
      { glyph: '.', size: 24, alpha: 0.68 },
      { glyph: '♫', size: 34, alpha: 0.98 },
      { glyph: '+', size: 26, alpha: 0.84 },
      { glyph: ':', size: 24, alpha: 0.66 },
    ],
  },
  {
    color: [0.24, 0.90, 0.98],
    rx: 3.12,
    rz: 1.98,
    wave: 0.42,
    tiltX: -0.42,
    tiltZ: 0.44,
    speed: -0.31,
    phase: 1.25,
    tokens: [
      { glyph: 'D#', size: 27, alpha: 1.0 },
      { glyph: '♪', size: 34, alpha: 0.96 },
      { glyph: '#', size: 26, alpha: 0.88 },
      { glyph: '.', size: 24, alpha: 0.68 },
      { glyph: '♫', size: 32, alpha: 0.98 },
      { glyph: '*', size: 26, alpha: 0.84 },
      { glyph: ':', size: 24, alpha: 0.66 },
    ],
  },
  {
    color: [0.96, 0.58, 1.0],
    rx: 2.74,
    rz: 2.12,
    wave: 0.28,
    tiltX: 0.54,
    tiltZ: -0.32,
    speed: 0.45,
    phase: 2.45,
    tokens: [
      { glyph: '♫', size: 35, alpha: 1.0 },
      { glyph: 'F', size: 27, alpha: 0.96 },
      { glyph: '+', size: 26, alpha: 0.86 },
      { glyph: ':', size: 24, alpha: 0.68 },
      { glyph: '♪', size: 32, alpha: 0.96 },
      { glyph: '#', size: 26, alpha: 0.84 },
      { glyph: '.', size: 24, alpha: 0.64 },
    ],
  },
  {
    color: [1.0, 0.83, 0.28],
    rx: 3.32,
    rz: 1.66,
    wave: 0.46,
    tiltX: -0.24,
    tiltZ: -0.50,
    speed: 0.28,
    phase: 3.75,
    tokens: [
      { glyph: 'G', size: 29, alpha: 1.0 },
      { glyph: '♪', size: 34, alpha: 0.96 },
      { glyph: '*', size: 26, alpha: 0.86 },
      { glyph: '.', size: 24, alpha: 0.68 },
      { glyph: 'A#', size: 27, alpha: 0.96 },
      { glyph: '+', size: 26, alpha: 0.84 },
      { glyph: ':', size: 24, alpha: 0.66 },
    ],
  },
  {
    color: [0.76, 0.66, 1.0],
    rx: 2.98,
    rz: 2.26,
    wave: 0.36,
    tiltX: 0.16,
    tiltZ: 0.62,
    speed: -0.41,
    phase: 5.0,
    tokens: [
      { glyph: 'A#', size: 27, alpha: 1.0 },
      { glyph: '♫', size: 34, alpha: 0.98 },
      { glyph: '#', size: 26, alpha: 0.88 },
      { glyph: ':', size: 24, alpha: 0.68 },
      { glyph: 'C', size: 27, alpha: 0.95 },
      { glyph: '*', size: 26, alpha: 0.84 },
      { glyph: '.', size: 24, alpha: 0.66 },
    ],
  },
];

const PREPASS_VERT = `
precision highp float;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
in vec3 position;
void main() {
  gl_Position = uProj * uView * uModel * vec4(position, 1.0);
}`;

const PREPASS_FRAG = `
precision highp float;
out vec4 outColor;
void main() {
  outColor = vec4(0.027, 0.027, 0.031, 1.0);
}`;

const LINE_VERT = `
precision highp float;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat3 uNormalMatrix;
uniform vec3 uCameraPos;
uniform vec2 uResolution;
uniform float uLineWidth;
uniform float uGlowRadius;
uniform float uCreaseCos;
uniform float uCenterDist;
uniform float uRadius;
uniform float uDepthFade;
uniform float uHidden;

in vec2 aCorner;
in vec3 iStart;
in vec3 iEnd;
in vec3 iN1;
in vec3 iN2;
in float iCrease;
in float iTone;

out vec2 vLocalW;
out float vW;
out float vLen;
out float vWeight;
out float vWidth;
out float vFade;
out float vTone;

void collapse() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vLocalW = vec2(0.0);
  vW = 1.0;
  vLen = 0.0;
  vWeight = 0.0;
  vWidth = 0.0;
  vFade = 0.0;
  vTone = 0.0;
}

void main() {
  if (uHidden > 0.0 && iTone < 0.72) {
    collapse();
    return;
  }
  vec4 wa = uModel * vec4(iStart, 1.0);
  vec4 wb = uModel * vec4(iEnd, 1.0);
  vec3 n1 = normalize(uNormalMatrix * iN1);
  vec3 n2 = normalize(uNormalMatrix * iN2);
  vec3 toCam = uCameraPos - 0.5 * (wa.xyz + wb.xyz);
  float facing = dot(n1, toCam) * dot(n2, toCam);
  float boundary = 1.0 - step(-1.5, iCrease);
  float crease = max(boundary, 1.0 - step(uCreaseCos, iCrease));
  float silhouette = (1.0 - boundary) * (1.0 - step(0.0, facing));
  float feature = max(crease, silhouette);
  if (feature <= 0.001) {
    collapse();
    return;
  }

  float contour = max(boundary, silhouette);
  float toneScale = mix(0.62, 1.0, iTone);
  float width = uLineWidth * mix(0.76, 1.0, contour) * toneScale;
  float weight = mix(0.82, 1.0, contour) * mix(0.42, 1.0, iTone);

  vec4 va = uView * wa;
  vec4 vb = uView * wb;
  va.xyz *= 0.9985;
  vb.xyz *= 0.9985;
  vec4 ca = uProj * va;
  vec4 cb = uProj * vb;
  if (ca.w < 1e-3 || cb.w < 1e-3) {
    collapse();
    return;
  }
  vec2 sa = (ca.xy / ca.w * 0.5 + 0.5) * uResolution;
  vec2 sb = (cb.xy / cb.w * 0.5 + 0.5) * uResolution;
  vec2 dir = sb - sa;
  float len = length(dir);
  vec2 d = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-d.y, d.x);
  float halfW = max(width * 0.5, 0.5) + 1.0 + uGlowRadius;
  float along = aCorner.x * len + (aCorner.x * 2.0 - 1.0) * halfW;
  float across = aCorner.y * halfW;
  vec2 screen = sa + d * along + nrm * across;
  vec4 clip = aCorner.x < 0.5 ? ca : cb;
  gl_Position = vec4((screen / uResolution * 2.0 - 1.0) * clip.w, clip.z, clip.w);
  vLocalW = vec2(along, across) * clip.w;
  vW = clip.w;
  vLen = len;
  vWeight = weight;
  vWidth = width;
  vTone = iTone;
  float viewDist = aCorner.x < 0.5 ? -va.z : -vb.z;
  float near01 = clamp((uCenterDist - viewDist) / max(uRadius, 1e-4) * 0.5 + 0.5, 0.0, 1.0);
  vFade = 1.0 - uDepthFade * (1.0 - near01);
}`;

const LINE_FRAG = `
precision highp float;
uniform vec3 uGreyColor;
uniform vec3 uWhiteColor;
uniform float uGlow;
uniform float uGlowRadius;
uniform float uOpacity;
uniform float uHidden;
uniform float uDash;

in vec2 vLocalW;
in float vW;
in float vLen;
in float vWeight;
in float vWidth;
in float vFade;
in float vTone;

out vec4 outColor;

void main() {
  vec2 local = vLocalW / vW;
  float along = local.x;
  vec2 q = vec2(along - clamp(along, 0.0, vLen), local.y);
  float dist = length(q);
  float core = max(vWidth * 0.5, 0.5);
  float coverage = clamp(vWidth, 0.0, 1.0);
  float line = (1.0 - smoothstep(core - 0.5, core + 0.5, dist)) * coverage;
  float alpha;
  if (uHidden > 0.0) {
    float phase = fract(along / uDash);
    float soft = 1.0 / uDash;
    float dash = smoothstep(0.0, soft, phase) * (1.0 - smoothstep(0.5, 0.5 + soft, phase));
    alpha = line * dash * uHidden;
  } else {
    float halo = uGlowRadius > 0.0
      ? exp(-dist * dist / (uGlowRadius * uGlowRadius * 0.32)) * uGlow * 0.24 * vTone
      : 0.0;
    alpha = max(line, halo);
  }
  alpha = clamp(alpha * vWeight * vFade * uOpacity, 0.0, 1.0);
  if (alpha < 0.002) discard;
  vec3 color = mix(uGreyColor, uWhiteColor, clamp(vTone, 0.0, 1.0));
  outColor = vec4(color * alpha, alpha);
}`;

const TONE_VERT = `
precision highp float;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec2 uResolution;
uniform float uPixelRatio;
uniform float uCenterDist;
uniform float uRadius;

in vec2 aCorner;
in vec3 iPos;
in vec3 iColor;
in float iGlyph;
in float iSize;
in float iAlpha;

out vec2 vLocalUv;
out vec3 vColor;
out float vGlyph;
out float vAlpha;

void main() {
  vec4 v = uView * vec4(iPos, 1.0);
  vec4 c = uProj * v;
  if (c.w < 1e-3) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vLocalUv = vec2(0.0);
    vColor = vec3(0.0);
    vGlyph = 0.0;
    vAlpha = 0.0;
    return;
  }
  float persp = clamp(uCenterDist / max(-v.z, 0.5), 0.72, 1.35);
  float pxH = iSize * uPixelRatio * persp;
  float pxW = pxH * ${(ATLAS_CELL_W / ATLAS_CELL_H).toFixed(4)};
  vec2 offset = vec2(aCorner.x * pxW * 0.5, aCorner.y * pxH * 0.5);
  gl_Position = vec4(c.xy + offset / uResolution * 2.0 * c.w, c.z, c.w);
  vLocalUv = aCorner * 0.5 + 0.5;
  vColor = iColor;
  vGlyph = iGlyph;
  float near01 = clamp((uCenterDist + v.z) / max(uRadius * 1.4, 1e-4) * 0.5 + 0.5, 0.0, 1.0);
  vAlpha = iAlpha * mix(0.76, 1.0, near01);
}`;

const TONE_FRAG = `
precision highp float;
uniform sampler2D tAtlas;
uniform vec2 uAtlasGrid;
uniform float uAlphaScale;

in vec2 vLocalUv;
in vec3 vColor;
in float vGlyph;
in float vAlpha;

out vec4 outColor;

void main() {
  float col = mod(vGlyph, uAtlasGrid.x);
  float row = floor(vGlyph / uAtlasGrid.x);
  vec2 uv = vec2(
    (col + clamp(vLocalUv.x, 0.0, 1.0)) / uAtlasGrid.x,
    (uAtlasGrid.y - 1.0 - row + clamp(vLocalUv.y, 0.0, 1.0)) / uAtlasGrid.y
  );
  float mask = texture(tAtlas, uv).a;
  float alpha = clamp(mask * vAlpha * uAlphaScale, 0.0, 1.0);
  if (alpha < 0.01) discard;
  outColor = vec4(vColor * alpha, alpha);
}`;

const COMPOSITE_VERT = `
precision highp float;
in vec2 position;
out vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const COMPOSITE_FRAG = `
precision highp float;
uniform sampler2D tScene;
uniform vec4 uBackground;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 drawing = texture(tScene, vUv);
  vec3 background = uBackground.rgb * uBackground.a;
  outColor = vec4(
    drawing.rgb + background * (1.0 - drawing.a),
    drawing.a + uBackground.a * (1.0 - drawing.a)
  );
}`;

function fitFov(baseFov, aspect) {
  if (aspect >= 1.45) return baseFov;
  const half = THREE.MathUtils.degToRad(baseFov) / 2;
  const minHalfTan = Math.tan(half) * 1.45;
  return THREE.MathUtils.radToDeg(2 * Math.atan(minHalfTan / Math.max(aspect, 0.45)));
}

function unboundedSphere() {
  return new THREE.Sphere(new THREE.Vector3(), Infinity);
}

function extractPartWire(geometry, matrix, tone, outPositions, outIndices, outEdges) {
  const posAttr = geometry.getAttribute('position');
  const index = geometry.index;
  const baseVertex = outPositions.length / 3;
  const point = new THREE.Vector3();
  const raw = [];

  for (let i = 0; i < posAttr.count; i += 1) {
    point.fromBufferAttribute(posAttr, i).applyMatrix4(matrix);
    raw.push(point.x, point.y, point.z);
  }

  const rawTriangles = [];
  const drawCount = index ? index.count : posAttr.count;
  for (let i = 0; i + 2 < drawCount; i += 3) {
    if (index) {
      rawTriangles.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    } else {
      rawTriangles.push(i, i + 1, i + 2);
    }
  }

  const quantum = 1e-4;
  const remap = new Uint32Array(raw.length / 3);
  const lookup = new Map();
  const welded = [];
  for (let i = 0; i < raw.length / 3; i += 1) {
    const x = raw[i * 3];
    const y = raw[i * 3 + 1];
    const z = raw[i * 3 + 2];
    const key = `${Math.round(x / quantum)},${Math.round(y / quantum)},${Math.round(z / quantum)}`;
    let id = lookup.get(key);
    if (id === undefined) {
      id = welded.length / 3;
      lookup.set(key, id);
      welded.push(x, y, z);
    }
    remap[i] = id;
  }

  for (let i = 0; i < welded.length; i += 1) {
    outPositions.push(welded[i]);
  }
  const vertexCount = welded.length / 3;

  const triangles = [];
  const normals = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();

  for (let i = 0; i < rawTriangles.length; i += 3) {
    const i0 = remap[rawTriangles[i]];
    const i1 = remap[rawTriangles[i + 1]];
    const i2 = remap[rawTriangles[i + 2]];
    if (i0 === i1 || i1 === i2 || i0 === i2) continue;
    a.fromArray(welded, i0 * 3);
    b.fromArray(welded, i1 * 3);
    c.fromArray(welded, i2 * 3);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    ab.cross(ac);
    const area = ab.length();
    if (area < 1e-9) continue;
    ab.divideScalar(area);
    triangles.push(i0, i1, i2);
    normals.push(ab.x, ab.y, ab.z);
    outIndices.push(baseVertex + i0, baseVertex + i1, baseVertex + i2);
  }

  const edgeMap = new Map();
  for (let t = 0; t < triangles.length / 3; t += 1) {
    for (let e = 0; e < 3; e += 1) {
      const v0 = triangles[t * 3 + e];
      const v1 = triangles[t * 3 + ((e + 1) % 3)];
      const lo = Math.min(v0, v1);
      const hi = Math.max(v0, v1);
      const key = lo * vertexCount + hi;
      const record = edgeMap.get(key);
      if (!record) {
        edgeMap.set(key, [lo, hi, t, -1, 1]);
      } else {
        if (record[4] === 1) record[3] = t;
        record[4] += 1;
      }
    }
  }

  for (const [v0, v1, f1, f2, faceCount] of edgeMap.values()) {
    const n2 = faceCount === 2 ? f2 : f1;
    const n1x = normals[f1 * 3];
    const n1y = normals[f1 * 3 + 1];
    const n1z = normals[f1 * 3 + 2];
    const n2x = normals[n2 * 3];
    const n2y = normals[n2 * 3 + 1];
    const n2z = normals[n2 * 3 + 2];
    const crease =
      faceCount === 2 ? n1x * n2x + n1y * n2y + n1z * n2z : -2;
    outEdges.push(
      welded[v0 * 3],
      welded[v0 * 3 + 1],
      welded[v0 * 3 + 2],
      welded[v1 * 3],
      welded[v1 * 3 + 1],
      welded[v1 * 3 + 2],
      n1x,
      n1y,
      n1z,
      n2x,
      n2y,
      n2z,
      crease,
      tone,
    );
  }
}

function pushLineEdge(outEdges, x0, y0, z0, x1, y1, z1, tone) {
  outEdges.push(x0, y0, z0, x1, y1, z1, 0, 1, 0, 0, 1, 0, -2, tone);
}

function buildComposiNodeData() {
  const positions = [];
  const indices = [];
  const edges = [];
  const mat = new THREE.Matrix4();

  const addPart = (geo, x, y, z, tone) => {
    mat.makeTranslation(x, y, z);
    extractPartWire(geo, mat, tone, positions, indices, edges);
    geo.dispose();
  };

  // 1. Main base slab
  addPart(new THREE.BoxGeometry(SLAB_W, SLAB_H, SLAB_D), 0, 0, 0, 0.94);

  // 2. Play key as a small disc (top-left header)
  addPart(new THREE.CylinderGeometry(0.18, 0.18, 0.055, 22), -1.76, TOP_Y + 0.0275, -0.92, 0.96);
  addPart(new THREE.CylinderGeometry(0.075, 0.075, 0.068, 14), -1.76, TOP_Y + 0.034, -0.92, 0.76);

  // 3. Knob header (6 cylindrical knobs + divider rail)
  for (let i = 0; i < 6; i += 1) {
    const kx = 0.05 + i * 0.36;
    addPart(new THREE.CylinderGeometry(0.095, 0.095, 0.065, 16), kx, TOP_Y + 0.0325, -0.92, 0.92);
  }
  addPart(new THREE.BoxGeometry(4.04, 0.018, 0.024), 0, TOP_Y + 0.009, -0.62, 0.56);

  // 4. Left gutter row ticks
  for (let r = 0; r < ROWS; r += 1) {
    const rz = GRID_Z0 + (r + 0.5) * CELL_D;
    addPart(new THREE.BoxGeometry(0.24, 0.022, 0.048), -1.86, TOP_Y + 0.011, rz, 0.52);
  }

  // 5. Raised 16x8 cell grid plinth
  const gridCenterX = (GRID_X0 + GRID_X1) * 0.5;
  const gridCenterZ = (GRID_Z0 + GRID_Z1) * 0.5;
  addPart(
    new THREE.BoxGeometry(GRID_W + 0.06, PLINTH_H, GRID_D + 0.06),
    gridCenterX,
    TOP_Y + PLINTH_H * 0.5,
    gridCenterZ,
    0.76,
  );

  // 6. Raised lit pattern cells on top of the 16x8 grid
  const cellH = 0.046;
  PATTERN_STEPS.forEach((steps, r) => {
    const cz = GRID_Z0 + (r + 0.5) * CELL_D;
    steps.forEach((c) => {
      const cx = GRID_X0 + (c + 0.5) * CELL_W;
      addPart(
        new THREE.BoxGeometry(CELL_W * 0.78, cellH, CELL_D * 0.76),
        cx,
        GRID_TOP_Y + cellH * 0.5,
        cz,
        0.98,
      );
    });
  });

  // 7. Crisp 16x8 grid wireframe lines across the plinth top face
  const lineY = GRID_TOP_Y + 0.003;
  for (let c = 0; c <= COLS; c += 1) {
    const gx = GRID_X0 + c * CELL_W;
    const tone = c % 4 === 0 ? 0.56 : 0.28;
    pushLineEdge(edges, gx, lineY, GRID_Z0, gx, lineY, GRID_Z1, tone);
  }
  for (let r = 0; r <= ROWS; r += 1) {
    const gz = GRID_Z0 + r * CELL_D;
    const tone = r === 0 || r === ROWS ? 0.56 : 0.28;
    pushLineEdge(edges, GRID_X0, lineY, gz, GRID_X1, lineY, gz, tone);
  }

  return {
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
    edges: new Float32Array(edges),
    edgeCount: edges.length / EDGE_STRIDE,
  };
}

function buildGlyphAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * ATLAS_CELL_W;
  canvas.height = ATLAS_ROWS * ATLAS_CELL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 46px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  GLYPHS.forEach((glyph, idx) => {
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    const cx = col * ATLAS_CELL_W + ATLAS_CELL_W * 0.5;
    const cy = row * ATLAS_CELL_H + ATLAS_CELL_H * 0.52;
    ctx.fillText(glyph, cx, cy);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function orbitPoint(orbit, u) {
  const x = orbit.rx * Math.cos(u);
  const y = orbit.wave * Math.sin(u * 2 + orbit.phase);
  const z = orbit.rz * Math.sin(u);

  const cz = Math.cos(orbit.tiltZ);
  const sz = Math.sin(orbit.tiltZ);
  const cx = Math.cos(orbit.tiltX);
  const sx = Math.sin(orbit.tiltX);

  const x1 = x * cz - y * sz;
  const y1 = x * sz + y * cz;
  const y2 = y1 * cx - z * sx;
  const z2 = y1 * sx + z * cx;
  return [x1, y2 + 0.08, z2];
}

export const SoundNode3D = ({ className = '' }) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    camera.position.copy(CAMERA_DIR).multiplyScalar(CAMERA_DIST);
    camera.lookAt(0, 0.05, 0);
    scene.add(camera);

    const nodeGroup = new THREE.Group();
    scene.add(nodeGroup);

    const sceneTarget = new THREE.WebGLRenderTarget(1, 1, {
      depthBuffer: true,
      stencilBuffer: false,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
    });

    const uniforms = {
      uModel: { value: new THREE.Matrix4() },
      uView: { value: new THREE.Matrix4() },
      uProj: { value: new THREE.Matrix4() },
      uNormalMatrix: { value: new THREE.Matrix3() },
      uCameraPos: { value: new THREE.Vector3() },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uGreyColor: { value: new THREE.Vector3(113 / 255, 113 / 255, 122 / 255) },
      uWhiteColor: { value: new THREE.Vector3(138 / 255, 138 / 255, 147 / 255) },
      uLineWidth: { value: 1.1 },
      uGlowRadius: { value: 2.2 },
      uGlow: { value: 0.58 },
      uCreaseCos: { value: Math.cos((28 * Math.PI) / 180) },
      uCenterDist: { value: CAMERA_DIST },
      uRadius: { value: 2.8 },
      uDepthFade: { value: 0.42 },
      uOpacity: { value: 1.0 },
      uDash: { value: 6.0 },
    };

    // Wireframe colour follows the page theme: a darker grey than the page in light mode, a soft grey in dark mode.
    const applyTheme = () => {
      const dark = document.documentElement.classList.contains('dark');
      if (dark) {
        uniforms.uGreyColor.value.set(63 / 255, 63 / 255, 70 / 255);
        uniforms.uWhiteColor.value.set(82 / 255, 82 / 255, 91 / 255);
      } else {
        uniforms.uGreyColor.value.set(63 / 255, 63 / 255, 70 / 255);
        uniforms.uWhiteColor.value.set(39 / 255, 39 / 255, 42 / 255);
      }
    };
    applyTheme();
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const prepassMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: PREPASS_VERT,
      fragmentShader: PREPASS_FRAG,
      uniforms,
      side: THREE.DoubleSide,
      colorWrite: true,
      depthWrite: true,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });

    const makeLineMat = (hidden) =>
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: LINE_VERT,
        fragmentShader: LINE_FRAG,
        uniforms: {
          ...uniforms,
          uHidden: { value: hidden ? 0.16 : 0.0 },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: false,
        depthFunc: hidden ? THREE.GreaterDepth : THREE.LessEqualDepth,
        blending: THREE.CustomBlending,
        blendEquation: THREE.MaxEquation,
        blendEquationAlpha: THREE.MaxEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneFactor,
      });

    const hiddenLineMat = makeLineMat(true);
    const visibleLineMat = makeLineMat(false);

    const playheadUniforms = {
      ...uniforms,
      uModel: { value: new THREE.Matrix4() },
      uNormalMatrix: { value: new THREE.Matrix3() },
      uGreyColor: { value: new THREE.Vector3(0.776, 0.945, 0.208) },
      uWhiteColor: { value: new THREE.Vector3(0.776, 0.945, 0.208) },
      uLineWidth: { value: 1.85 },
      uGlowRadius: { value: 3.4 },
      uGlow: { value: 0.9 },
      uHidden: { value: 0.0 },
    };

    const playheadMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: LINE_VERT,
      fragmentShader: LINE_FRAG,
      uniforms: playheadUniforms,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
      depthFunc: THREE.LessEqualDepth,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendEquationAlpha: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });

    const nodeData = buildComposiNodeData();

    const prepassGeo = new THREE.BufferGeometry();
    prepassGeo.setAttribute('position', new THREE.BufferAttribute(nodeData.positions, 3));
    prepassGeo.setIndex(new THREE.BufferAttribute(nodeData.indices, 1));
    prepassGeo.boundingSphere = unboundedSphere();

    const lineCorners = new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), 2);
    const quadIndex = [0, 2, 1, 1, 2, 3];

    const lineGeo = new THREE.InstancedBufferGeometry();
    lineGeo.setAttribute('aCorner', lineCorners);
    lineGeo.setIndex(quadIndex);
    const edgeBuffer = new THREE.InstancedInterleavedBuffer(nodeData.edges, EDGE_STRIDE);
    lineGeo.setAttribute('iStart', new THREE.InterleavedBufferAttribute(edgeBuffer, 3, 0));
    lineGeo.setAttribute('iEnd', new THREE.InterleavedBufferAttribute(edgeBuffer, 3, 3));
    lineGeo.setAttribute('iN1', new THREE.InterleavedBufferAttribute(edgeBuffer, 3, 6));
    lineGeo.setAttribute('iN2', new THREE.InterleavedBufferAttribute(edgeBuffer, 3, 9));
    lineGeo.setAttribute('iCrease', new THREE.InterleavedBufferAttribute(edgeBuffer, 1, 12));
    lineGeo.setAttribute('iTone', new THREE.InterleavedBufferAttribute(edgeBuffer, 1, 13));
    lineGeo.instanceCount = nodeData.edgeCount;
    lineGeo.boundingSphere = unboundedSphere();

    const prepassMesh = new THREE.Mesh(prepassGeo, prepassMat);
    prepassMesh.frustumCulled = false;
    prepassMesh.renderOrder = 0;

    const hiddenLinesMesh = new THREE.Mesh(lineGeo, hiddenLineMat);
    hiddenLinesMesh.frustumCulled = false;
    hiddenLinesMesh.renderOrder = 1;

    const visibleLinesMesh = new THREE.Mesh(lineGeo, visibleLineMat);
    visibleLinesMesh.frustumCulled = false;
    visibleLinesMesh.renderOrder = 3;

    const playheadEdges = new Float32Array(EDGE_STRIDE);
    playheadEdges.set([
      0,
      GRID_TOP_Y + 0.056,
      GRID_Z0 - 0.03,
      0,
      GRID_TOP_Y + 0.056,
      GRID_Z1 + 0.03,
      0,
      1,
      0,
      0,
      1,
      0,
      -2,
      1.0,
    ]);
    const playheadGeo = new THREE.InstancedBufferGeometry();
    playheadGeo.setAttribute('aCorner', lineCorners);
    playheadGeo.setIndex(quadIndex);
    const playheadBuf = new THREE.InstancedInterleavedBuffer(playheadEdges, EDGE_STRIDE);
    playheadGeo.setAttribute('iStart', new THREE.InterleavedBufferAttribute(playheadBuf, 3, 0));
    playheadGeo.setAttribute('iEnd', new THREE.InterleavedBufferAttribute(playheadBuf, 3, 3));
    playheadGeo.setAttribute('iN1', new THREE.InterleavedBufferAttribute(playheadBuf, 3, 6));
    playheadGeo.setAttribute('iN2', new THREE.InterleavedBufferAttribute(playheadBuf, 3, 9));
    playheadGeo.setAttribute('iCrease', new THREE.InterleavedBufferAttribute(playheadBuf, 1, 12));
    playheadGeo.setAttribute('iTone', new THREE.InterleavedBufferAttribute(playheadBuf, 1, 13));
    playheadGeo.instanceCount = 1;
    playheadGeo.boundingSphere = unboundedSphere();

    const playheadMesh = new THREE.Mesh(playheadGeo, playheadMat);
    playheadMesh.frustumCulled = false;
    playheadMesh.renderOrder = 4;

    nodeGroup.add(prepassMesh, hiddenLinesMesh, visibleLinesMesh, playheadMesh);

    // Orbiting ASCII musical tones
    const particles = [];
    ORBITS.forEach((orbit) => {
      // Tones travel in three groups of four characters on every orbit, so they read as small clusters revolving around the node.
      const GROUPS = 3;
      const PER_GROUP = 4;
      const cluster = Array.from({ length: GROUPS * PER_GROUP }, (_, i) => orbit.tokens[i % orbit.tokens.length]);
      cluster.forEach((tok, idx) => {
        const g = Math.floor(idx / PER_GROUP);
        const k = idx % PER_GROUP;
        particles.push({
          orbit,
          offset: (g / GROUPS) * Math.PI * 2 + k * 0.12 + (orbit.phase || 0) * 0.2,
          glyphIdx: GLYPHS.indexOf(tok.glyph),
          size: tok.size,
          alpha: tok.alpha,
        });
      });
    });

    const toneData = new Float32Array(particles.length * TONE_STRIDE);
    const toneMeta = new Float32Array(particles.length * 3);
    particles.forEach((p, idx) => {
      const o = idx * TONE_STRIDE;
      toneData[o + 3] = p.orbit.color[0];
      toneData[o + 4] = p.orbit.color[1];
      toneData[o + 5] = p.orbit.color[2];
      const m = idx * 3;
      toneMeta[m] = p.glyphIdx;
      toneMeta[m + 1] = p.size;
      toneMeta[m + 2] = p.alpha;
    });

    const toneCorners = new THREE.BufferAttribute(
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      2,
    );
    const toneGeo = new THREE.InstancedBufferGeometry();
    toneGeo.setAttribute('aCorner', toneCorners);
    toneGeo.setIndex(quadIndex);
    const tonePosBuf = new THREE.InstancedInterleavedBuffer(toneData, TONE_STRIDE);
    tonePosBuf.setUsage(THREE.DynamicDrawUsage);
    toneGeo.setAttribute('iPos', new THREE.InterleavedBufferAttribute(tonePosBuf, 3, 0));
    toneGeo.setAttribute('iColor', new THREE.InterleavedBufferAttribute(tonePosBuf, 3, 3));
    const toneMetaBuf = new THREE.InstancedInterleavedBuffer(toneMeta, 3);
    toneGeo.setAttribute('iGlyph', new THREE.InterleavedBufferAttribute(toneMetaBuf, 1, 0));
    toneGeo.setAttribute('iSize', new THREE.InterleavedBufferAttribute(toneMetaBuf, 1, 1));
    toneGeo.setAttribute('iAlpha', new THREE.InterleavedBufferAttribute(toneMetaBuf, 1, 2));
    toneGeo.instanceCount = particles.length;
    toneGeo.boundingSphere = unboundedSphere();

    const atlasTex = buildGlyphAtlas();
    const makeToneMat = (behind) =>
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: TONE_VERT,
        fragmentShader: TONE_FRAG,
        uniforms: {
          uView: uniforms.uView,
          uProj: uniforms.uProj,
          uResolution: uniforms.uResolution,
          uPixelRatio: { value: 1 },
          uCenterDist: uniforms.uCenterDist,
          uRadius: uniforms.uRadius,
          tAtlas: { value: atlasTex },
          uAtlasGrid: { value: new THREE.Vector2(ATLAS_COLS, ATLAS_ROWS) },
          uAlphaScale: { value: behind ? 0.32 : 1.0 },
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: false,
        depthFunc: behind ? THREE.GreaterDepth : THREE.LessEqualDepth,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendEquationAlpha: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      });

    const toneBackMat = makeToneMat(true);
    const toneFrontMat = makeToneMat(false);

    const toneBackMesh = new THREE.Mesh(toneGeo, toneBackMat);
    toneBackMesh.frustumCulled = false;
    toneBackMesh.renderOrder = 2;

    const toneFrontMesh = new THREE.Mesh(toneGeo, toneFrontMat);
    toneFrontMesh.frustumCulled = false;
    toneFrontMesh.renderOrder = 5;

    scene.add(toneBackMesh, toneFrontMesh);

    const compositeMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: COMPOSITE_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: sceneTarget.texture },
        uBackground: { value: new THREE.Vector4(0, 0, 0, 0) },
      },
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
    const compositeGeo = new THREE.BufferGeometry();
    compositeGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2),
    );
    compositeGeo.boundingSphere = unboundedSphere();
    const compositeMesh = new THREE.Mesh(compositeGeo, compositeMat);
    compositeMesh.frustumCulled = false;
    const compositeScene = new THREE.Scene();
    compositeScene.add(compositeMesh);
    const compositeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let pixelRatio = 1;
    let time = STILL_TIME;
    let visible = true;
    let pageVisible =
      typeof document === 'undefined' || document.visibilityState !== 'hidden';
    let raf = 0;
    let last = 0;

    const bufVec = new THREE.Vector2();
    const modelCenter = new THREE.Vector3();
    const viewCenter = new THREE.Vector3();

    const renderFrame = (t) => {
      nodeGroup.rotation.y = Math.sin(t * 0.34) * 0.42 - 0.24;
      nodeGroup.rotation.x = 0.22 + Math.cos(t * 0.26) * 0.08;
      nodeGroup.rotation.z = Math.sin(t * 0.22) * 0.04;
      nodeGroup.position.y = Math.sin(t * 0.85) * 0.05;

      const phase = ((t * 0.24) % 1 + 1) % 1;
      const step = Math.floor(phase * COLS);
      playheadMesh.position.x = GRID_X0 + (step + 0.5) * CELL_W;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const u = p.offset + t * p.orbit.speed;
        const pt = orbitPoint(p.orbit, u);
        const o = i * TONE_STRIDE;
        toneData[o] = pt[0];
        toneData[o + 1] = pt[1];
        toneData[o + 2] = pt[2];
      }
      tonePosBuf.needsUpdate = true;

      camera.updateMatrixWorld();
      scene.updateMatrixWorld(true);

      uniforms.uModel.value.copy(nodeGroup.matrixWorld);
      uniforms.uNormalMatrix.value.getNormalMatrix(nodeGroup.matrixWorld);
      uniforms.uView.value.copy(camera.matrixWorldInverse);
      uniforms.uProj.value.copy(camera.projectionMatrix);
      uniforms.uCameraPos.value.setFromMatrixPosition(camera.matrixWorld);

      playheadUniforms.uModel.value.copy(playheadMesh.matrixWorld);
      playheadUniforms.uNormalMatrix.value.getNormalMatrix(playheadMesh.matrixWorld);

      modelCenter.setFromMatrixPosition(nodeGroup.matrixWorld);
      viewCenter.copy(modelCenter).applyMatrix4(camera.matrixWorldInverse);
      uniforms.uCenterDist.value = -viewCenter.z;

      renderer.setRenderTarget(sceneTarget);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.clear(true, true, false);
      renderer.render(compositeScene, compositeCamera);
    };

    const size = () => {
      const width = Math.max(canvas.clientWidth, 1);
      const height = Math.max(canvas.clientHeight, 1);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      renderer.getDrawingBufferSize(bufVec);
      sceneTarget.setSize(bufVec.x, bufVec.y);
      uniforms.uResolution.value.copy(bufVec);
      uniforms.uLineWidth.value = 1.05 * pixelRatio;
      uniforms.uGlowRadius.value = 2.4 * pixelRatio;
      uniforms.uDash.value = 6.0 * pixelRatio;
      playheadUniforms.uLineWidth.value = 1.85 * pixelRatio;
      playheadUniforms.uGlowRadius.value = 3.6 * pixelRatio;
      toneBackMat.uniforms.uPixelRatio.value = pixelRatio;
      toneFrontMat.uniforms.uPixelRatio.value = pixelRatio;
      camera.aspect = width / height;
      camera.fov = fitFov(44, camera.aspect);
      camera.updateProjectionMatrix();
      if (reduced || !visible || !pageVisible) {
        renderFrame(time);
      }
    };

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    size();

    if (reduced) {
      renderFrame(STILL_TIME);
      return () => {
        themeObserver.disconnect();
        ro.disconnect();
        prepassGeo.dispose();
        lineGeo.dispose();
        playheadGeo.dispose();
        toneGeo.dispose();
        compositeGeo.dispose();
        prepassMat.dispose();
        hiddenLineMat.dispose();
        visibleLineMat.dispose();
        playheadMat.dispose();
        toneBackMat.dispose();
        toneFrontMat.dispose();
        compositeMat.dispose();
        atlasTex?.dispose();
        sceneTarget.dispose();
        renderer.dispose();
      };
    }

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      last = 0;
    };

    const loop = (now) => {
      if (!visible || !pageVisible) {
        stopLoop();
        return;
      }
      raf = requestAnimationFrame(loop);
      if (!last) {
        last = now;
        renderFrame(time);
        return;
      }
      const elapsed = now - last;
      if (elapsed < 33) return;
      const dt = Math.min(0.1, elapsed / 1000);
      last = now;
      time += dt;
      renderFrame(time);
    };

    const startLoop = () => {
      if (raf || !visible || !pageVisible) return;
      raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const onVisibilityChange = () => {
      pageVisible = document.visibilityState !== 'hidden';
      if (pageVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    startLoop();

    return () => {
      stopLoop();
      ro.disconnect();
      themeObserver.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      prepassGeo.dispose();
      lineGeo.dispose();
      playheadGeo.dispose();
      toneGeo.dispose();
      compositeGeo.dispose();
      prepassMat.dispose();
      hiddenLineMat.dispose();
      visibleLineMat.dispose();
      playheadMat.dispose();
      toneBackMat.dispose();
      toneFrontMat.dispose();
      compositeMat.dispose();
      atlasTex?.dispose();
      sceneTarget.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Wireframe 3D model of a Composi sound node with a 16 by 8 cell grid on top, knob header, play key disc, lime playhead line, and colourful ASCII musical tones orbiting around it."
      className={`relative w-full h-[340px] sm:h-[420px] md:h-[480px] overflow-hidden select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
    </div>
  );
};
