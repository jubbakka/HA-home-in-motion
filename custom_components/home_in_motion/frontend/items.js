// Catalogue: every object, its 3D shape and what it does when it is active.
// Shapes use a local frame: u across the width, v towards the front, z up.

import { WOOD, WOOD_L, CLOTH, WHITE, DARK, METAL, GREEN, GREY, POT, B, C, legs, clampU, TAU, lerp, rgba, blob, steam, ring, waves, shape, screen, notes, faucet, N, E } from "./kit.js";
import { MORE } from "./more.js";
import { MUSIC, pianoFx } from "./music.js";
import { SOFAS, sofaSize, sofaParts, sofaBlocks, sofaGrips } from "./sofa.js";

/** Round porthole with laundry, on the top (always visible) and the front. */
function drum(x, ctx, h, w, tint) {
  const spin = ctx.phase === "spin", an = ctx.on * ctx.t * (spin ? 13 : 2.3), col = ctx.phase === "dry" ? [255, 150, 70] : tint || [80, 165, 255], v = ctx.v;
  const R = Math.min(250, w * 0.4);
  const disc = (F) => {
    const cir = (r, cx = 0, cy = 0, n = 26) => Array.from({ length: n }, (_, i) => F(cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r));
    shape(x, cir(R)); x.fillStyle = `rgb(${METAL.map((o) => Math.round(o * v)).join()})`; x.fill();
    shape(x, cir(R * 0.78)); x.fillStyle = "rgb(26,32,44)"; x.shadowColor = rgba(col, 1); x.shadowBlur = 16 * ctx.on; x.fill(); x.shadowBlur = 0;
    if (ctx.on < 0.02) return;
    shape(x, cir(R * 0.74)); x.fillStyle = rgba(col, 0.4 * ctx.on); x.fill();
    x.globalAlpha = 0.88 * ctx.on;
    [[0, "#ff7a90"], [2.1, "#ffe08a"], [4.2, "#ffffff"]].forEach(([o, c], i) => {
      const a = an + o + (spin ? 0 : Math.sin(ctx.t * 2 + i) * 0.35), r = R * (spin ? 0.56 : 0.42);
      shape(x, cir(R * (spin ? 0.18 : 0.25), Math.cos(a) * r, Math.sin(a) * r, 12)); x.fillStyle = c; x.fill();
    });
    x.globalAlpha = 1;
  };
  disc((a, b) => ctx.pt(a + ctx.jx, b + ctx.jy, h + 3));
  if (ctx.faces([0, 1])) disc((a, b) => ctx.pt(a + ctx.jx, ctx.item.d / 2 + 2, h * 0.5 - b));
}
function flame(x, ctx, z, w, n = 5) {
  for (let i = 0; i < n; i++) {
    const f = (ctx.t * 0.9 + i * 0.37) % 1, u = (i / (n - 1) - 0.5) * w;
    blob(x, ctx, u + Math.sin(ctx.t * 5 + i) * 25, 0, z + f * 330, 150 * (1 - f * 0.6), [255, 150 - f * 70, 50], 0.75 * (1 - f) * ctx.on);
  }
}
function cat(x, ctx, z, color = [70, 64, 72]) {
  const w = Math.sin(ctx.t * 3), c = rgba(color, ctx.on), dot = (u, zz, r) => { const p = ctx.pt(u, 0, zz); x.beginPath(); x.arc(p[0], p[1], r * ctx.k, 0, TAU); x.fill(); };
  x.fillStyle = c; dot(0, z + 130, 170); dot(30, z + 330, 125);
  const p = ctx.pt(30, 0, z + 330), r = 125 * ctx.k;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(p[0] + s * r * 0.95, p[1] - r * 0.2); x.lineTo(p[0] + s * r * 0.85, p[1] - r * 1.5); x.lineTo(p[0] + s * r * 0.15, p[1] - r * 0.8); x.fill(); }
  const a = ctx.pt(-120, 0, z + 120), b = ctx.pt(-330, 0, z + 330 + w * 60), m = ctx.pt(-340, 0, z + 90);
  x.strokeStyle = c; x.lineCap = "round"; x.lineWidth = 55 * ctx.k; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...m, ...b); x.stroke();
  x.fillStyle = `rgba(190,255,150,${ctx.on})`;
  if (Math.sin(ctx.t * 0.9) > -0.93) for (const s of [-1, 1]) { x.beginPath(); x.arc(p[0] + s * r * 0.4, p[1] - r * 0.05, r * 0.15, 0, TAU); x.fill(); }
}
const bulbs = (x, ctx, z, r, col = [255, 236, 190], u = 0, v = 0) => { if (ctx.on > 0.02) { blob(x, ctx, u, v, z, r * 2.6, ctx.col || col, 0.55 * ctx.on); blob(x, ctx, u, v, z, r * 0.9, [255, 255, 245], 0.95 * ctx.on); } };
const glassTop = (c, on) => (on > 0.02 && c ? c : [240, 238, 230]);

