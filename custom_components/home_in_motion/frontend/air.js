// Air crossing the home, estimated from the wind and from what is open. Nothing here is measured.
import { bounds, clamp, dist, lerp } from "./geometry.js";

const ROSE = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW".split(" ");
// Pressure on a wall, by angle between its outside and where the wind comes from: pushed in front, sucked on the sides and behind.
const PUSH = [[0, 0.6], [45, 0.25], [90, -0.6], [135, -0.45], [180, -0.3]];
const LINES = 16;

/** Wind of a weather entity: `from` in degrees (null when unknown) and `kmh`. */
export function windOf(st) {
  const a = st?.attributes || {}, b = a.wind_bearing, i = ROSE.indexOf(String(b).trim().toUpperCase()), n = i >= 0 ? i * 22.5 : parseFloat(b), v = parseFloat(a.wind_speed), u = a.wind_speed_unit || "km/h";
  return { from: isNaN(n) ? null : ((n % 360) + 360) % 360, kmh: isNaN(v) ? null : v * ({ "m/s": 3.6, mph: 1.609, kn: 1.852, "ft/s": 1.097 }[u] || 1) };
}

/** Pressure of the wind on an opening; `dir` is where the wind goes, on the plan. */
export function pushOn(o, dir) {
  const c = o.sun[0] * dir[0] + o.sun[1] * dir[1], a = (Math.acos(clamp(c, -1, 1)) * 180) / Math.PI;
  const i = Math.max(1, PUSH.findIndex((p) => a <= p[0])), [p, q] = [PUSH[i - 1], PUSH[i]];
  return lerp(p[1], q[1], (a - p[0]) / (q[0] - p[0]));
}

/** The part of an opening that lets air through: { a, b, k }, or null. `cover` is how far its shutter is open. */
export function gapOf(o, cover = 1) {
  if (o.type === "passage") return { a: o.a, b: o.b, k: 1 };
  // Without a sensor, an inside door is as drawn; one that leads outside is taken as closed.
  if (o.st !== "o" && o.st !== "t" && !(o.st === "n" && o.type === "door" && o.rest !== false && !o.exterior)) return null;
  const glass = o.type === "window" || o.type === "french", n = glass ? o.leaves || (o.l > 1500 ? 2 : 1) : 1, i = clamp((o.opens || 1) - 1, 0, n - 1), at = (f) => [lerp(o.a[0], o.b[0], f), lerp(o.a[1], o.b[1], f)];
  return { a: at(i / n), b: at((i + 1) / n), k: (o.st === "t" ? 0.15 : 1) * (o.cover ? Math.max(0.06, cover) : 1) };
}

/**
 * Paths of the air through one floor. The inside is a grid where air flows from high to low pressure;
 * walls stop it, openings join rooms, and the wind sets the pressure outside.
 * Gives { lines: [{ pts, time, a, b }], ways, still: openings where air only turns round, push }.
 */
