// The roof of a house, with its solar panels.
// Local axes: `a` along the ridge, `c` across it, z up from the top of the walls.
import { bounds, clamp } from "./geometry.js";

const TILE = [168, 96, 72], FASCIA = [236, 232, 224], WALL = [226, 222, 214], BRICK = [158, 104, 84];
const PANEL = { w: 1050, h: 1720, gap: 45, peak: 425 };
const col = (c, m) => `rgb(${c.map((n) => Math.round(clamp(n * m, 0, 255))).join()})`;

export const TILES = "#a86048";

/** Shape of the roof over the rooms of the highest floor; null when there is nothing to cover. */
export function roofOf(def, rooms) {
  const b = bounds(rooms.filter((r) => !r.outdoor).flatMap((r) => r.poly));
  if (!def || !rooms.some((r) => !r.outdoor)) return null;
  const alongX = def.ridge ? def.ridge === "x" : b.x1 - b.x0 >= b.y1 - b.y0, tilt = (clamp(def.tilt || 33, 5, 60) * Math.PI) / 180, over = def.over ?? 450;
  const mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], L = (alongX ? b.x1 - b.x0 : b.y1 - b.y0) / 2, W = (alongX ? b.y1 - b.y0 : b.x1 - b.x0) / 2;
  const u = alongX ? [1, 0] : [0, 1], v = alongX ? [0, 1] : [1, 0], top = W * Math.tan(tilt) + 60;
  const at = (a, c) => [mid[0] + u[0] * a + v[0] * c, mid[1] + u[1] * a + v[1] * c], sn = Math.sin(tilt), cs = Math.cos(tilt);
  // Panels never stick out: their number and their place are held within the slope.
  const len = (W + over) / cs, PW = PANEL.w + PANEL.gap, PH = PANEL.h + PANEL.gap, maxC = Math.max(1, Math.floor((2 * (L + over) - 200) / PW)), maxR = Math.max(1, Math.floor((len - 250) / PH));
  const arrays = (def.solar || []).map((s) => {
    const cols = clamp(Math.round(s.cols || 6), 1, maxC), rows = clamp(Math.round(s.rows || 2), 1, maxR), w = cols * PW - PANEL.gap, h = rows * PH - PANEL.gap, room = Math.max(0, L + over - 100 - w / 2);
    return { ...s, side: s.side === -1 ? -1 : 1, cols, rows, a0: clamp(s.at || 0, -room, room) - w / 2, d0: clamp(s.from ?? (len - h) / 2, 120, Math.max(120, len - h - 120)), peak: s.peak || cols * rows * PANEL.peak };
  });
  return { def, L, W, u, v, alongX, top, over, sn, cs, tilt, at, arrays, maxC, maxR, len, rgb: def.rgb || TILE };
}