// ---------------------------------------------------------------- shapes
const seat = (o, arms = 1) => {
  const { w, d } = o, c = o.rgb || CLOTH, l = c.map((n) => n * 1.05), a = arms ? 150 : 0;
  const out = [B(-w / 2, -d / 2, w / 2, -d / 2 + 210, 0, 760, c), B(-w / 2 + a, -d / 2 + 210, w / 2 - a, d / 2, 0, 420, l)];
  if (arms) out.push(B(-w / 2, -d / 2 + 210, -w / 2 + a, d / 2, 0, 580, c), B(w / 2 - a, -d / 2 + 210, w / 2, d / 2, 0, 580, c));
  return out;
};
const bed = (o) => {
  const { w, d } = o, c = o.rgb || CLOTH, two = w > 1250, pw = two ? w / 2 - 130 : w - 200;
  const out = [B(-w / 2, -d / 2, w / 2, -d / 2 + 90, 0, 900, WOOD), B(-w / 2, -d / 2 + 90, w / 2, d / 2, 0, 470, c)];
  for (const s of two ? [-1, 1] : [0]) out.push(B(s * (w / 4) - pw / 2, -d / 2 + 140, s * (w / 4) + pw / 2, -d / 2 + 520, 470, 570, WHITE));
  out.push(B(-w / 2 - 15, -d / 2 + 760, w / 2 + 15, d / 2 + 10, 470, 510, c.map((n) => n * 0.88)));
  return out;
};
const table = (o) => (o.round ? [C(0, 0, 60, 0, 690, WOOD), C(0, 0, o.w / 2, 690, 735, o.rgb || WOOD, { n: 24 })] : [...legs(o.w, o.d, 680, (o.rgb || WOOD).map((n) => n * 0.8)), B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 680, 730, o.rgb || WOOD)]);
const box = (h, col, top) => (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, o.h || h, o.rgb || col), ...(top ? [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, o.h || h, (o.h || h) + 35, top)] : [])];
const cabinet = (h) => (o) => {
  const n = Math.max(1, Math.round(o.w / 620)), s = o.w / n;
  return Array.from({ length: n }, (_, i) => B(-o.w / 2 + i * s + 4, -o.d / 2, -o.w / 2 + (i + 1) * s - 4, o.d / 2, 0, o.h || h, o.rgb || WOOD_L));
};
const doorLines = (h) => (x, ctx) => {
  if (!ctx.faces([0, 1])) return;
  const o = ctx.item, n = Math.max(1, Math.round(o.w / 620)), s = o.w / n;
  x.strokeStyle = "rgba(60,45,30,.35)"; x.lineWidth = Math.max(1, 14 * ctx.k);
  for (let i = 0; i < n; i++) { const u = -o.w / 2 + (i + 0.5) * s, a = ctx.pt(u, o.d / 2 + 2, h * 0.4), b = ctx.pt(u, o.d / 2 + 2, h * 0.6); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
};

/** Pendant fixtures: `rep` fixtures of `n` lamps, hung in a line under a bar or in a circle under a round plate. */
export const PENDANT = { layouts: { line: N("En long", "In a line"), round: N("En rond", "In a circle") }, shades: { cone: N("Cône", "Cone"), globe: N("Globe", "Globe"), dome: N("Dôme", "Dome"), tube: N("Tube", "Tube") } };
export function pendantSize(o) {
  const n = clampN(o.n || 1), rep = clampN(o.rep || 1), one = n === 1 ? 420 : o.layout === "round" ? 680 + Math.max(0, n - 4) * 90 : (n - 1) * 420 + 300;
  return [rep > 1 ? one + (rep - 1) * Math.max(1200, one + 250) : one, n > 1 && o.layout === "round" ? one : n > 1 ? 300 : 420];
}
export function pendantLamps(o) {
  const n = clampN(o.n || 1), rep = clampN(o.rep || 1), round = o.layout === "round" && n > 1, plain = pendantSize({ ...o, rep: 1 })[0];
  const gw = rep > 1 ? Math.min(round ? o.d : plain, (o.w / rep) * 0.92) : round ? Math.min(o.w, o.d) : o.w, groups = [], lamps = [];
  const R = round ? gw / 2 / (1 + 0.8 * Math.sin(Math.PI / n)) : 0, r = n === 1 ? Math.min(190, gw / 2) : round ? Math.min(150, gw / 2 - R) : Math.min(150, (gw / n) * 0.42);
  for (let g = 0; g < rep; g++) {
    const c = rep > 1 ? (g / (rep - 1) - 0.5) * (o.w - gw) : 0; groups.push({ u: c, w: gw, R });
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + 0.5; lamps.push(round ? { u: c + Math.cos(a) * R, v: Math.sin(a) * R, r, dz: ((i % 3) - 1) * 90 } : { u: c + (n > 1 ? (i / (n - 1) - 0.5) * (gw - 2 * r) : 0), v: 0, r, dz: 0 }); }
  }
  return { groups, lamps, round, n };
}
const shadeParts = (k, { u, v, r, dz }, c) => {
  const z = 1130 + dz, L = (a, b, z0, z1) => C(u, v, a * r, z + z0 * r, z + z1 * r, c, { r2: b * r });
  if (k === "globe") return [L(0.5, 0.92, 0, 0.32), L(0.92, 1, 0.32, 0.8), L(1, 0.85, 0.8, 1.3), L(0.85, 0.3, 1.3, 1.75)];
  if (k === "dome") return [L(1, 0.94, 0, 0.3), L(0.94, 0.68, 0.3, 0.65), L(0.68, 0.15, 0.65, 0.95)];
  if (k === "tube") return [L(0.5, 0.5, 0, 2.2)];
  return [L(1, 0.32, 0, 0.9)];
};
const hoop = (u, R, z, n = 14) => Array.from({ length: n }, (_, i) => { const p = (a, q) => [u + Math.cos((a / n) * 6.2832) * q, Math.sin((a / n) * 6.2832) * q]; return { q: [p(i, R - 32), p(i, R + 32), p(i + 1, R + 32), p(i + 1, R - 32)], z0: z, z1: z + 35, c: DARK }; });
const pendantParts = (o) => {
  const { groups, lamps, round, n } = pendantLamps(o), c = glassTop(o.lit, o.on), top = { globe: 1.75, dome: 0.95, tube: 2.2 }[o.shade] || 0.9, Z = 1640;
  return [...lamps.flatMap((l) => [...shadeParts(o.shade, l, o.on > 0.02 || !o.rgb ? c : o.rgb), C(l.u, l.v, 11, 1130 + l.dz + top * l.r, Z, DARK, { n: 4 })]),
    ...groups.flatMap((g) => (round ? hoop(g.u, g.R, Z) : n > 1 ? B(g.u - g.w / 2 + 40, -32, g.u + g.w / 2 - 40, 32, Z, Z + 35, DARK) : C(g.u, 0, 55, Z, Z + 35, DARK)))];
};
/** Position along the width of each lamp of a row. */
export const lampRow = (o, def) => { const n = clampN(o.n || def); return Array.from({ length: n }, (_, i) => (n > 1 ? (i / (n - 1) - 0.5) * Math.max(0, o.w - 380) : 0)); };
const clampN = (n) => Math.max(1, Math.min(12, Math.round(n)));
/** Staircases: the steps from bottom to top, as { q: polygon, t: 0..1 height, out: edge one leaves by, side: edges that carry a stringer, l and r: edges on the left and on the right when going up }. */
export const STAIRS = { straight: N("Droit", "Straight"), quarter: N("Quart tournant", "Quarter turn"), half: N("Demi-tour", "Half turn"), spiral: N("Colimaçon", "Spiral") };
export const STAIR_RISE = 1170;
export const stairSize = (o) => ({ quarter: [2100, 2100], half: [1950, 2300], spiral: [1600, 1600] })[o.shape] || [950, 2800];
export function stairSteps(o) {
  const [w0, d0] = stairSize(o), W = (o.w || w0) / 2, D = (o.d || d0) / 2, out = [], R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  // `n` steps going up from v1 to v0, or from u0 to u1.
  const up = (u0, u1, v1, v0, n) => { for (let i = 0; i < n; i++) out.push({ q: R(u0, lerp(v1, v0, (i + 1) / n), u1, lerp(v1, v0, i / n)), out: 0, side: [1, 3], l: [3], r: [1] }); };
  if (o.shape === "quarter") {
    const a = Math.min(950, W, D); up(-W, -W + a, D, -D + a, 4); out.push({ q: R(-W, -D, -W + a, -D + a), side: [0, 3], l: [3, 0], r: [] });
    for (let i = 0; i < 4; i++) out.push({ q: R(lerp(-W + a, W, i / 4), -D, lerp(-W + a, W, (i + 1) / 4), -D + a), out: 1, side: [0, 2], l: [0], r: [2] });
  } else if (o.shape === "half") {
    const a = Math.min(950, D); up(-W, 0, D, -D + a, 4); out.push({ q: R(-W, -D, W, -D + a), side: [0, 1, 3], l: [3, 0, 1], r: [] });
    for (let i = 0; i < 4; i++) out.push({ q: R(0, lerp(-D + a, D, i / 4), W, lerp(-D + a, D, (i + 1) / 4)), out: 2, side: [1, 3], l: [1], r: [3] });
  } else if (o.shape === "spiral") {
    const n = 12, at = (i, r) => { const a = 1.57 + (i / n) * 5.4; return [Math.cos(a) * W * r, Math.sin(a) * D * r]; };
    for (let i = 0; i < n; i++) out.push({ q: [at(i, 0.1), at(i, 1), at(i + 1, 1), at(i + 1, 0.1)], out: 2, l: [1], r: [] });
  } else up(-W, W, D, -D, 9);
  return out.map((p, i) => ({ q: o.flip ? p.q.map(([u, v]) => [-u, v]) : p.q, out: i === out.length - 1 ? p.out : -1, side: p.side || [], l: o.flip ? p.r : p.l, r: o.flip ? p.l : p.r, t: (i + 1) / out.length }));
}
/** Stairs one can see through: a spiral always is, the others when `open` is set. */
export const openStairs = (o) => o.type === "stairs" && !!o.open && o.shape !== "spiral";
/** Banisters: which side, seen going up, and what they look like. */
export const RAIL_SIDES = { left: N("À gauche", "Left"), right: N("À droite", "Right"), both: N("Des deux côtés", "Both sides") };
export const RAIL_STYLES = { wall: N("Muret", "Low wall"), bars: N("Barreaux", "Bars"), glass: N("Verre", "Glass") };
const RAIL_H = 520, RAIL_WALL = 100;
/** Edges of a step that carry a banister, as [edge, 1 when it runs upwards or -1] from bottom to top. */
export function railEdges(o, step) {
  if (!RAIL_SIDES[o.rail]) return [];
  if (o.shape === "spiral") return [[[1, 1]]];
  // A mirrored staircase runs its edges the other way round.
  const left = step.l.map((j) => [j, o.flip ? -1 : 1]), right = step.r.map((j) => [j, o.flip ? 1 : -1]);
  return [o.rail !== "right" && left, o.rail !== "left" && right].filter((e) => e && e.length);
}
/** The line `d` inside edge j of a quad. */
function inset(q, j, d) {
  const a = q[j], b = q[(j + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
  let n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; if ((m[0] - a[0]) * n[0] + (m[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
  return [a, b].map((p) => [p[0] + n[0] * d, p[1] + n[1] * d]);
}
/** Steps make room for a low wall, so that the staircase keeps its size. */
function treads(o) {
  const steps = stairSteps(o); if ((o.rails || "wall") !== "wall") return steps;
  return steps.map((s) => { const q = s.q.slice(); for (const run of railEdges(o, s)) for (const [j] of run) { const [a, b] = inset(q, j, RAIL_WALL); q[j] = a; q[(j + 1) % 4] = b; } return { ...s, q }; });
}
/** Colour of the banister until one is chosen. */
export const railColor = (o) => { const k = o.rails || "wall", f = stairLook(o); return o.rgb3 || (k === "glass" ? MATERIALS.glass.c : f.own ? f.frame.c : k === "bars" ? DARK : [226, 221, 212]); };
function railParts(o) {
  const steps = stairSteps(o), rise = STAIR_RISE / steps.length, kind = RAIL_STYLES[o.rails] ? o.rails : "wall", c = railColor(o), cap = kind === "glass" ? DARK : c, hangs = openStairs(o) || o.shape === "spiral", out = [];
  for (const s of steps) for (const run of railEdges(o, s)) {
    const z = s.t * STAIR_RISE, edges = run.map(([j, way]) => { const pts = (d) => { const e = inset(s.q, j, d); return way > 0 ? e : e.reverse(); }, [a, b] = pts(0); return { pts, l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }), total = edges.reduce((n, e) => n + e.l, 0) || 1;
    let from = 0;
    edges.forEach((e, i) => {
      const at = (d, x) => { const [a, b] = e.pts(d); return [lerp(a[0], b[0], x / (e.l || 1)), lerp(a[1], b[1], x / (e.l || 1))]; }, top = (x) => z + RAIL_H + rise * ((from + x) / total - 0.5);
      // A strip along the edge, sloping with the stairs. It starts after the previous one at a corner.
      const strip = (d0, d1, lo, hi, more) => { const x0 = i ? d1 : 0, x1 = e.l, za = top(x0), zb = top(x1), lows = [lo(za), lo(zb), lo(zb), lo(za)], tops = [hi(za), hi(zb), hi(zb), hi(za)]; if (x1 - x0 > 1) out.push({ q: [at(d0, x0), at(d0, x1), at(d1, x1), at(d1, x0)], lows, tops, z0: Math.min(...lows), z1: Math.max(...tops), ...more }); };
      if (kind === "wall") strip(0, RAIL_WALL, (h) => (hangs ? Math.max(0, h - RAIL_H - rise - 60) : 0), (h) => h, { c });
      else {
        if (kind === "glass") strip(20, 40, () => z, (h) => h - 35, { c, mat: "glass" });
        else for (let k = 0, n = Math.max(1, Math.round(e.l / 300)); k < n; k++) { const x = ((k + 0.5) / n) * e.l, p = at(32, x); out.push(B(p[0] - 12, p[1] - 12, p[0] + 12, p[1] + 12, z, top(x) - 35, c)); }
        strip(10, 55, (h) => h - 35, (h) => h, { c: cap });
      }
      from += e.l;
    });
  }
  return out;
}
/** What stairs are made of: name, colour until one is chosen, `a` how much hides what is behind. */
export const MATERIALS = {
  plain: { n: N("Uni", "Plain"), c: WOOD }, wood: { n: N("Bois", "Wood"), c: [164, 118, 74] }, metal: { n: N("Métal", "Metal"), c: [98, 104, 114] },
  concrete: { n: N("Béton", "Concrete"), c: [172, 171, 166] }, marble: { n: N("Marbre", "Marble"), c: [232, 230, 226] }, glass: { n: N("Verre", "Glass"), c: [176, 218, 228], a: 0.4 },
};
/** Steps, and what carries them: { mat, c } each. The structure matches the steps until it is chosen. */
export function stairLook(o) {
  const own = MATERIALS[o.mat2] || o.rgb2, mat = MATERIALS[o.mat] ? o.mat : "plain", mat2 = MATERIALS[o.mat2] ? o.mat2 : own ? "plain" : mat, c = o.rgb || MATERIALS[mat].c;
  return { step: { mat, c }, frame: { mat: mat2, c: o.rgb2 || (own ? MATERIALS[mat2].c : c) }, own: !!own };
}
function stairParts(o) { return [...stepParts(o), ...railParts(o)]; }
function stepParts(o) {
  const { step, frame, own } = stairLook(o), tread = 40;
  if (openStairs(o)) return openStairParts(o, step, own ? frame : { ...frame, c: frame.c.map((x) => Math.round(x * 0.72)) });
  if (o.shape === "spiral") return [...treads(o).map((p) => ({ q: p.q, z0: p.t * STAIR_RISE - 70, z1: p.t * STAIR_RISE, ...step })), { ...C(0, 0, 60, 0, STAIR_RISE + 60, GREY, { n: 8 }), ...(own ? frame : {}) }];
  return treads(o).flatMap((p) => { const z = p.t * STAIR_RISE; return own ? [{ q: p.q, z0: 0, z1: z - tread, ...frame }, { q: p.q, z0: z - tread, z1: z, ...step }] : [{ q: p.q, z0: 0, z1: z, ...step }]; });
}
/** Thin treads on stepped stringers, with nothing in between. */
function openStairParts(o, step, frame) {
  const steps = treads(o), rise = STAIR_RISE / steps.length, tread = 40, beam = 45;
  return steps.flatMap(({ q, t, side }) => {
    const z = t * STAIR_RISE - tread;
    return [{ q, z0: z, z1: z + tread, ...step }, ...side.map((j) => {
      const [a, b] = inset(q, j, beam);
      return { q: [q[j], q[(j + 1) % 4], b, a], z0: Math.max(0, z - rise - 50), z1: z, ...frame };
    })];
  });
}
const LIGHTS = ["light", "switch", "input_boolean"];

/**
 * g: group, i: icon, s: default size [w, d], dom: domains of the main entity,
 * styles: variants kept in `style`, size(o): size of a variant, pieces: drawn piece by piece, so that things can stand inside,
 * x: optional extra entities, parts(o): shape, fx(canvas, ctx): animation,
 * lamp: it lights the room, always: moves even without an entity.
 */
export const CATALOG = {
  // Lights
  ceiling: { g: "light", i: "mdi:ceiling-light", s: [420, 420], n: N("Plafonnier", "Ceiling light"), dom: LIGHTS, lamp: 3400, z: 1250, fx: (x, c) => bulbs(x, c, 1250, 110) },
  pendant: { g: "light", i: "mdi:ceiling-light-multiple", s: [420, 420], n: N("Suspension", "Pendant"), dom: LIGHTS, lamp: 3000, z: 1960, row: 1, size: pendantSize, parts: pendantParts, fx: (x, c) => { for (const l of pendantLamps(c.item).lamps) bulbs(x, c, 1130 + l.dz + l.r * (c.item.shade === "globe" ? 0.85 : 0.15), l.r * 0.65, undefined, l.u, l.v); } },
  spots: { g: "light", i: "mdi:track-light", s: [1600, 120], n: N("Spots", "Spotlights"), dom: LIGHTS, lamp: 2900, z: 1200, row: 4, fx: (x, c) => { if (c.on > 0.02) for (const u of lampRow(c.item, 4)) blob(x, c, u, 0, 1200, 150, c.col || [255, 236, 190], 0.9 * c.on); } },
  floor_lamp: { g: "light", i: "mdi:floor-lamp", s: [360, 360], n: N("Lampadaire", "Floor lamp"), dom: LIGHTS, lamp: 2300, z: 1420, parts: (o) => [C(0, 0, 140, 0, 30, DARK), C(0, 0, 18, 30, 1080, DARK, { n: 6 }), C(0, 0, 190, 1080, 1340, glassTop(o.lit, o.on), { r2: 120 })], fx: (x, c) => bulbs(x, c, 1200, 150) },
  table_lamp: { g: "light", i: "mdi:lamp", s: [280, 280], n: N("Lampe de table", "Table lamp"), dom: LIGHTS, lamp: 1800, z: 1080, parts: (o) => [C(0, 0, 70, 560, 760, POT), C(0, 0, 150, 760, 940, glassTop(o.lit, o.on), { r2: 95 })], fx: (x, c) => bulbs(x, c, 850, 120) },
  led_strip: { g: "light", i: "mdi:led-strip-variant", s: [1600, 60], n: N("Ruban LED", "LED strip"), dom: LIGHTS, lamp: 2000, z: 900, fx: (x, c) => {
    if (c.on < 0.02) return;
    const n = 22, h = c.item.h || 40;
    x.lineCap = "round"; x.lineWidth = Math.max(2.5, 60 * c.k);
    for (let i = 0; i < n; i++) {
      const a = c.pt((i / n - 0.5) * c.item.w, 0, h), b = c.pt(((i + 1) / n - 0.5) * c.item.w, 0, h), col = c.effect ? `hsla(${(c.t * 40 + (i / n) * 360) % 360},95%,62%,${c.on})` : rgba(c.col || [255, 196, 130], c.on);
      x.strokeStyle = x.shadowColor = col; x.shadowBlur = 16; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
    }
    x.shadowBlur = 0;
  } },
  wall_light: { g: "light", i: "mdi:wall-sconce-flat", s: [220, 120], n: N("Applique", "Wall light"), dom: LIGHTS, lamp: 1800, z: 1150, parts: (o) => [B(-90, -60, 90, 40, 800, 980, glassTop(o.lit, o.on))], fx: (x, c) => bulbs(x, c, 890, 110) },
  candle: { g: "light", i: "mdi:candle", s: [160, 160], n: N("Bougie", "Candle"), dom: LIGHTS, lamp: 1000, z: 900, parts: () => [C(0, 0, 50, 0, 380, WHITE)], fx: (x, c) => { const f = 0.8 + 0.2 * Math.sin(c.t * 11) * Math.sin(c.t * 7); blob(x, c, 0, 0, 440, 190 * f, [255, 170, 70], 0.9 * c.on); blob(x, c, 0, 0, 430, 60, [255, 250, 210], c.on); } },
  tree: { g: "light", i: "mdi:pine-tree", s: [1200, 1200], n: N("Sapin de Noël", "Christmas tree"), dom: LIGHTS, lamp: 2100, z: 2150, parts: (o) => { const r = o.w / 2; return [C(0, 0, 130, 0, 260, WOOD), C(0, 0, r, 260, 900, GREEN, { r2: r * 0.5 }), C(0, 0, r * 0.78, 850, 1450, GREEN.map((c) => c * 1.06), { r2: r * 0.32 }), C(0, 0, r * 0.52, 1400, 1980, GREEN.map((c) => c * 1.12), { r2: 10 })]; }, fx: (x, c) => {
    const col = ["#ffd36b", "#ff6b6b", "#7cc4ff", "#b6ff9e", "#ffffff"], R = c.item.w / 2;
    for (let i = 0; i < 46; i++) {
      const f = i / 46, a = i * 2.4, z = 330 + f * 1560, layer = z < 880 ? 1 - 0.5 * ((z - 260) / 640) : z < 1430 ? 0.78 - 0.46 * ((z - 850) / 600) : 0.52 * (1 - (z - 1400) / 580);
      const u = Math.cos(a) * R * layer, v = Math.sin(a) * R * layer;
      if (!c.faces([Math.cos(a), Math.sin(a)])) continue;
      const p = c.pt(u, v, z), tw = c.on * (0.45 + 0.55 * Math.max(0, Math.sin(c.t * 2.2 + i * 1.7)));
      x.globalAlpha = 0.25 + 0.75 * tw; x.fillStyle = x.shadowColor = col[i % 5]; x.shadowBlur = 9 * tw;
      x.beginPath(); x.arc(p[0], p[1], Math.max(1.1, 26 * c.k), 0, TAU); x.fill();
    }
    x.shadowBlur = 0; x.globalAlpha = 1;
    const s = c.pt(0, 0, 2040), r = Math.max(3, 95 * c.k); x.fillStyle = x.shadowColor = "#ffd75e"; x.shadowBlur = 16 * c.on; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, q = i % 2 ? r * 0.42 : r; x.lineTo(s[0] + Math.cos(a) * q, s[1] + Math.sin(a) * q); }
    x.fill(); x.shadowBlur = 0;
  } },

  // Screens and sound
  tv: { g: "media", i: "mdi:television", s: [1400, 60], n: N("Télévision", "TV"), dom: ["media_player", "switch", "binary_sensor", "remote"], x: [E("power", ["sensor"], "power")], hud: 0, glow: [120, 150, 255], parts: (o) => { const z = o.h ?? 480; return [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, z, z + o.w * 0.52, DARK)]; }, fx: (x, c) => { const z = c.item.h ?? 480, h = c.item.w * 0.52; if (c.on > 0.02) { screen(x, c, -c.item.w / 2 + 25, c.item.w / 2 - 25, c.item.d / 2 + 3, z + 25, z + h - 25); const a = c.pt(-c.item.w / 2, 0, z + h), b = c.pt(c.item.w / 2, 0, z + h); x.strokeStyle = x.shadowColor = `rgba(130,160,255,${c.on})`; x.shadowBlur = 20; x.lineWidth = Math.max(2, 40 * c.k); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.shadowBlur = 0; } } },
  // `shot` is the picture on the wall: { d, w, z }, see pictureOf(). The engine draws `picture` at its own depth.
  projector: { g: "media", i: "mdi:projector", s: [340, 280], n: N("Vidéoprojecteur", "Projector"), dom: ["media_player", "switch", "binary_sensor", "remote"], x: [E("power", ["sensor"], "power")], hud: 0, glow: [120, 150, 255],
    parts: (o) => { const z = o.h ?? 1250, a = o.w / 2, b = o.d / 2; return [B(-a, -b, a, b, z, z + 120, WHITE), C(a * 0.45, b, 42, z + 25, z + 95, DARK), ...(z >= 1000 ? [C(0, 0, 22, z + 120, 1640, DARK, { n: 6 })] : [])]; },
    fx: (x, c) => {
      const { shot: s, w, d, h = 1250 } = c.item; if (!s || c.on < 0.02) return;
      const lens = [w * 0.225, d / 2 + 45, h + 60], a = s.w / 2, top = s.z + s.w * 0.5625, p = c.pt(...lens), q = [[-a, s.z], [a, s.z], [a, top], [-a, top]].map(([u, z]) => c.pt(u, s.d, z)), m = c.pt(0, s.d, (s.z + top) / 2);
      const hue = 222 + 20 * Math.sin(c.t * 0.43), g = x.createLinearGradient(...p, ...m); g.addColorStop(0, `hsla(${hue},90%,88%,${0.34 * c.on})`); g.addColorStop(1, `hsla(${hue},90%,75%,${0.05 * c.on})`);
      x.save(); x.globalCompositeOperation = "lighter"; x.fillStyle = g; q.forEach((e, i) => { shape(x, [p, e, q[(i + 1) % 4]]); x.fill(); }); x.restore();
      blob(x, c, ...lens, 130, [215, 230, 255], 0.95 * c.on);
    },
    picture: (x, c) => { const s = c.item.shot; if (c.on > 0.02) screen(x, { ...c, faces: () => true, on: c.on * (c.faces([0, -1]) ? 0.94 : 0.3) }, -s.w / 2, s.w / 2, s.d, s.z, s.z + s.w * 0.5625); } },
  speaker: { g: "media", i: "mdi:speaker", s: [200, 200], n: N("Enceinte", "Speaker"), dom: ["media_player"], parts: (o) => [C(0, 0, o.w / 2, 0, o.h || 420, DARK)], fx: (x, c) => { if (c.on > 0.02) { waves(x, c, (c.item.h || 420) + 60, [140, 180, 255], 520, 3, 0.7); notes(x, c, (c.item.h || 420) + 60); } } },
  console: { g: "media", i: "mdi:gamepad-variant", s: [380, 260], n: N("Console de jeu", "Game console"), dom: ["media_player", "switch", "binary_sensor"], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 420, 490, DARK)], fx: (x, c) => blob(x, c, 0, c.item.d / 2, 455, 180, [90, 140, 255], 0.9 * c.on * (0.8 + 0.2 * Math.sin(c.t * 2))) },
  server: { g: "media", i: "mdi:server", s: [600, 600], n: N("Serveur, box", "Server, router"), dom: ["binary_sensor", "switch", "device_tracker", "sensor"], onDefault: 1, parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, o.h || 700, DARK)], fx: (x, c) => { if (!c.faces([0, 1])) return; for (let i = 0; i < 8; i++) { const p = c.pt(((i % 4) / 3 - 0.5) * c.item.w * 0.6, c.item.d / 2 + 3, (c.item.h || 700) * (i < 4 ? 0.72 : 0.5)); x.fillStyle = Math.sin(c.t * (3 + i) + i * 9) > -0.2 ? `rgba(110,255,150,${c.on})` : "rgba(60,80,70,.9)"; x.beginPath(); x.arc(p[0], p[1], Math.max(1, 20 * c.k), 0, TAU); x.fill(); } } },

  // Laundry and kitchen
  washer: { g: "home", i: "mdi:washing-machine", s: [620, 620], n: N("Lave-linge", "Washing machine"), dom: ["sensor", "binary_sensor", "switch"], x: [E("phase", ["sensor"]), E("remaining", ["sensor"]), E("power", ["sensor"], "power")], hud: 1, shake: 1, parts: box(850, WHITE), fx: (x, c) => drum(x, c, c.item.h || 850, c.item.w) },
  dryer: { g: "home", i: "mdi:tumble-dryer", s: [620, 620], n: N("Sèche-linge", "Tumble dryer"), dom: ["sensor", "binary_sensor", "switch"], x: [E("remaining", ["sensor"]), E("power", ["sensor"], "power")], hud: 1, shake: 0.4, parts: box(850, WHITE), fx: (x, c) => drum(x, { ...c, phase: "dry" }, c.item.h || 850, c.item.w) },
  dishwasher: { g: "home", i: "mdi:dishwasher", s: [600, 600], n: N("Lave-vaisselle", "Dishwasher"), dom: ["sensor", "binary_sensor", "switch"], x: [E("remaining", ["sensor"]), E("power", ["sensor"], "power")], hud: 1, parts: box(870, WHITE), fx: (x, c) => { if (c.on < 0.02) return; const w = c.item.w, d = c.item.d, h = c.item.h || 870; for (let i = 0; i < 9; i++) { const f = (c.t * 0.9 + i / 9) % 1; blob(x, c, (((i * 37) % 10) / 10 - 0.45) * w, d * 0.3, h + f * 260, 55, [130, 200, 255], c.on * (1 - f)); } blob(x, c, 0, d / 2, h * 0.5, 420, [80, 165, 255], 0.5 * c.on * (0.75 + 0.25 * Math.sin(c.t * 3))); } },
  oven: { g: "home", i: "mdi:stove", s: [600, 600], n: N("Four, plaque", "Oven, hob"), dom: ["sensor", "binary_sensor", "switch", "climate"], x: [E("remaining", ["sensor"]), E("power", ["sensor"], "power")], hud: 1, parts: box(900, METAL, DARK), fx: (x, c) => { const w = c.item.w, d = c.item.d; for (const [u, v] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) { const q = Array.from({ length: 18 }, (_, i) => c.pt(u * w + Math.cos((i / 18) * TAU) * 85, v * d + Math.sin((i / 18) * TAU) * 85, 938)); shape(x, q); x.strokeStyle = c.on > 0.02 ? `rgba(255,${90 + 40 * Math.sin(c.t * 2)},40,${c.on})` : "rgba(150,156,166,.6)"; x.lineWidth = Math.max(1, 22 * c.k); x.stroke(); } if (c.on > 0.02) steam(x, c, 950, [255, 240, 225], 0, 0, 5, 600); } },
  coffee: { g: "home", i: "mdi:coffee-maker", s: [280, 380], n: N("Machine à café", "Coffee maker"), dom: ["switch", "binary_sensor", "sensor"], x: [E("power", ["sensor"], "power")], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 900, 1260, DARK)], fx: (x, c) => { if (c.on > 0.02) steam(x, c, 1270, [240, 235, 230], 0, 0, 5, 500); } },
  fridge: { g: "home", i: "mdi:fridge", s: [650, 680], n: N("Réfrigérateur", "Fridge"), dom: ["binary_sensor", "sensor", "climate"], parts: box(1500, METAL), fx: (x, c) => { if (c.on > 0.02) blob(x, c, 0, c.item.d / 2, 800, 900, [190, 225, 255], 0.75 * c.on); } },
  counter: { g: "kitchen", i: "mdi:countertop", s: [1800, 600], n: N("Plan de travail", "Kitchen counter"), dom: [], parts: (o) => [...cabinet(860)({ ...o, rgb: o.rgb || WHITE }), B(-o.w / 2 - 10, -o.d / 2, o.w / 2 + 10, o.d / 2 + 15, 860, 900, [206, 198, 186])], fx: doorLines(860) },
  island: { g: "kitchen", i: "mdi:table-furniture", s: [2000, 900], n: N("Îlot", "Kitchen island"), dom: [], parts: (o) => [B(-o.w / 2 + 40, -o.d / 2 + 40, o.w / 2 - 40, o.d / 2 - 40, 0, 860, o.rgb || WHITE), B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 860, 900, WOOD)] },
  sink: { g: "kitchen", i: "mdi:countertop-outline", s: [800, 600], n: N("Évier", "Sink"), dom: [], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 890, o.rgb || WHITE)], fx: (x, c) => { const w = c.item.w * 0.36, d = c.item.d * 0.3; shape(x, [c.pt(-w, -d, 892), c.pt(w, -d, 892), c.pt(w, d, 892), c.pt(-w, d, 892)]); x.fillStyle = "rgba(120,132,148,.9)"; x.fill(); faucet(x, c, 890, -c.item.d / 2 + 50, c.item.d * 0.04, 330); } },

  // Climate and air
  humidifier: { g: "climate", i: "mdi:air-humidifier", s: [270, 270], n: N("Humidificateur", "Humidifier"), dom: ["humidifier", "switch", "fan"], parts: (o) => [C(0, 0, o.w / 2, 0, o.h || 600, WHITE)], fx: (x, c) => { if (c.on > 0.02) steam(x, c, (c.item.h || 600) + 20); } },
  purifier: { g: "climate", i: "mdi:air-purifier", s: [300, 300], n: N("Purificateur d'air", "Air purifier"), dom: ["fan", "switch"], parts: (o) => [C(0, 0, o.w / 2, 0, o.h || 700, WHITE)], fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 4; i++) { const f = (c.t * 0.5 + i / 4) % 1; ring(x, c, 110 + f * 170, (c.item.h || 700) + f * 520, [150, 235, 200], 0.7 * (1 - f) * c.on, 26); } } },
  fan: { g: "climate", i: "mdi:fan", s: [450, 450], n: N("Ventilateur", "Fan"), dom: ["fan", "switch"], parts: () => [C(0, 0, 160, 0, 30, DARK), C(0, 0, 20, 30, 900, GREY, { n: 6 })], fx: (x, c) => { const n = 4; for (let i = 0; i < n; i++) { const a = c.on * c.t * 11 + (i / n) * TAU, F = (r, b) => c.pt(Math.cos(a + b) * r, 0, 1050 + Math.sin(a + b) * r); shape(x, [c.pt(0, 0, 1050), F(210, -0.32), F(230, 0), F(200, 0.32)]); x.fillStyle = "rgba(150,170,200,.85)"; x.fill(); } x.strokeStyle = "rgba(90,98,112,.9)"; x.lineWidth = Math.max(1, 16 * c.k); shape(x, Array.from({ length: 24 }, (_, i) => c.pt(Math.cos((i / 24) * TAU) * 255, 0, 1050 + Math.sin((i / 24) * TAU) * 255))); x.stroke(); } },
  ceiling_fan: { g: "climate", i: "mdi:ceiling-fan", s: [1200, 1200], n: N("Ventilateur de plafond", "Ceiling fan"), dom: ["fan", "switch"], fx: (x, c) => { for (let i = 0; i < 4; i++) { const a = c.on * c.t * 7 + (i / 4) * TAU, R = c.item.w / 2, F = (r, b) => c.pt(Math.cos(a + b) * r, Math.sin(a + b) * r, 1500); shape(x, [F(80, -0.5), F(R, -0.1), F(R, 0.12), F(80, 0.5)]); x.fillStyle = "rgba(120,92,66,.8)"; x.fill(); } } },
  ac: { g: "climate", i: "mdi:air-conditioner", s: [900, 230], n: N("Climatisation", "Air conditioner"), dom: ["climate", "switch", "fan"], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 1050, 1330, WHITE)], fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 9; i++) { const f = (c.t * 0.5 + i / 9) % 1; blob(x, c, ((i % 5) / 4 - 0.5) * c.item.w * 0.8, c.item.d / 2 + f * 900, 1060 - f * 500, 190, c.heat ? [255, 150, 80] : [120, 200, 255], 0.4 * c.on * Math.sin(f * Math.PI)); } } },
  radiator: { g: "climate", i: "mdi:radiator", s: [1000, 110], n: N("Radiateur", "Radiator"), dom: ["climate", "switch", "binary_sensor"], x: [E("power", ["sensor"], "power")], parts: (o) => { const n = Math.max(3, Math.round(o.w / 150)), s = o.w / n; return Array.from({ length: n }, (_, i) => B(-o.w / 2 + i * s + 12, -o.d / 2, -o.w / 2 + (i + 1) * s - 12, o.d / 2, 90, 640, o.on > 0.3 ? [240, 214, 200] : WHITE)); }, fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 6; i++) { const f = (c.t * 0.35 + i / 6) % 1; blob(x, c, (i / 5 - 0.5) * c.item.w * 0.8 + Math.sin(c.t * 2 + i) * 40, 0, 660 + f * 620, 190, [255, 130, 60], 0.4 * c.on * (1 - f)); } } },
  fireplace: { g: "climate", i: "mdi:fireplace", s: [1100, 500], n: N("Cheminée, poêle", "Fireplace, stove"), dom: ["switch", "climate", "binary_sensor", "light"], glow: [255, 140, 60], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 950, [96, 92, 92])], fx: (x, c) => { const w = c.item.w * 0.32, v = c.item.d / 2 + 3; if (c.faces([0, 1])) { shape(x, [c.pt(-w, v, 120), c.pt(w, v, 120), c.pt(w, v, 640), c.pt(-w, v, 640)]); x.fillStyle = "#17120f"; x.fill(); } if (c.on > 0.02) for (let i = 0; i < 9; i++) { const f = (c.t * 0.9 + i * 0.37) % 1; blob(x, c, (i / 8 - 0.5) * w * 1.7 + Math.sin(c.t * 5 + i) * 25, v, 150 + f * 380, 150 * (1 - f * 0.6), [255, 160 - f * 80, 50], 0.8 * (1 - f) * c.on); } } },
  water_heater: { g: "climate", i: "mdi:water-boiler", s: [560, 560], n: N("Chauffe-eau", "Water heater"), dom: ["water_heater", "switch", "sensor", "binary_sensor"], x: [E("power", ["sensor"], "power")], parts: (o) => [C(0, 0, o.w / 2, 0, 1350, WHITE)], fx: (x, c) => blob(x, c, 0, c.item.d / 2, 300, 260, [255, 120, 60], 0.8 * c.on * (0.7 + 0.3 * Math.sin(c.t * 3))) },

  // Machines
  vacuum: { g: "machine", i: "mdi:robot-vacuum", s: [350, 350], n: N("Robot aspirateur", "Robot vacuum"), dom: ["vacuum"], x: [E("map", ["camera", "image"])], hud: 1, moves: 1, parts: (o) => [C(0, 0, o.w / 2, 15, 100, DARK), C(0, 0, 50, 100, 125, GREY)], fx: (x, c) => { if (c.on > 0.02) { waves(x, c, 20, [110, 170, 255], 420, 2, 0.8); const p = c.pt(0, 0, 125); x.fillStyle = `rgba(110,190,255,${c.on})`; x.shadowColor = "#6ebeff"; x.shadowBlur = 12; x.beginPath(); x.arc(p[0], p[1], Math.max(2, 34 * c.k), 0, TAU); x.fill(); x.shadowBlur = 0; } } },
  mower: { g: "machine", i: "mdi:robot-mower", s: [600, 450], n: N("Robot tondeuse", "Robot mower"), dom: ["lawn_mower", "vacuum"], hud: 1, parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 40, 260, DARK)], fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 8; i++) { const f = (c.t * 1.2 + i / 8) % 1, a = i * 2.4; blob(x, c, Math.cos(a) * (250 + f * 300), Math.sin(a) * (200 + f * 260), 60 + Math.sin(f * Math.PI) * 260, 45, [110, 200, 90], c.on * (1 - f)); } } },
  battery: { g: "machine", i: "mdi:home-battery", s: [800, 260], n: N("Batterie de maison", "Home battery"), dom: ["sensor", "binary_sensor"], x: [E("power", ["sensor"], "power"), E("progress", ["sensor"], "battery")], hud: 1, parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 120, 1250, WHITE)], fx: (x, c) => {
    if (!c.faces([0, 1])) return;
    const o = c.item, p = c.progress ?? 0.5, v = o.d / 2 + 2, q = (z0, z1, w) => [c.pt(-w, v, z0), c.pt(w, v, z0), c.pt(w, v, z1), c.pt(-w, v, z1)], g = `rgb(${p < 0.2 ? "255,140,70" : "88,214,130"})`;
    shape(x, q(260, 1110, 130)); x.fillStyle = "rgb(38,46,58)"; x.fill();
    const N5 = 6; x.fillStyle = x.shadowColor = g;
    for (let i = 0; i < N5; i++) { const lit = clampU(p * N5 - i), z = 290 + i * 134; if (lit <= 0) continue; x.globalAlpha = lit * (c.on > 0.02 ? 0.6 + 0.4 * Math.sin(c.t * 4 - i * 0.9) : 0.8); x.shadowBlur = 8 * c.on; shape(x, q(z, z + 105, 95)); x.fill(); }
    x.globalAlpha = 1; x.shadowBlur = 0;
  } },
  printer3d: { g: "machine", i: "mdi:printer-3d", s: [480, 480], n: N("Imprimante 3D", "3D printer"), dom: ["sensor", "binary_sensor", "switch"], x: [E("progress", ["sensor"]), E("remaining", ["sensor"]), E("power", ["sensor"], "power")], hud: 1, parts: (o) => { const z = o.h ?? 590; return [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, z, z + 60, DARK), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => B(a * (o.w / 2 - 15) - 15, b * (o.d / 2 - 15) - 15, a * (o.w / 2 - 15) + 15, b * (o.d / 2 - 15) + 15, z + 60, z + 480, DARK))]; }, fx: (x, c) => {
    const o = c.item, z = (o.h ?? 590) + 62, w = o.w / 2 - 40, d = o.d / 2 - 40, pr = c.progress == null ? 0.5 : c.progress, top = z + 20 + pr * 260, col = [255, 140, 60];
    shape(x, [c.pt(-w, -d, z + 6), c.pt(w, -d, z + 6), c.pt(w, d, z + 6), c.pt(-w, d, z + 6)]); x.fillStyle = "rgba(90,98,112,.95)"; x.fill();
    if (c.on > 0.02 || c.done) {
      const s = 95, T = Math.PI / 4, side = (a) => { const p = [Math.cos(a) * s, Math.sin(a) * s], q = [Math.cos(a + Math.PI / 2) * s, Math.sin(a + Math.PI / 2) * s]; const m = a + T; if (!c.faces([Math.cos(m), Math.sin(m)])) return; shape(x, [c.pt(...p, z + 10), c.pt(...q, z + 10), c.pt(...q, top), c.pt(...p, top)]); x.fillStyle = rgba(col.map((n) => Math.round(n * (0.75 + 0.2 * Math.cos(m)))), 1); x.fill(); };
      for (let i = 0; i < 4; i++) side(T + (i * Math.PI) / 2);
      shape(x, [0, 1, 2, 3].map((i) => c.pt(Math.cos(T + (i * Math.PI) / 2) * s, Math.sin(T + (i * Math.PI) / 2) * s, top))); x.fillStyle = "rgb(255,176,104)"; x.fill();
    }
    const hx = c.on > 0.02 ? Math.sin(c.t * 3.1) * 85 * c.on : -w * 0.8, hy = c.on > 0.02 ? Math.sin(c.t * 1.7 + 1) * 80 * c.on : -d * 0.8, hz = c.on > 0.02 ? top + 12 : z + 330;
    x.strokeStyle = "rgba(170,178,190,.95)"; x.lineWidth = Math.max(1, 16 * c.k); x.beginPath(); x.moveTo(...c.pt(-w, hy, hz + 90)); x.lineTo(...c.pt(w, hy, hz + 90)); x.stroke();
    const a = c.pt(hx, hy, hz), b = c.pt(hx, hy, hz + 110); x.strokeStyle = "#e9edf3"; x.lineWidth = Math.max(2, 55 * c.k); x.beginPath(); x.moveTo(...b); x.lineTo(a[0], a[1] - 25 * c.k); x.stroke();
    if (c.on > 0.02) blob(x, c, hx, hy, hz, 90, [255, 190, 90], c.on);
    const e = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => c.pt(u, v, z + 418)); shape(x, e); x.fillStyle = "rgba(170,205,235,.16)"; x.fill(); x.strokeStyle = "rgba(60,66,78,.9)"; x.lineWidth = Math.max(1, 26 * c.k); x.stroke();
  } },
  car: { g: "machine", i: "mdi:car-electric", s: [4300, 1800], n: N("Voiture", "Car"), dom: ["binary_sensor", "sensor", "switch", "device_tracker"], x: [E("progress", ["sensor"], "battery")], parts: (o) => { const c = o.rgb || [96, 122, 160], w = o.w / 2, d = o.d / 2; return [B(-w, -d, w, d, 180, 720, c), B(-w * 0.5, -d * 0.88, w * 0.55, d * 0.88, 720, 1250, c.map((n) => n * 0.72))]; }, fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 5; i++) { const f = (c.t * 0.5 + i / 5) % 1; blob(x, c, -c.item.w / 2 + f * c.item.w, c.item.d / 2 + 40, 320, 190, [110, 255, 160], c.on * Math.sin(f * Math.PI)); } } },
  pool: { g: "machine", i: "mdi:pool", s: [6000, 3000], n: N("Piscine, bassin", "Pool, pond"), dom: ["switch", "binary_sensor", "climate"], onDefault: 1, always: 1, flat: 1, fx: (x, c) => { const { w, d } = c.item, q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map((p) => c.pt(...p, 10)); x.save(); shape(x, q); x.fillStyle = "rgb(64,160,205)"; x.fill(); x.strokeStyle = "#e6ebef"; x.lineWidth = Math.max(2, 120 * c.k); x.stroke(); x.clip(); x.strokeStyle = "rgba(225,247,255,.45)"; x.lineWidth = Math.max(1, 40 * c.k); for (let i = 1; i < 7; i++) { x.beginPath(); for (let j = 0; j <= 24; j++) { const u = (j / 24 - 0.5) * w, v = (i / 7 - 0.5) * d + Math.sin(j * 0.8 + c.t * 1.3 + i) * 70, p = c.pt(u, v, 12); j ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); } x.restore(); } },

  // Animals
  litter: { g: "pet", i: "mdi:cat", s: [540, 560], n: N("Litière", "Litter box"), dom: ["sensor", "binary_sensor", "vacuum", "switch"], x: [E("occupied", ["binary_sensor"])], hud: 1, parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 560, [214, 220, 228])], fx: (x, c) => { const f = c.item.d / 2 + 2, R = 175, rot = c.on * c.t * 2.2; if (c.faces([0, 1])) { shape(x, Array.from({ length: 24 }, (_, i) => c.pt(Math.cos((i / 24) * TAU) * R, f, 290 + Math.sin((i / 24) * TAU) * R))); x.fillStyle = "#2b303b"; x.fill(); if (c.on > 0.02) { x.strokeStyle = `rgba(120,190,255,${c.on})`; x.lineWidth = Math.max(1.5, 26 * c.k); for (let i = 0; i < 3; i++) { const a = rot + (i / 3) * TAU; x.beginPath(); x.moveTo(...c.pt(0, f, 290)); x.lineTo(...c.pt(Math.cos(a) * R * 0.85, f, 290 + Math.sin(a) * R * 0.85)); x.stroke(); } } } if (c.on > 0.02) for (let i = 0; i < 3; i++) { const a = rot + (i / 3) * TAU; const p = Array.from({ length: 7 }, (_, j) => c.pt(Math.cos(a + j * 0.13) * 190, Math.sin(a + j * 0.13) * 190, 564)); x.strokeStyle = `rgba(120,190,255,${c.on})`; x.lineWidth = Math.max(1.5, 32 * c.k); x.beginPath(); p.forEach((q, j) => (j ? x.lineTo(...q) : x.moveTo(...q))); x.stroke(); } if (c.occupied > 0.02) cat(x, { ...c, on: c.occupied }, 560); } },
  feeder: { g: "pet", i: "mdi:food-drumstick", s: [240, 300], n: N("Distributeur de croquettes", "Pet feeder"), dom: ["binary_sensor", "sensor", "switch", "event"], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 6, 0, 480, WHITE), C(0, o.d / 3.2, o.w * 0.36, 0, 60, METAL)], fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 9; i++) { const f = (c.t * 1.1 + i / 9) % 1; blob(x, c, Math.sin(i * 7) * 45, c.item.d / 6 + f * 45, 330 - f * f * 270, 38, [176, 116, 62], c.on); } } },
  fountain: { g: "pet", i: "mdi:fountain", s: [260, 260], n: N("Fontaine à eau", "Water fountain"), dom: ["switch", "binary_sensor", "sensor"], onDefault: 1, parts: (o) => [C(0, 0, o.w / 2, 0, 150, WHITE), C(0, 0, 25, 150, 230, METAL)], fx: (x, c) => { for (let i = 0; i < 10; i++) { const f = (c.t * 0.9 + i / 10) % 1, a = i * 0.63 * 2; blob(x, c, Math.cos(a) * f * 100, Math.sin(a) * f * 100, 240 + Math.sin(f * Math.PI) * 110 - f * 80, 32, [140, 205, 255], c.on * 0.95); } } },
  aquarium: { g: "pet", i: "mdi:fishbowl", s: [750, 450], n: N("Aquarium", "Aquarium"), dom: LIGHTS, lamp: 1900, z: 1300, always: 1, tint: [90, 190, 255], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 600, DARK)], fx: (x, c) => {
    const { w, d } = c.item, z0 = 602, z1 = 1040, on = 0.35 + 0.65 * c.on, hw = w / 2, hd = d / 2;
    const Q = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    N4.forEach((n, i) => { if (!c.faces(n)) return; const a = Q[i], b = Q[(i + 1) % 4], q = [c.pt(...a, z0), c.pt(...b, z0), c.pt(...b, z1), c.pt(...a, z1)], g = x.createLinearGradient(...q[0], ...q[3]); g.addColorStop(0, `rgba(${20 + 20 * on},${70 + 60 * on},${110 + 80 * on},.95)`); g.addColorStop(1, `rgba(${40 + 70 * on},${110 + 90 * on},${150 + 90 * on},.88)`); shape(x, q); x.fillStyle = g; x.shadowColor = "#5abeff"; x.shadowBlur = 16 * c.on; x.fill(); x.shadowBlur = 0; });
    shape(x, Q.map((p) => c.pt(...p, z1))); x.fillStyle = `rgba(${70 + 90 * on},${150 + 80 * on},${190 + 60 * on},.75)`; x.fill();
    for (let i = 0; i < 5; i++) { const sp = (0.25 + i * 0.05) * (0.45 + 0.55 * c.on), ph = c.t * sp + i * 1.9, u = Math.sin(ph) * hw * 0.74, v = Math.cos(ph * 0.7 + i) * hd * 0.5, z = 700 + ((i * 83) % 260) + Math.sin(c.t * 0.8 + i) * 22, p = c.pt(u, v, z), q = c.pt(u + Math.cos(ph) * 10, v, z), dir = q[0] >= p[0] ? 1 : -1, r = Math.max(2.2, 44 * c.k); x.fillStyle = ["#ff9f43", "#ffd34d", "#ff6b81", "#f1f5ff", "#ffb142"][i]; x.beginPath(); x.ellipse(p[0], p[1], r, r * 0.55, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(p[0] - dir * r * 0.8, p[1]); x.lineTo(p[0] - dir * r * 1.7, p[1] - r * 0.55); x.lineTo(p[0] - dir * r * 1.7, p[1] + r * 0.55); x.fill(); }
    for (let i = 0; i < 6; i++) { const f = (c.t * 0.35 + i / 6) % 1, p = c.pt(hw * 0.6 + Math.sin(f * 9 + i) * 18, 0, z0 + 40 + f * 380); x.strokeStyle = `rgba(230,248,255,${0.8 * (1 - f)})`; x.lineWidth = 1; x.beginPath(); x.arc(p[0], p[1], Math.max(1, 17 * c.k), 0, TAU); x.stroke(); }
  } },

  // Sensors and safety
  camera: { g: "sensor", i: "mdi:cctv", s: [140, 140], n: N("Caméra", "Camera"), dom: ["camera"], x: [E("asleep", ["switch", "input_boolean", "binary_sensor"])], z: 1500, parts: () => [C(0, 0, 60, 1040, 1150, WHITE)], floor: (x, c) => { if (c.on < 0.02) return; const r = 2600, g = x.createRadialGradient(0, 0, 60, 0, 0, r); g.addColorStop(0, `rgba(120,170,255,${0.34 * c.on})`); g.addColorStop(1, "rgba(120,170,255,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, Math.PI / 2 - 0.75, Math.PI / 2 + 0.75); x.fill(); }, fx: (x, c) => { if (c.on > 0.02 && c.t % 1.4 < 0.8) blob(x, c, 0, 0, 1200, 110, [255, 60, 60], c.on); } },
  motion: { g: "sensor", i: "mdi:motion-sensor", s: [120, 120], n: N("Détecteur de mouvement", "Motion sensor"), dom: ["binary_sensor"], z: 900, flat: 1, fx: (x, c) => { if (c.on > 0.02) waves(x, c, 12, [255, 205, 110], 1100, 3, 0.55); } },
  smoke: { g: "sensor", i: "mdi:smoke-detector", s: [140, 140], n: N("Détecteur de fumée", "Smoke detector"), dom: ["binary_sensor"], z: 1300, alarm: [255, 50, 40], fx: (x, c) => { if (c.on > 0.02) steam(x, c, 200, [70, 66, 70], 0, 0, 10, 1500); } },
  leak: { g: "sensor", i: "mdi:water-alert", s: [160, 160], n: N("Détecteur de fuite", "Leak sensor"), dom: ["binary_sensor"], z: 700, alarm: [60, 140, 255], flat: 1, fx: (x, c) => { if (c.on > 0.02) { waves(x, c, 10, [80, 170, 255], 800, 3, 0.4); blob(x, c, 0, 0, 10, 700, [80, 160, 255], 0.6 * c.on); } } },
  plug: { g: "sensor", i: "mdi:power-socket-eu", s: [120, 120], n: N("Prise, interrupteur", "Plug, switch"), dom: ["switch", "input_boolean", "script", "scene", "button"], z: 500, parts: () => [B(-50, -30, 50, 30, 200, 300, WHITE)], fx: (x, c) => blob(x, c, 0, 30, 250, 170, [120, 220, 255], 0.7 * c.on * (0.8 + 0.2 * Math.sin(c.t * 3))) },
  thing: { g: "sensor", i: "mdi:shape", s: [400, 400], n: N("Autre appareil", "Other device"), dom: [], any: 1, parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, o.h || 400, o.rgb || GREY)], fx: (x, c) => { if (c.on > 0.02) waves(x, c, (c.item.h || 400) + 10, [140, 190, 255], 300, 2, 0.6); } },

  // Living room and bedroom
  sofa: { g: "furniture", i: "mdi:sofa", s: [2100, 950], n: N("Canapé", "Sofa"), dom: [], parts: (o) => seat(o) },
  sofa_corner: { g: "furniture", i: "mdi:sofa", s: [2700, 2000], styles: SOFAS, size: sofaSize, pieces: 1, blocks: sofaBlocks, grips: sofaGrips, n: N("Canapé d'angle", "Corner sofa"), dom: [], parts: sofaParts },
  armchair: { g: "furniture", i: "mdi:sofa-single", s: [850, 850], n: N("Fauteuil", "Armchair"), dom: [], parts: (o) => seat(o) },
  bed: { g: "furniture", i: "mdi:bed-king", s: [1600, 2050], n: N("Lit double", "Double bed"), dom: ["binary_sensor"], parts: bed, fx: (x, c) => { if (c.on > 0.02) for (let i = 0; i < 3; i++) { const f = (c.t * 0.25 + i / 3) % 1, p = c.pt(150 + f * 260, -c.item.d / 4, 620 + f * 700); x.globalAlpha = c.on * Math.sin(f * Math.PI); x.fillStyle = "#e6edff"; x.font = `700 ${Math.max(8, (140 + f * 140) * c.k)}px sans-serif`; x.fillText("z", p[0], p[1]); x.globalAlpha = 1; } } },
  bed_single: { g: "furniture", i: "mdi:bed-single", s: [950, 2050], n: N("Lit simple", "Single bed"), dom: ["binary_sensor"], parts: bed },
  cot: { g: "furniture", i: "mdi:cradle", s: [700, 1300], n: N("Lit bébé", "Cot"), dom: [], parts: (o) => { const w = o.w / 2, d = o.d / 2; return [B(-w, -d, w, d, 0, 420, WHITE), B(-w, -d, w, -d + 40, 420, 850, WOOD_L), B(-w, d - 40, w, d, 420, 850, WOOD_L), B(-w, -d + 40, -w + 30, d - 40, 700, 850, WOOD_L), B(w - 30, -d + 40, w, d - 40, 700, 850, WOOD_L)]; } },
  table: { g: "furniture", i: "mdi:table-furniture", s: [1600, 900], n: N("Table", "Table"), dom: [], parts: table },
  table_round: { g: "furniture", i: "mdi:table-furniture", s: [1100, 1100], n: N("Table ronde", "Round table"), dom: [], parts: (o) => table({ ...o, round: 1 }) },
  coffee_table: { g: "furniture", i: "mdi:table-furniture", s: [1000, 600], n: N("Table basse", "Coffee table"), dom: [], parts: (o) => [...legs(o.w, o.d, 340, WOOD.map((n) => n * 0.8)), B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 340, 390, o.rgb || WOOD)] },
  chair: { g: "furniture", i: "mdi:chair-rolling", s: [430, 450], n: N("Chaise", "Chair"), dom: [], parts: (o) => { const c = o.rgb || CLOTH; return [...legs(o.w, o.d, 430, WOOD, 30), B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 430, 480, c), B(-o.w / 2, -o.d / 2, o.w / 2, -o.d / 2 + 45, 480, 880, c)]; } },
  office_chair: { g: "furniture", i: "mdi:chair-rolling", s: [560, 560], n: N("Chaise de bureau", "Office chair"), dom: [], parts: (o) => [C(0, 0, o.w * 0.42, 0, 60, DARK, { n: 5 }), C(0, 0, 35, 60, 420, GREY, { n: 6 }), B(-o.w * 0.42, -o.d * 0.4, o.w * 0.42, o.d * 0.42, 420, 500, o.rgb || DARK), B(-o.w * 0.38, -o.d * 0.48, o.w * 0.38, -o.d * 0.36, 540, 1050, o.rgb || DARK)] },
  desk: { g: "furniture", i: "mdi:desk", s: [1400, 750], styles: { fixed: N("Fixe", "Fixed"), up: N("Assis-debout", "Sit-stand") }, n: N("Bureau", "Desk"), dom: ["number", "cover", "sensor"], parts: (o) => {
    const h = o.level || o.h || 720, w = o.w / 2, d = o.d / 2, top = B(-w, -d, w, d, h - 40, h, o.rgb || WOOD); if (o.style !== "up") return [B(-w + 60, -60, -w + 130, 60, 0, h - 40, DARK), B(w - 130, -60, w - 60, 60, 0, h - 40, DARK), top];
    // Feet, two telescopic columns, and the keypad under the front edge.
    const mid = Math.min(h - 80, 560), light = DARK.map((n) => n * 1.7);
    return [...[-1, 1].flatMap((a) => { const u = a * (w - 190); return [B(u - 40, -d + 60, u + 40, d - 60, 0, 35, DARK), B(u - 45, -45, u + 45, 45, 35, mid, DARK), B(u - 30, -30, u + 30, 30, mid, h - 40, light)]; }), B(w - 330, d - 60, w - 210, d + 12, h - 62, h - 40, DARK), top];
  } },
  cabinet: { g: "furniture", i: "mdi:wardrobe", s: [1800, 600], n: N("Armoire, dressing", "Wardrobe"), dom: [], parts: cabinet(1050), fx: doorLines(1050) },
  dresser: { g: "furniture", i: "mdi:dresser", s: [1200, 480], n: N("Commode", "Dresser"), dom: [], parts: cabinet(800), fx: doorLines(800) },
  sideboard: { g: "furniture", i: "mdi:dresser-outline", s: [1600, 430], n: N("Meuble bas, meuble TV", "Sideboard, TV unit"), dom: [], parts: box(430, WOOD) },
  shelf: { g: "furniture", i: "mdi:bookshelf", s: [900, 320], n: N("Bibliothèque", "Bookcase"), dom: [], parts: (o) => box(1050, WOOD_L)(o), fx: (x, c) => { if (!c.faces([0, 1])) return; const { w, d } = c.item, col = ["#a34a4a", "#4a6fa3", "#d1a33c", "#4f8a5b", "#7a5a94", "#c9c3b6"]; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const u = -w / 2 + 50 + (i * (w - 100)) / 9, z = 70 + r * 330, h = 190 + ((i * 41 + r * 23) % 70); shape(x, [c.pt(u, d / 2 + 2, z), c.pt(u + (w - 100) / 11, d / 2 + 2, z), c.pt(u + (w - 100) / 11, d / 2 + 2, z + h), c.pt(u, d / 2 + 2, z + h)]); x.fillStyle = col[(i * 5 + r) % 6]; x.fill(); } } },
  nightstand: { g: "furniture", i: "mdi:dresser-outline", s: [450, 400], n: N("Table de nuit", "Nightstand"), dom: [], parts: box(500, WOOD) },
  rug: { g: "furniture", i: "mdi:rug", s: [2000, 1400], n: N("Tapis", "Rug"), dom: [], flat: 1, floor: (x, c) => { const { w, d } = c.item, q = c.item.rgb || [222, 212, 196]; x.fillStyle = rgba(q, 0.8); x.fillRect(-w / 2, -d / 2, w, d); x.strokeStyle = "rgba(90,70,50,.25)"; x.lineWidth = 22; x.strokeRect(-w / 2 + 70, -d / 2 + 70, w - 140, d - 140); } },
  mirror: { g: "furniture", i: "mdi:mirror", s: [700, 60], n: N("Miroir", "Mirror"), dom: [], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 60, 1300, [170, 196, 214])] },
  piano: { g: "music", i: "mdi:piano", s: [1450, 600], n: N("Piano droit", "Upright piano"), dom: [], fx: pianoFx, parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, 0, 0, 1050, o.rgb || DARK), B(-o.w / 2, 0, o.w / 2, o.d / 2, 600, 700, WHITE)] },
  stairs: { g: "furniture", i: "mdi:stairs", s: [950, 2800], n: N("Escalier", "Stairs"), dom: [], size: stairSize, parts: stairParts },
  pillar: { g: "furniture", i: "mdi:pillar", s: [300, 300], n: N("Poteau, gaine", "Pillar, shaft"), dom: [], parts: box(1050, [226, 222, 214]) },

  // Bathroom
  toilet: { g: "bath", i: "mdi:toilet", s: [400, 660], n: N("Toilettes", "Toilet"), dom: [], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, -o.d / 2 + 190, 0, 780, WHITE), C(0, 90, o.w * 0.46, 0, 400, WHITE)] },
  shower: { g: "bath", i: "mdi:shower-head", s: [900, 900], n: N("Douche", "Shower"), dom: ["binary_sensor", "switch"], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 60, WHITE), C(0, -o.d / 2 + 60, 18, 60, 1250, METAL, { n: 6 })], fx: (x, c) => { const { w, d } = c.item; if (c.on > 0.02) for (let i = 0; i < 16; i++) { const f = (c.t * 1.6 + i / 16) % 1, a = i * 2.4, r = 40 + f * 170; blob(x, c, Math.cos(a) * r, Math.sin(a) * r * 0.8, 1200 - f * 1130, 36, [150, 210, 255], c.on); } for (const n of [[1, 0], [0, 1]]) { const q = n[0] ? [[w / 2, -d / 2], [w / 2, d / 2]] : [[w / 2, d / 2], [-w / 2, d / 2]]; shape(x, [c.pt(...q[0], 60), c.pt(...q[1], 60), c.pt(...q[1], 1300), c.pt(...q[0], 1300)]); x.fillStyle = "rgba(170,215,240,.2)"; x.fill(); x.strokeStyle = "rgba(225,240,250,.7)"; x.lineWidth = Math.max(1, 14 * c.k); x.stroke(); } } },
  bathtub: { g: "bath", i: "mdi:bathtub", s: [1700, 750], n: N("Baignoire", "Bathtub"), dom: ["binary_sensor", "switch", "sensor"], parts: box(560, WHITE), fx: (x, c) => { const w = c.item.w / 2 - 80, d = c.item.d / 2 - 80; shape(x, [c.pt(-w, -d, 562), c.pt(w, -d, 562), c.pt(w, d, 562), c.pt(-w, d, 562)]); x.fillStyle = c.on > 0.02 ? "rgba(110,185,230,.95)" : "rgba(196,204,212,.95)"; x.fill(); if (c.on > 0.02) steam(x, c, 580, [240, 248, 255], 0, 0, 6, 500); } },
  washbasin: { g: "bath", i: "mdi:faucet", s: [700, 470], n: N("Lavabo", "Washbasin"), dom: [], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 820, o.rgb || WHITE)], fx: (x, c) => { shape(x, Array.from({ length: 20 }, (_, i) => c.pt(Math.cos((i / 20) * TAU) * c.item.w * 0.3, Math.sin((i / 20) * TAU) * c.item.d * 0.32, 823))); x.fillStyle = "rgba(170,182,196,.95)"; x.fill(); faucet(x, c, 820, -c.item.d / 2 + 45, c.item.d * 0.04, 210); } },
};