export function airPaths(m, dir, cover = () => 1) {
  const gaps = m.openings.map((o) => ({ o, g: gapOf(o, cover(o)) })).filter((q) => q.g), out = gaps.filter((q) => q.o.exterior && q.o.inRoom && !q.o.inRoom.void && !q.o.inRoom.outdoor);
  const none = { lines: [], ways: [], still: out, push: 0 };
  if (!dir || out.length < 2) return none;
  out.forEach((q) => (q.p = pushOn(q.o, dir)));
  const rooms = m.rooms.filter((r) => !r.outdoor && !r.void), b = bounds(rooms.flatMap((r) => r.poly)), S = Math.max(110, Math.sqrt(((b.x1 - b.x0) * (b.y1 - b.y0)) / 4000));
  const x0 = b.x0 - S * 1.5, y0 = b.y0 - S * 1.5, W = Math.ceil((b.x1 - x0) / S) + 2, H = Math.ceil((b.y1 - y0) / S) + 2, N = W * H;
  const mid = (i) => [x0 + ((i % W) + 0.5) * S, y0 + (Math.floor(i / W) + 0.5) * S], room = Array.from({ length: N }, (_, i) => { const r = m.roomAt(mid(i)); return r && !r.outdoor && !r.void ? r : null; });
  // Links to the right (0) and downwards (1): how easily air passes, and the opening it goes through.
  const K = [new Float64Array(N), new Float64Array(N)], via = [new Array(N), new Array(N)], step = [1, W];
  const hit = (p, q, { g }) => {
    const v = [q[0] - p[0], q[1] - p[1]], w = [g.b[0] - g.a[0], g.b[1] - g.a[1]], d = v[0] * w[1] - v[1] * w[0], r = [g.a[0] - p[0], g.a[1] - p[1]]; if (Math.abs(d) < 1e-6) return false;
    const t = (r[0] * w[1] - r[1] * w[0]) / d, k = (r[0] * v[1] - r[1] * v[0]) / d; return t > -0.6 && t < 1.6 && k >= 0 && k <= 1;
  };
  for (let i = 0; i < N; i++) for (const d of [0, 1]) {
    const j = i + step[d]; if (j >= N || (!room[i] && !room[j])) continue;
    if (room[i] === room[j]) { K[d][i] = 1; continue; }
    const p = mid(i), q = mid(j), e = !room[i] || !room[j], g = gaps.find((x) => (e ? out.includes(x) : !x.o.exterior) && hit(p, q, x));
    if (g) { K[d][i] = g.g.k; via[d][i] = g; }
  }
  // Pressure inside, until it settles.
  const P = new Float64Array(N), at = (i, g) => (room[i] ? P[i] : g?.p ?? 0), inner = [];
  for (let i = 0; i < N; i++) if (room[i]) inner.push(i);
  const mean = out.reduce((a, q) => a + q.p, 0) / out.length; inner.forEach((i) => (P[i] = mean));
  for (let n = 0; n < 4000; n++) {
    let most = 0;
    for (const i of inner) {
      const l = i - 1, u = i - W, a = K[0][i], c = K[1][i], e = K[0][l], f = K[1][u], k = a + c + e + f; if (!k) continue;
      const v = (a * at(i + 1, via[0][i]) + c * at(i + W, via[1][i]) + e * at(l, via[0][l]) + f * at(u, via[1][u])) / k - P[i];
      P[i] += 1.96 * v; most = Math.max(most, Math.abs(v));
    }
    if (most < 1e-5) break;
  }
  const Q = [0, 1].map((d) => K[d].map((k, i) => (k ? k * (at(i, via[d][i]) - at(i + step[d], via[d][i])) : 0)));
  // Where it comes in, from one end of each opening to the other.
  const doors = []; out.forEach((q) => (q.in = q.off = 0));
  for (const d of [0, 1]) for (let i = 0; i < N; i++) {
    const g = via[d][i]; if (!g || g.p === undefined) continue;
    const q = room[i] ? -Q[d][i] : Q[d][i]; if (q > 0) { g.in += q; doors.push({ q, d, i, to: room[i] ? i : i + step[d], g }); } else g.off -= q;
  }
  const total = doors.reduce((a, e) => a + e.q, 0); if (total < 1e-3) return none;
  const along = (e) => { const p = mid(e.i); return (p[0] - e.g.o.a[0]) * e.g.o.u[0] + (p[1] - e.g.o.a[1]) * e.g.o.u[1]; };
  doors.sort((a, c) => out.indexOf(a.g) - out.indexOf(c.g) || along(a) - along(c));
  const lines = [], ways = new Map(); let sum = 0, n = 0;
  for (const e of doors) {
    for (; n < LINES && (n + 0.5) * (total / LINES) < sum + e.q; n++) {
      const f = ((n + 0.5) * (total / LINES) - sum) / e.q, c = mid(e.to), side = e.to === e.i ? 0.5 : -0.5, p = e.d ? [c[0] + (f - 0.5) * S, c[1] + side * S] : [c[0] + side * S, c[1] + (f - 0.5) * S], w = follow(p, e.to);
      if (!w) continue; const { pts, time, g } = w; if (g === e.g) continue;
      lines.push(ends(pts, time, e.g, g, dir)); const id = `${e.g.o.id}|${g.o.id}`, y = ways.get(id) || { from: e.g.o, to: g.o, n: 0, dp: e.g.p - g.p, k: Math.min(e.g.g.k, g.g.k) }; y.n++; ways.set(id, y);
    }
    sum += e.q;
  }
  const all = [...ways.values()].sort((a, c) => c.n - a.n);
  return { lines, ways: all, still: out.filter((q) => q.in + q.off < total * 0.02), push: all.reduce((a, y) => Math.max(a, Math.sqrt(Math.max(0, y.dp)) * (y.k < 0.5 ? 0.4 : 1)), 0) };

  /** From cell to cell: the speed goes evenly from one side of a cell to the other, so a path never crosses a wall. */
  function follow(p, i) {
    const pts = [p], time = [0]; let [x, y] = p;
    for (let n = 0; n < 6000; n++) {
      const c = mid(i), l = Q[0][i - 1], r = Q[0][i], u = Q[1][i - W], d = Q[1][i], fx = clamp((x - c[0]) / S + 0.5, 0, 1), fy = clamp((y - c[1]) / S + 0.5, 0, 1), vx = lerp(l, r, fx), vy = lerp(u, d, fy), v = Math.hypot(vx, vy); if (v < 1e-9) return null;
      // One step, or up to the side of the cell if that comes first.
      const sx = vx > 0 ? c[0] + S / 2 - x : c[0] - S / 2 - x, sy = vy > 0 ? c[1] + S / 2 - y : c[1] - S / 2 - y, tx = vx ? sx / vx : Infinity, ty = vy ? sy / vy : Infinity, t = Math.min((0.34 * S) / v, tx, ty);
      x += vx * t; y += vy * t; pts.push([x, y]); time.push(time[time.length - 1] + (v * t) / Math.sqrt(Math.max(0.12, (v * LINES) / total)));
      if (t < tx && t < ty) continue;
      const d0 = tx <= ty ? 0 : 1, up = (d0 ? vy : vx) > 0, k = up ? i : i - step[d0];
      if (!K[d0][k]) { if (d0) y -= Math.sign(vy) * S * 0.01; else x -= Math.sign(vx) * S * 0.01; continue; }
      i += up ? step[d0] : -step[d0]; if (!room[i]) return { pts, time, g: via[d0][k] };
    }
    return null;
  }
}

