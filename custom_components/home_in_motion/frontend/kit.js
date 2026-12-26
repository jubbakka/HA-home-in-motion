// Colours, solids and effects shared by the catalogue files.
// Shapes use a local frame: u across the width, v towards the front, z up.

const WOOD = [150, 108, 70], WOOD_L = [205, 190, 168], CLOTH = [196, 186, 170], WHITE = [232, 232, 230];
const DARK = [52, 56, 66], METAL = [176, 182, 190], GREEN = [44, 112, 66], GREY = [140, 144, 152], POT = [168, 104, 76];

const B = (u0, v0, u1, v1, z0, z1, c) => ({ q: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], z0, z1, c });
const C = (u, v, r, z0, z1, c, o = {}) => {
  const n = o.n || 14, ring = (R) => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * 6.2832) * R, v + Math.sin((i / n) * 6.2832) * R]);
  return { q: ring(r), top: o.r2 == null ? null : ring(Math.max(1, o.r2)), z0, z1, c, round: 1 };
};
const legs = (w, d, z, c, t = 45) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => B(a * (w / 2 - t) - (a > 0 ? 0 : t), b * (d / 2 - t) - (b > 0 ? 0 : t), a * (w / 2 - t) + (a > 0 ? t : 0), b * (d / 2 - t) + (b > 0 ? t : 0), 0, z, c));

const clampU = (v) => Math.max(0, Math.min(1, v)), TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------------------------------------------------------------- effects
function blob(x, ctx, u, v, z, r, color, a) {
  const p = ctx.pt(u, v, z), R = Math.max(1, r * ctx.k), q = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
  q.addColorStop(0, rgba(color, a)); q.addColorStop(1, rgba(color, 0));
  x.fillStyle = q; x.beginPath(); x.arc(p[0], p[1], R, 0, TAU); x.fill();
}
function steam(x, ctx, z, color = [235, 244, 255], u = 0, v = 0, n = 7, up = 900) {
  for (let i = 0; i < n; i++) {
    const f = (ctx.t * 0.28 + i / n) % 1;
    blob(x, ctx, u + Math.sin(f * 5 + i * 2) * 110 * f, v, z + f * up, 90 + f * 230, color, 0.5 * ctx.on * Math.sin(f * Math.PI));
  }
}
function ring(x, ctx, r, z, color, a, w = 40) {
  x.beginPath();
  for (let i = 0; i <= 36; i++) { const p = ctx.pt(Math.cos((i / 36) * TAU) * r, Math.sin((i / 36) * TAU) * r, z); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }
  x.strokeStyle = rgba(color, a); x.lineWidth = Math.max(1.2, w * ctx.k); x.stroke();
}
function waves(x, ctx, z, color, max = 900, n = 3, speed = 0.45) {
  for (let i = 0; i < n; i++) { const f = (ctx.t * speed + i / n) % 1; ring(x, ctx, 90 + f * max, z, color, 0.75 * (1 - f) * ctx.on, 34); }
}
function shape(x, pts) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
function screen(x, ctx, u0, u1, v, z0, z1, hue = 222) {
  if (!ctx.faces([0, 1])) return;
  const t = ctx.t, q = [ctx.pt(u0, v, z0), ctx.pt(u1, v, z0), ctx.pt(u1, v, z1), ctx.pt(u0, v, z1)];
  const h = (p) => `hsla(${hue + 20 * Math.sin(t * 0.43 + p) + 14 * Math.sin(t * 1.07 + p)},85%,${64 + 7 * Math.sin(t * 1.9 + p)}%,${ctx.on})`;
  const gr = x.createLinearGradient(...q[0], ...q[2]);
  gr.addColorStop(0, h(0)); gr.addColorStop(0.5, h(2.2)); gr.addColorStop(1, h(4.1));
  shape(x, q); x.fillStyle = gr; x.shadowColor = h(0); x.shadowBlur = 22 * ctx.on; x.fill(); x.shadowBlur = 0;
}
/** A tap at the back of a basin: `v0` its foot, `v1` where the water falls, `h` its height above `z`. */
function faucet(x, c, z, v0, v1, h) {
  const at = [[v0, 0], [v0, h * 0.72], [v0 + (v1 - v0) * 0.12, h * 0.93], [v0 + (v1 - v0) * 0.45, h], [v0 + (v1 - v0) * 0.85, h * 0.93], [v1, h * 0.7]].map(([v, q]) => c.pt(0, v, z + q)), l = METAL.map((n) => n * c.v);
  x.lineCap = x.lineJoin = "round";
  for (const [w, m] of [[44, 0.5], [26, 1.15]]) { x.strokeStyle = rgba(l.map((n) => Math.min(255, Math.round(n * m))), 1); x.lineWidth = Math.max(m < 1 ? 2 : 1.2, w * c.k); x.beginPath(); at.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); x.beginPath(); x.moveTo(...c.pt(105, v0, z)); x.lineTo(...c.pt(105, v0, z + 55)); x.stroke(); }
}
/** Musical notes that rise from a speaker. */
function notes(x, c, z) {
  for (let i = 0; i < 3; i++) { const f = (c.t * 0.35 + i / 3) % 1, p = c.pt(Math.sin(f * 6 + i * 2) * 160, 0, z + 60 + f * 700); x.globalAlpha = c.on * Math.sin(f * Math.PI); x.fillStyle = "#dfe8ff"; x.font = `${Math.max(9, 190 * c.k)}px sans-serif`; x.fillText(i % 2 ? "♪" : "♫", p[0], p[1]); }
  x.globalAlpha = 1;
}
const N = (fr, en) => ({ fr, en });
const E = (k, dom, dc) => ({ k, dom, dc });

export { WOOD, WOOD_L, CLOTH, WHITE, DARK, METAL, GREEN, GREY, POT, B, C, legs, clampU, TAU, lerp, rgba, blob, steam, ring, waves, shape, screen, notes, faucet, N, E };