/** ctx: g, P(x, y, z), view, sp, cp, sun [x, y, z] towards the sun, bright, amb, T, k, snow, power(array) 0..1 */
export function drawRoof(R, X) {
  const { g, P, view, sp, cp, sun, bright, amb, T, k } = X, { L, W, u, v, top, over, sn, cs, at, len } = R;
  const pt = (a, c, z) => { const q = at(a, c); return P(q[0], q[1], z); }, on = (s, a, d, up = 0) => pt(a, s * (d * cs + up * sn), top - d * sn + up * cs);
  const path = (q) => { g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  const face = (q, c) => { path(q); g.fillStyle = g.strokeStyle = c; g.lineWidth = 0.7; g.fill(); g.stroke(); };
  const lit = (n) => amb * 0.8 + 0.08 + bright * 0.42 * Math.max(0, n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]);
  const vu = view[0] * u[0] + view[1] * u[1], vv = view[0] * v[0] + view[1] * v[1], A = L + over, near = vv >= 0 ? 1 : -1, end = vu >= 0 ? 1 : -1, H = 190;
  const seen = (s) => s * vv * sn * cp + cs * sp > 0.01;

  const slope = (s) => {
    const m = lit([v[0] * s * sn, v[1] * s * sn, cs]) + (X.snow ? 0.2 * amb : 0), base = X.snow ? [238, 242, 248] : R.rgb;
    face([on(s, -A, 0), on(s, A, 0), on(s, A, len), on(s, -A, len)], col(base, m));
    // Rows of tiles, laid like bricks.
    g.beginPath(); let n = 0;
    for (let d = 330; d < len; d += 330) { const p = on(s, -A, d), q = on(s, A, d); g.moveTo(...p); g.lineTo(...q); }
    g.strokeStyle = `rgba(40,14,6,${X.snow ? 0.06 : 0.3})`; g.lineWidth = Math.max(0.6, 26 * k); g.stroke(); g.beginPath();
    for (let d = 0; d < len; d += 330, n++) for (let a = -A + (n % 2 ? 150 : 300); a < A; a += 300) { const p = on(s, a, d), q = on(s, a, Math.min(len, d + 330)); g.moveTo(...p); g.lineTo(...q); }
    g.strokeStyle = `rgba(40,14,6,${X.snow ? 0.03 : 0.13})`; g.lineWidth = Math.max(0.4, 16 * k); g.stroke();
    for (const r of R.arrays) if (r.side === s) panels(r, m);
  };

  const panels = (r, m) => {
    const s = r.side, pw = PANEL.w, ph = PANEL.h, st = PANEL.gap, a1 = r.a0 + r.cols * (pw + st) - st, d1 = r.d0 + r.rows * (ph + st) - st, power = X.power(r), up = 110;
    // Shadow on the tiles, then the thin edge of the array.
    path([on(s, r.a0 + 40, r.d0 + 90), on(s, a1 + 90, r.d0 + 90), on(s, a1 + 90, d1 + 130), on(s, r.a0 + 40, d1 + 130)]); g.fillStyle = "rgba(20,8,4,.35)"; g.fill();
    face([on(s, r.a0, d1, 0), on(s, a1, d1, 0), on(s, a1, d1, up), on(s, r.a0, d1, up)], col([70, 76, 88], m));
    const e = end > 0 ? a1 : r.a0; face([on(s, e, r.d0, 0), on(s, e, d1, 0), on(s, e, d1, up), on(s, e, r.d0, up)], col([90, 96, 108], m));
    // Glass: the reflection slides with the sun.
    const p0 = on(s, r.a0, r.d0, up), p1 = on(s, a1, d1, up), f = clamp(0.5 + 0.45 * (sun[0] * u[0] + sun[1] * u[1]), 0.12, 0.88), gl = g.createLinearGradient(...p0, ...p1);
    const deep = [18, 34, 74], sky = [66, 112, 176], w = 0.25 + 0.75 * bright, mix = (q) => col(deep.map((n, i) => n + (sky[i] - n) * q), 0.45 + 0.62 * m);
    gl.addColorStop(0, mix(0.12)); gl.addColorStop(Math.max(0.01, f - 0.2), mix(0.2)); gl.addColorStop(f, mix(0.2 + 0.75 * w)); gl.addColorStop(Math.min(0.99, f + 0.12), mix(0.22)); gl.addColorStop(1, mix(0.05));
    for (let i = 0; i < r.cols; i++) for (let j = 0; j < r.rows; j++) {
      const a = r.a0 + i * (pw + st), d = r.d0 + j * (ph + st), q = [on(s, a, d, up), on(s, a + pw, d, up), on(s, a + pw, d + ph, up), on(s, a, d + ph, up)];
      path(q); g.fillStyle = gl; g.fill(); g.beginPath();
      for (let x = 1; x < 6; x++) { g.moveTo(...on(s, a + (pw * x) / 6, d + 30, up)); g.lineTo(...on(s, a + (pw * x) / 6, d + ph - 30, up)); }
      for (let y = 1; y < 10; y++) { g.moveTo(...on(s, a + 30, d + (ph * y) / 10, up)); g.lineTo(...on(s, a + pw - 30, d + (ph * y) / 10, up)); }
      g.strokeStyle = "rgba(170,200,240,.2)"; g.lineWidth = Math.max(0.35, 8 * k); g.stroke();
      path(q); g.strokeStyle = col([196, 204, 216], m); g.lineWidth = Math.max(0.8, 26 * k); g.stroke();
    }
    if (X.snow) { path([on(s, r.a0, r.d0, up), on(s, a1, r.d0, up), on(s, a1, d1, up), on(s, r.a0, d1, up)]); g.fillStyle = "rgba(240,245,252,.75)"; g.fill(); }
    if (power < 0.01) return;
    // Producing: light runs down the panels, faster and brighter with the power.
    X.busy(); g.save(); path([on(s, r.a0, r.d0, up), on(s, a1, r.d0, up), on(s, a1, d1, up), on(s, r.a0, d1, up)]); g.clip(); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 2; i++) {
      const c = ((T * (0.1 + 0.16 * power) + i / 2) % 1) * (d1 - r.d0 + 1600) + r.d0 - 800, a = on(s, 0, c - 650, up), b = on(s, 0, c + 150, up), e = on(s, 1000, c - 650, up), ex = e[0] - a[0], ey = e[1] - a[1], q = ((b[1] - a[1]) * ex - (b[0] - a[0]) * ey) / (ex * ex + ey * ey || 1);
      // The gradient runs square to the ridge as it appears on the screen.
      const n = g.createLinearGradient(a[0], a[1], a[0] - ey * q, a[1] + ex * q);
      n.addColorStop(0, "rgba(255,206,96,0)"); n.addColorStop(0.85, `rgba(255,206,96,${0.12 + 0.34 * power})`); n.addColorStop(1, "rgba(255,206,96,0)");
      path([on(s, r.a0, c - 650, up), on(s, a1, c - 650, up), on(s, a1, c + 150, up), on(s, r.a0, c + 150, up)]); g.fillStyle = n; g.fill();
    }
    g.restore();
  };

  const chimney = () => {
    const q = R.def.chimney; if (!q) return;
    const s = q.side === 1 ? 1 : -1, x0 = clamp(q.at, -L + 450, L - 450), h = top + 650, z = (c) => top - (Math.abs(c) / cs) * sn, r = 330, c0 = s * 800;
    const block = (e, zb, zt, c) => {
      const Q = [[x0 - r * 1.2 - e, c0 - r - e], [x0 + r * 1.2 + e, c0 - r - e], [x0 + r * 1.2 + e, c0 + r + e], [x0 - r * 1.2 - e, c0 + r + e]];
      const side = (i, j, f) => { const l = zb ?? 0; face([pt(...Q[i], zb == null ? z(Q[i][1]) - 20 : l), pt(...Q[j], zb == null ? z(Q[j][1]) - 20 : l), pt(...Q[j], zt), pt(...Q[i], zt)], col(c, f)); };
      if (vv > 0) side(2, 3, amb * 0.95); else side(0, 1, amb * 0.95);
      if (vu > 0) side(1, 2, amb * 0.78); else side(3, 0, amb * 0.78);
      face(Q.map((p) => pt(...p, zt)), col(c, amb * 1.1));
    };
    block(0, null, h, BRICK); block(70, h, h + 90, FASCIA);
  };
  const chimneyAt = R.def.chimney?.side === 1 ? 1 : -1;

  if (seen(-near)) slope(-near);
  if (chimneyAt === -near) chimney();
  // Gable: the triangle of wall under the ridge.
  const ge = end * L; if (Math.abs(vu) > 0.001) {
    const sun1 = Math.max(0, end * (u[0] * sun[0] + u[1] * sun[1])) * bright;
    face([pt(ge, -W, -4), pt(ge, W, -4), pt(ge, 0, top - 60)], col(WALL, amb * 0.86 + 0.1 * sun1));
    // A cathedral room can have its gable glazed up to the ridge.
    if (R.def.glazed === end) {
      const b = 110, h = top - 60, z = (c) => (h - 230) * (1 - Math.abs(c) / (W - 480)) + b, tri = [pt(ge, -W + 480, b), pt(ge, W - 480, b), pt(ge, 0, h - 230 + b)];
      path(tri); g.fillStyle = X.night > 0.4 ? "#ffd68a" : col([140, 186, 214], amb + 0.1 * sun1); g.fill(); g.strokeStyle = col([246, 249, 255], amb + 0.1); g.lineJoin = "round"; g.lineWidth = Math.max(1.2, 70 * k); g.stroke();
      g.beginPath(); for (let c = -2; c <= 2; c++) { const q = c * 950; if (Math.abs(q) < W - 700) { g.moveTo(...pt(ge, q, b)); g.lineTo(...pt(ge, q, z(q))); } } g.lineWidth = Math.max(0.9, 50 * k); g.stroke();
    } else {
    const o = Array.from({ length: 24 }, (_, i) => pt(ge, Math.cos((i / 24) * 6.2832) * 300, top * 0.42 + Math.sin((i / 24) * 6.2832) * 300));
    path(o); g.fillStyle = X.night > 0.4 ? "#ffd68a" : col([120, 160, 190], amb); g.fill(); g.strokeStyle = col([246, 249, 255], amb + 0.1); g.lineWidth = Math.max(1, 60 * k); g.stroke();
    }
    // Under the overhang of the far slope.
    if (!seen(-near)) face([on(-near, ge, 0, -H), on(-near, end * A, 0, -H), on(-near, end * A, len, -H), on(-near, ge, len, -H)], col(FASCIA, amb * 0.6));
    for (const s of [-near, near]) face([on(s, end * A, 0), on(s, end * A, len), pt(end * A, s * (W + over), top - len * sn - H), pt(end * A, 0, top - H)], col(FASCIA, amb * 0.92 + 0.08 * sun1));
  }
  slope(near);
  face([on(near, -A, len), on(near, A, len), pt(A, near * (W + over), top - len * sn - H), pt(-A, near * (W + over), top - len * sn - H)], col(FASCIA, amb * 0.98));
  g.beginPath(); g.moveTo(...pt(-A, 0, top + 20)); g.lineTo(...pt(A, 0, top + 20)); g.lineCap = "round"; g.strokeStyle = col(X.snow ? [244, 247, 252] : R.rgb.map((n) => n * 0.86), lit([0, 0, 1])); g.lineWidth = Math.max(2, 150 * k); g.stroke();
  if (chimneyAt === near) chimney();
}

/** Golden current from the panels down to the home battery. */
export function drawFlow(g, from, to, power, T, k) {
  if (power < 0.01) return;
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.max(2, Math.round(l / 26)); if (l < 4) return;
  g.save(); g.lineCap = "round"; g.beginPath(); g.moveTo(...from); g.lineTo(...to); g.strokeStyle = "rgba(255,206,96,.4)"; g.lineWidth = Math.max(2, 70 * k); g.stroke();
  g.fillStyle = "#fff1c4"; g.shadowColor = "#ffb938"; g.shadowBlur = 10;
  for (let i = 0; i < n; i++) { const f = (i / n + (T * (22 + 50 * power)) / l) % 1; g.beginPath(); g.arc(from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, Math.max(1.8, 48 * k), 0, 6.3); g.fill(); }
  g.restore();
}