/** Rounds the path off and lets it start and end a little outside. */
function ends(pts, time, a, b, dir) {
  let p = pts; for (let k = 0; k < 4; k++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q));
  const t0 = time[0], t1 = time[time.length - 1], first = p[0], last = p[p.length - 1], M = 7, far = 1100, before = [], after = [];
  const blend = (n, f) => { const v = [lerp(n[0], dir[0], f), lerp(n[1], dir[1], f)], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; };
  let q = first; for (let i = 1; i <= M; i++) { const v = blend(a.o.sun, i / M); q = [q[0] - (v[0] * far) / M, q[1] - (v[1] * far) / M]; before.unshift([q, t0 - (far * i) / M]); }
  q = last; for (let i = 1; i <= M; i++) { const v = blend([-b.o.sun[0], -b.o.sun[1]], (i / M) * 0.7); q = [q[0] + (v[0] * far) / M, q[1] + (v[1] * far) / M]; if ((v[0] * -b.o.sun[0]) + v[1] * -b.o.sun[1] < 0.05) break; after.push([q, t1 + (far * i) / M]); }
  const s0 = -before[0][1]; return { pts: [...before.map((e) => e[0]), ...p, ...after.map((e) => e[0])], time: [...before.map((e) => e[1]), ...time, ...after.map((e) => e[1])].map((t) => t + s0), a: a.o, b: b.o };
}

/** One opening on its own: air turns round close to it. */
function loops({ o, g }) {
  const w = dist(g.a, g.b), c = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2];
  return [0.46, 0.26].map((r, n) => {
    const pts = [], time = [], deep = n ? 700 : 1250; let l = 0;
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 1.3 - 0.15 * Math.PI, u = -Math.cos(a) * w * r, v = Math.sin(a) * deep; pts.push([c[0] + o.u[0] * u + o.sun[0] * v, c[1] + o.u[1] * u + o.sun[1] * v]); if (i) l += dist(pts[i - 1], pts[i]); time.push(l); }
    return { pts, time, soft: 1 };
  });
}

/** Draws the moving air. `P` puts a point on the screen, `rate` is the pace, `z` the height. */
export function drawAir(g, air, { P, T, rate, z, alpha }) {
  const all = [...air.lines, ...(air.loops ||= air.still.flatMap(loops))];
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  all.forEach((l, n) => {
    const p = l.pts.map((q) => P(q[0], q[1], z)), end = l.time[l.time.length - 1], fade = (t) => clamp(Math.min(t, end - t) / 700, 0, 1), dim = alpha * (l.soft ? 0.85 : 1);
    g.lineWidth = 1.6; g.strokeStyle = `rgba(214,243,255,${0.3 * dim})`; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke();
    const many = Math.max(1, Math.round(end / 3600)), gap = end / many, tail = Math.min(1500, gap * 0.6), pt = (t) => { let i = 1; while (i < l.time.length - 1 && l.time[i] < t) i++; const f = clamp((t - l.time[i - 1]) / (l.time[i] - l.time[i - 1] || 1), 0, 1); return [lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)]; };
    for (let k = 0; k < many; k++) {
      const head = (T * (l.soft ? 420 : rate * 1500) + ((n * 0.618) % 1) * gap + k * gap) % end; let a = pt(Math.max(0, head - tail));
      for (let i = 1; i <= 9; i++) { const t = head - tail * (1 - i / 9); if (t <= 0) continue; const b = pt(t), v = (i / 9) * fade(t) * dim; for (const [w, c, m] of [[7, "60,150,235", 0.32], [2.8, "245,252,255", 1]]) { g.lineWidth = w * (0.45 + (0.55 * i) / 9); g.strokeStyle = `rgba(${c},${v * m})`; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } a = b; }
    }
  });
  g.restore();
}