Object.assign(CATALOG, MORE, MUSIC);
// sup: things can stand on it. put: it climbs by itself on what is under it. alt: its height `h` is where it hangs. fixed: never on top of something.
for (const k of ["table", "table_round", "coffee_table", "desk", "counter", "island", "sideboard", "nightstand", "dresser", "cabinet", "shelf", "piano", "washer", "dryer", "dishwasher", "oven", "fridge", "server", "fireplace", "washbasin", "thing", "battery"]) CATALOG[k].sup = 1;
for (const k of ["server", "speaker", "console", "table_lamp", "candle", "coffee", "printer3d", "dryer", "humidifier", "purifier", "fan", "aquarium", "fountain", "feeder"]) CATALOG[k].put = 1;
for (const k of ["printer3d", "tv", "led_strip"]) CATALOG[k].alt = 1;
for (const k of ["stairs", "pillar", "projector", "camera", "wall_light", "ac", "car", "vacuum", "mower", "plug", "pendant", "chair", "office_chair"]) CATALOG[k].fixed = 1;
/** Other words people type to find an object. */
const WORDS = { sofa: "canape divan", sofa_corner: "canape angle meridienne panoramique divan", monitor: "pc ordinateur moniteur computer screen", pc: "ordinateur tour gamer unite centrale computer tower", server: "nas routeur reseau rack network", soundbar: "enceinte tv son audio", speaker: "son audio musique hifi sonos", tv: "ecran television", rower: "sport cardio aviron ergometre muscu gym", bench: "sport muscu gym developpe couche halteres barre", pull_tower: "sport muscu gym pull up tractions chaise romaine", roman_chair: "sport muscu gym abdos lombaires dips", squat_rack: "sport muscu gym cage barre", dumbbells: "sport muscu gym poids weights", treadmill: "sport cardio course running", bike: "sport cardio velo spinning", punching_bag: "sport boxe boxing", yoga_mat: "sport yoga gym", drums: "instrument musique tambour cymbale", piano: "instrument musique clavier keyboard", grand_piano: "instrument musique clavier concert steinway", guitar: "instrument musique folk classique ukulele rock", synth: "instrument musique clavier keyboard midi electronique orgue", strings: "instrument musique violon alto cordes viola", harp: "instrument musique cordes", wind: "instrument musique vent cuivre saxo sax flute brass", percussion: "instrument musique tambour tamtam bongo drum", amp: "instrument musique amplificateur marshall enceinte", turntable: "musique vinyle disque tourne disque dj mix record", mic: "musique microphone chant karaoke voix", music_stand: "musique partition", battery: "batterie solaire powerwall", rack: "etagere bibliotheque metal bois industriel shelf", shelf: "etagere livres", wine: "vin cave bouteille frigo casier wine fridge cooler", coat_rack: "porte manteau manteaux penderie entree patere vestiaire", shoe_cabinet: "chaussure chaussures baskets entree meuble shoes", plant: "palmier cactus fleur monstera olivier arbre succulente verdure", scale: "balance poids withings pese personne weight", ev_charger: "ve voiture electrique wallbox charge recharge borne", car: "ve electrique tesla", railing: "rambarde garde corps balustrade muret barriere mezzanine balcon tremie", stairs: "marches", dryer: "seche linge laverie", washer: "lave linge machine a laver laverie", fridge: "frigo refrigerateur congelateur", cabinet: "placard penderie", sideboard: "meuble tele buffet", vacuum: "aspirateur roomba roborock", oven: "cuisiniere plaque induction", rug: "moquette" };
for (const k in WORDS) CATALOG[k].k = WORDS[k];

