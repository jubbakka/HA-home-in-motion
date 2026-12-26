// Plan geometry. All lengths are millimetres, x to the right, y down.

export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const uid = () => Math.random().toString(36).slice(2, 9);

export function area(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

export function centroid(p) {
  const A = area(p);
  if (Math.abs(A) < 1) return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  let x = 0, y = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], k = a[0] * b[1] - b[0] * a[1];
    x += (a[0] + b[0]) * k;
    y += (a[1] + b[1]) * k;
  }
  return [x / (6 * A), y / (6 * A)];
}

export function inside(pt, p) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j];
    if (a[1] > pt[1] !== b[1] > pt[1] && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
}

export function bounds(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of points) {
    x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]);
    x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
  }
  return points.length ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: 10000, y1: 7000 };
}

/** Best place for a room's name: inside the shape, far from its walls. */
export function labelPoint(p) {
  const c = centroid(p), b = bounds(p);
  const edge = (q) => {
    let m = Infinity;
    for (let i = 0; i < p.length; i++) m = Math.min(m, project(q, p[i], p[(i + 1) % p.length]).d);
    return m;
  };
  let best = c, score = inside(c, p) ? edge(c) * 1.15 : -1;
  for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) {
    const q = [lerp(b.x0, b.x1, i / 10), lerp(b.y0, b.y1, j / 10)];
    if (!inside(q, p)) continue;
    const s = edge(q);
    if (s > score) { score = s; best = q; }
  }
  return best;
}

/** Closest point of segment ab to pt: { p, t (0..1), d }. */
export function project(pt, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1;
  const t = clamp(((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / l, 0, 1);
  const p = [a[0] + dx * t, a[1] + dy * t];
  return { p, t, d: dist(pt, p) };
}

const ANG = 0.035; // ~2 degrees
const OFF = 90;

/** Room edges merged into walls: shared edges become one wall. */
export function wallLines(rooms) {
  const lines = [];
  for (const r of rooms) {
    if (r.outdoor && r.fence === false) continue;
    for (let i = 0; i < r.poly.length; i++) {
      const a = r.poly[i], b = r.poly[(i + 1) % r.poly.length], l = dist(a, b);
      if (l < 20) continue;
      let u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      if (u[0] < -1e-6 || (Math.abs(u[0]) <= 1e-6 && u[1] < 0)) u = [-u[0], -u[1]];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let line = lines.find((L) => {
        const cross = Math.abs(L.u[0] * u[1] - L.u[1] * u[0]);
        const off = Math.abs((mid[0] - L.o[0]) * -L.u[1] + (mid[1] - L.o[1]) * L.u[0]);
        return cross < ANG && off < OFF;
      });
      if (!line) lines.push((line = { u, o: a, spans: [] }));
      const s = (p) => (p[0] - line.o[0]) * line.u[0] + (p[1] - line.o[1]) * line.u[1];
      const t0 = s(a), t1 = s(b);
      line.spans.push({ t0: Math.min(t0, t1), t1: Math.max(t0, t1), rail: !!r.outdoor, open: !!r.void });
    }
  }
  const out = [];
  for (const L of lines) {
    const at = (t) => [L.o[0] + L.u[0] * t, L.o[1] + L.u[1] * t];
    const cuts = [...new Set(L.spans.flatMap((s) => [s.t0, s.t1]))].sort((a, b) => a - b);
    let cur = null;
    for (let i = 0; i + 1 < cuts.length; i++) {
      const t0 = cuts[i], t1 = cuts[i + 1], m = (t0 + t1) / 2;
      const cover = L.spans.filter((s) => s.t0 <= m && s.t1 >= m);
      if (!cover.length) { cur = null; continue; }
      const rail = cover.every((s) => s.rail), open = cover.every((s) => s.open || s.rail) && !rail;
      if (cur && cur.rail === rail && cur.open === open && Math.abs(cur.t1 - t0) < 1) cur.t1 = t1;
      else out.push((cur = { u: L.u, at, t0, t1, rail, open }));
    }
  }
  return out.filter((w) => w.t1 - w.t0 > 20).map((w) => ({ a: w.at(w.t0), b: w.at(w.t1), u: w.u, rail: w.rail, open: w.open }));
}

/** Nearest wall to a point: { wall, p, d }. */
export function nearestWall(pt, walls) {
  let best = null;
  for (const wall of walls) {
    const q = project(pt, wall.a, wall.b);
    if (!best || q.d < best.d) best = { wall, p: q.p, d: q.d };
  }
  return best;
}

/** Everything the scene needs, computed once per change of the plan. */
export function compile(level) {
  const rooms = (level.rooms || []).filter((r) => r.poly && r.poly.length > 2);
  const lines = wallLines(rooms);
  const roomAt = (p) => rooms.find((r) => !r.outdoor && inside(p, r.poly)) || rooms.find((r) => inside(p, r.poly)) || null;

  const openings = (level.openings || []).map((o) => {
    const l = dist(o.a, o.b) || 1, u = [(o.b[0] - o.a[0]) / l, (o.b[1] - o.a[1]) / l];
    const mid = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
    const n = [-u[1], u[0]];
    const A = roomAt([mid[0] + n[0] * 160, mid[1] + n[1] * 160]), B = roomAt([mid[0] - n[0] * 160, mid[1] - n[1] * 160]);
    // Windows open towards the inside; interior doors can be flipped.
    let inner = n, inRoom = A, outRoom = B;
    if ((!A || A.outdoor) && B && !B.outdoor) { inner = [-n[0], -n[1]]; inRoom = B; outRoom = A; }
    if (o.flip) { inner = [-inner[0], -inner[1]]; }
    return { ...o, l, u, mid, n: inner, sun: inRoom === B ? [-n[0], -n[1]] : n, inRoom, outRoom, exterior: !outRoom || !!outRoom.outdoor };
  });

  const walls = [];
  for (const w of lines) {
    const L = dist(w.a, w.b);
    let parts = [[0, L]];
    for (const o of openings) {
      const cross = Math.abs(w.u[0] * o.u[1] - w.u[1] * o.u[0]);
      const off = Math.abs((o.mid[0] - w.a[0]) * -w.u[1] + (o.mid[1] - w.a[1]) * w.u[0]);
      if (cross > 0.17 || off > 220) continue;
      const s = (p) => (p[0] - w.a[0]) * w.u[0] + (p[1] - w.a[1]) * w.u[1];
      const c0 = Math.min(s(o.a), s(o.b)), c1 = Math.max(s(o.a), s(o.b));
      parts = parts.flatMap(([a, b]) => (c1 <= a || c0 >= b ? [[a, b]] : [[a, c0], [c1, b]].filter(([x, y]) => y - x > 15)));
    }
    for (const [a, b] of parts) {
      walls.push({
        a: [w.a[0] + w.u[0] * a, w.a[1] + w.u[1] * a],
        b: [w.a[0] + w.u[0] * b, w.a[1] + w.u[1] * b],
        u: w.u, rail: w.rail, open: w.open,
      });
    }
  }

  // Rooms joined by a passage share their light.
  const group = new Map(rooms.map((r) => [r.id, r.id]));
  const root = (i) => { while (group.get(i) !== i) i = group.get(i); return i; };
  for (const o of openings) if (o.type === "passage" && o.inRoom && o.outRoom && !o.exterior) group.set(root(o.inRoom.id), root(o.outRoom.id));
  const groupOf = (r) => (r ? root(r.id) : null);

  const items = (level.items || []).map((i) => ({ ...i, room: roomAt([i.x, i.y]) }));
  const pts = rooms.flatMap((r) => r.poly).concat(items.map((i) => [i.x, i.y]));
  return { rooms, lines, walls, openings, items, roomAt, groupOf, box: bounds(pts) };
}

/** Local frame of an item: u across, v towards its front. */
export function frame(item) {
  const a = ((item.rot || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return (u, v) => [item.x + u * c - v * s, item.y + u * s + v * c];
}

/** Where a projector throws its picture: `d` from the projector, on the first wall ahead unless `far` is set; `w` wide. */
export function pictureOf(item, m) {
  const at = frame(item), o = [item.x, item.y], e = at(0, 1), u = [e[0] - o[0], e[1] - o[1]];
  let d = item.far;
  if (!d) {
    d = Infinity;
    for (const s of [...m.walls.filter((q) => !q.rail), ...m.openings.filter((q) => q.type !== "passage")]) {
      const v = [s.b[0] - s.a[0], s.b[1] - s.a[1]], q = [s.a[0] - o[0], s.a[1] - o[1]], den = u[0] * v[1] - u[1] * v[0];
      if (Math.abs(den) < 1e-6) continue;
      const t = (q[0] * v[1] - q[1] * v[0]) / den, k = (q[0] * u[1] - q[1] * u[0]) / den;
      if (t > 100 && k >= 0 && k <= 1) d = Math.min(d, t - 85);
    }
    if (d === Infinity) d = 3000;
  }
  return { d, w: item.img || clamp(Math.round(d * 0.75), 1200, 2600), z: 400 };
}

/** Draw order of upright shapes: true when A must be painted before B. */
export function behind(A, B, view) {
  let best = 0;
  if (A.z1 <= B.z0 + 1) best = 0.35;
  else if (B.z1 <= A.z0 + 1) best = -0.35;
  for (const [P, Q, sign] of [[A.p, B.p, 1], [B.p, A.p, -1]]) {
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l; ny /= l;
      let pMax = -Infinity, pMin = Infinity, qMin = Infinity, qMax = -Infinity;
      for (const p of P) { const d = p[0] * nx + p[1] * ny; pMax = Math.max(pMax, d); pMin = Math.min(pMin, d); }
      for (const p of Q) { const d = p[0] * nx + p[1] * ny; qMin = Math.min(qMin, d); qMax = Math.max(qMax, d); }
      let side = 0;
      if (pMax <= qMin + 2) side = 1; else if (qMax <= pMin + 2) side = -1;
      if (!side) continue;
      const f = side * sign * (nx * view[0] + ny * view[1]);
      if (Math.abs(f) > Math.abs(best)) best = f;
    }
  }
  return best;
}

/** Same for outlines that cut into each other, like a sofa pushed a little into a cupboard: they are ordered as if the shallowest overlap was undone. */
function behindOverlap(P, Q, view, most = Infinity, over = false) {
  let best = 0, least = Infinity, half = 0;
  for (const S of [P, Q]) for (let i = 0; i < S.length; i++) {
    const a = S[i], b = S[(i + 1) % S.length], l = dist(a, b); if (l < 1) continue;
    const nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l; let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity;
    for (const p of P) { const d = p[0] * nx + p[1] * ny; p0 = Math.min(p0, d); p1 = Math.max(p1, d); }
    for (const p of Q) { const d = p[0] * nx + p[1] * ny; q0 = Math.min(q0, d); q1 = Math.max(q1, d); }
    const before = p1 - q0, after = q1 - p0, deep = Math.min(before, after);
    if (deep < least - 1) { least = deep; half = Math.min(p1 - p0, q1 - q0) / 2; best = (before < after ? 1 : -1) * (nx * view[0] + ny * view[1]); }
  }
  return least > -60 && least < most && !(over && least >= half) ? best : 0; // `over`: one may stand on the other.
}

/** An object pushed into a wall or a window, by at most its thickness, stays whole on its own side. The first edge of `W` runs along it. */
function besideWall(I, W, view) {
  const a = W.p[0], b = W.p[1], l = dist(a, b); if (l < 1) return 0;
  const nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l; let i0 = Infinity, i1 = -Infinity, w0 = Infinity, w1 = -Infinity;
  for (const q of I.item.foot || I.p) { const d = q[0] * nx + q[1] * ny; i0 = Math.min(i0, d); i1 = Math.max(i1, d); }
  for (const q of W.p) { const d = q[0] * nx + q[1] * ny; w0 = Math.min(w0, d); w1 = Math.max(w1, d); }
  if (I.z0 > W.z1 - 1 && Math.abs(i0 + i1 - w0 - w1) < w1 - w0) return 0; // It stands on top of the wall.
  const before = i1 - w0, after = w1 - i0, deep = Math.min(before, after);
  return deep > -60 && deep < 170 ? (before < after ? 1 : -1) * (nx * view[0] + ny * view[1]) : 0;
}

/** Painter's order: far to near, exact wherever shapes do not overlap. */
export function paintOrder(list, view, right) {
  const n = list.length, out = [], deg = new Int32Array(n), next = Array.from({ length: n }, () => []);
  for (const s of list) {
    s._d = 0; s._x0 = Infinity; s._x1 = -Infinity;
    for (const p of s.p) {
      s._d += (p[0] * view[0] + p[1] * view[1]) / s.p.length;
      const x = p[0] * right[0] + p[1] * right[1];
      s._x0 = Math.min(s._x0, x); s._x1 = Math.max(s._x1, x);
    }
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const A = list[i], B = list[j];
    if (A._x1 <= B._x0 || B._x1 <= A._x0) continue;
    let f = A.item && !B.item ? besideWall(A, B, view) : B.item && !A.item ? -besideWall(B, A, view) : 0;
    const two = A.item && B.item && A.item !== B.item, over = A.z1 <= B.z0 + 1 || B.z1 <= A.z0 + 1;
    if (two && A.item.foot && B.item.foot) f = behindOverlap(A.item.foot, B.item.foot, view, 170, over);
    if (Math.abs(f) < 1e-4) f = behind(A, B, view);
    if (Math.abs(f) < 1e-4 && ((two && !over) || !A.item !== !B.item)) f = behindOverlap(A.p, B.p, view);
    if (Math.abs(f) < 1e-4) f = B._d - A._d;
    if (f > 0) { next[i].push(j); deg[j]++; } else { next[j].push(i); deg[i]++; }
  }
  const left = new Set(list.keys());
  while (left.size) {
    let pick = -1;
    for (const i of left) if (deg[i] <= 0 && (pick < 0 || list[i]._d < list[pick]._d)) pick = i;
    if (pick < 0) { // Shapes that go round in circles: only one of the circle may break its order, not a stranger.
      const seen = []; let at = left.values().next().value;
      while (!seen.includes(at)) { seen.push(at); const to = at; at = -1; for (const i of left) if (next[i].includes(to)) { at = i; break; } if (at < 0) break; }
      for (const i of at < 0 ? seen : seen.slice(seen.indexOf(at))) if (pick < 0 || list[i]._d < list[pick]._d) pick = i;
    }
    left.delete(pick); out.push(list[pick]);
    for (const j of next[pick]) deg[j]--;
  }
  return out;
}