export const GROUPS = {
  light: N("Lumières", "Lights"), media: N("Écrans et son", "Screens and sound"), home: N("Électroménager", "Appliances"),
  climate: N("Air et chauffage", "Air and heating"), machine: N("Robots et machines", "Robots and machines"), pet: N("Animaux", "Pets"), sport: N("Sport et loisirs", "Sport and leisure"), music: N("Musique", "Music"),
  sensor: N("Capteurs", "Sensors"), kitchen: N("Cuisine", "Kitchen"), furniture: N("Meubles", "Furniture"), bath: N("Salle de bain", "Bathroom"),
};

const RUNNING = /^(on|in_use|running|run|washing|rinsing|rinse|spinning|spin|drying|cleaning|printing|prepare|active|playing|paused|buffering|heating|cooking|mowing|open|charging|feeding|dispensing|occupied|home|heat|cool|auto|dry|fan_only|heat_cool|returning|segment_cleaning|recording|streaming)$/;
const NOT_RUNNING = /^(off|idle|standby|docked|unavailable|unknown|not_home|none|finished|finish|program_ended|complete|completed|end|ready|)$/;

/** Is this object active right now? undefined entity: decoration. */
export function isActive(item, S) {
  const def = CATALOG[item.type];
  if (!def) return false;
  if (item.power) {
    const w = parseFloat(S(item.power)?.state);
    if (!isNaN(w)) return w > (item.threshold ?? 8);
  }
  if (item.type === "camera" && item.asleep) { const s = S(item.asleep); if (s && s.state !== "unavailable") return s.state === "off"; }
  if (!item.entity) return !!def.onDefault && !!def.always;
  const st = S(item.entity);
  if (!st) return false;
  const v = String(st.state).toLowerCase(), d = item.entity.split(".")[0];
  if (v === "unavailable" || v === "unknown") return false;
  if (item.on_states) return item.on_states.split(",").map((s) => s.trim().toLowerCase()).includes(v);
  // Printers report dozens of steps: anything that is not a rest state is printing.
  if (item.type === "printer3d" && d === "sensor") return !/^(offline|idle|off|finish|finished|failed|cancelled|standby|ready|operational|complete|completed|none|init)$/.test(v);
  // A scale only sends a number: it lights up for two minutes after someone steps on it.
  if (def.fresh) return !isNaN(parseFloat(v)) && Date.now() - new Date(st.last_changed) < 120000;
  // Feeders only count meals: play the animation for a minute after a change.
  if (item.type === "feeder" && (d === "event" || /^\d+(\.\d+)?$/.test(v))) return v !== "0" && Date.now() - new Date(st.last_changed) < 60000;
  if (d === "climate") { const a = st.attributes.hvac_action; return a ? !["off", "idle"].includes(a) : v !== "off"; }
  if (d === "media_player") return ["speaker", "soundbar"].includes(item.type) ? v === "playing" : !["off", "standby"].includes(v);
  if (d === "vacuum") return ["cleaning", "returning"].includes(v);
  if (d === "camera") return ["recording", "streaming"].includes(v);
  if (["scene", "script", "button", "event"].includes(d)) return v === "on";
  if (d === "device_tracker") return v === "home";
  if (def.onDefault && d === "sensor") return true;
  if (NOT_RUNNING.test(v)) return false;
  return RUNNING.test(v);
}

/** Washing machine programme phase, whatever the brand calls it. */
export function phaseOf(item, S) {
  const p = String(S(item.phase || item.entity)?.state || "").toLowerCase();
  return /spin|essor/.test(p) ? "spin" : /dry|sech|iron|cool_?down/.test(p) ? "dry" : /rins/.test(p) ? "rinse" : "wash";
}

export function minutesOf(id, S) {
  const st = id && S(id);
  if (!st) return null;
  if (st.attributes.device_class === "timestamp") { const m = Math.round((new Date(st.state) - Date.now()) / 60000); return m > 0 ? m : null; }
  const hms = /^(\d+):(\d\d)(?::\d\d)?$/.exec(st.state);
  if (hms) return +hms[1] * 60 + +hms[2];
  const v = parseFloat(st.state);
  if (isNaN(v) || v <= 0) return null;
  const u = String(st.attributes.unit_of_measurement || "min").toLowerCase();
  return Math.round(u.startsWith("h") ? v * 60 : u.startsWith("s") ? v / 60 : u.startsWith("d") ? v * 1440 : v);
}

/** Guess the object that suits a Home Assistant entity. */
export function guessType(id, st) {
  const d = id.split(".")[0], dc = st?.attributes?.device_class, s = `${id} ${st?.attributes?.friendly_name || ""}`.toLowerCase();
  const has = (r) => r.test(s);
  if (d === "light") return has(/aquarium|fish/) ? "aquarium" : has(/led|strip|ruban|bandeau/) ? "led_strip" : has(/sapin|christmas|noel|noël/) ? "tree" : has(/spot/) ? "spots" : has(/suspension|pendant|[iî]lot|island/) ? "pendant" : has(/lampadaire|floor lamp|floor_lamp/) ? "floor_lamp" : has(/chevet|table|bedside|bureau_lampe/) ? "table_lamp" : has(/applique|wall/) ? "wall_light" : "ceiling";
  if (d === "media_player" && (dc === "projector" || has(/projecteur|projector|beamer/))) return "projector";
  if (d === "media_player") return dc === "tv" || has(/\btv\b|télé|tele|oled|qled|bravia|shield|chromecast/) ? "tv" : "speaker";
  if (d === "vacuum") return "vacuum";
  if (d === "lawn_mower") return "mower";
  if (d === "camera") return has(/map|carte|cover|thumbnail/) ? null : "camera";
  if (d === "humidifier") return "humidifier";
  if (d === "climate") return has(/cave.{0,3}vin|wine/) ? "wine" : has(/clim|air.?con|\bac\b|split/) ? "ac" : "radiator";
  if (d === "water_heater") return "water_heater";
  if (d === "fan") return has(/purif/) ? "purifier" : has(/plafond|ceiling/) ? "ceiling_fan" : "fan";
  if (d === "switch") return has(/sapin|christmas|noel|noël/) ? "tree" : has(/caf[eé]|coffee/) ? "coffee" : dc === "outlet" ? "plug" : null;
  if (d === "binary_sensor") return dc === "motion" || dc === "occupancy" || dc === "presence" ? "motion" : dc === "smoke" ? "smoke" : dc === "moisture" ? "leak" : null;
  if (d === "sensor") {
    if (dc === "weight" && has(/scale|balance|p[eè]se|withings|body|poids|weight/)) return "scale";
    if (has(/wallbox|\bevse|ev.?charger|borne/) && (st?.attributes?.options || []).length) return "ev_charger";
    if (has(/(washer|lave.?linge|washing|laundry)/) && (st?.attributes?.options || []).some((o) => /in_use|run|wash/.test(o))) return "washer";
    if (has(/(dishwasher|lave.?vaisselle)/) && (st?.attributes?.options || []).length) return "dishwasher";
    if (has(/print_status|print_state|gcode_state|current_stage|etape_actuelle/)) return "printer3d";
  }
  return null;
}
export { WOOD, WHITE };
