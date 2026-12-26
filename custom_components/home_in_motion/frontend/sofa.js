// Corner sofas: a main part along the back and one or two returns, each with its own size.
import { B, CLOTH, N, clampU } from "./kit.js";

const BACK = 210, ARM = 150, MIN = 450, fit = (v, lo, hi) => lo + (hi - lo) * clampU((v - lo) / Math.max(1, hi - lo));
export const SOFAS = { corner: N("Angle", "Corner"), chaise: N("Méridienne", "Chaise longue"), u: N("En U, panoramique", "U-shaped") };
export const sofaSize = (o) => (o.style === "u" ? [3300, 2000] : o.style === "chaise" ? [2600, 1650] : [2700, 2000]);
/** Depth of the main part, width of the first return, width and length of the second one. */
export function sofaDims(o) {
  const two = o.style === "u", seat = fit(o.seat || 960, MIN, o.d), ret = fit(o.ret || 960, MIN, o.w - (two ? 2 * MIN : MIN));
  return { two, seat, ret, ret2: two ? fit(o.ret2 || o.ret || 960, MIN, o.w - ret - MIN) : 0, len2: two ? fit(o.len2 || o.d, seat, o.d) : 0 };
}
const side = (o) => (o.flip ? (q) => ({ ...q, q: q.q.map(([u, v]) => [-u, v]).reverse() }) : (q) => q);
/** Outline of each part, as quads. */
export function sofaBlocks(o) {
  const { two, seat, ret, ret2, len2 } = sofaDims(o), w = o.w / 2, d = o.d / 2, P = (a, b, c, e) => side(o)(B(a, b, c, e, 0, 1)).q;
  return [P(-w, -d, w, -d + seat), ...(o.d > seat ? [P(-w, -d + seat, -w + ret, d)] : []), ...(two && len2 > seat ? [P(w - ret2, -d + seat, w, -d + len2)] : [])];
}
export function sofaParts(o) {
  const { two, seat, ret, ret2, len2 } = sofaDims(o), w = o.w / 2, d = o.d / 2, c = o.rgb || CLOTH, l = c.map((n) => n * 1.05), chaise = o.style === "chaise", m = -d + seat, s0 = -w + (chaise ? ARM : BACK);
  // Armrests close the free ends, where there is room for them.
  const arms = o.arms !== false, end = (len) => (arms && !chaise && len - seat >= ARM * 2 ? ARM : 0), e1 = end(o.d), e2 = two ? end(len2) : 0, right = two ? w - BACK : arms ? w - ARM : w, left = chaise && !arms ? -w : s0;
  const out = [B(-w, -d, w, -d + BACK, 0, 760, c), chaise ? B(-w, -d + BACK, left, m, 0, 580, c) : B(-w, -d + BACK, s0, d, 0, 760, c), B(left, -d + BACK, right, m, 0, 420, l), B(chaise ? -w : s0, m, -w + ret, d - e1, 0, 420, l)];
  if (e1) out.push(B(s0, d - e1, -w + ret, d, 0, 580, c));
  if (!two && arms) out.push(B(right, -d + BACK, w, m, 0, 580, c));
  if (two) out.push(B(w - BACK, -d + BACK, w, -d + len2, 0, 760, c), B(w - ret2, m, w - BACK, -d + len2 - e2, 0, 420, l));
  if (e2) out.push(B(w - ret2, -d + len2 - e2, w - BACK, -d + len2, 0, 580, c));
  return out.filter((p) => p.q[2][1] - p.q[0][1] > 1 && p.q[1][0] - p.q[0][0] > 1).map(side(o));
}
/** Points one can drag on the plan, and what they change. */
export function sofaGrips(o) {
  const { two, seat, ret, ret2, len2 } = sofaDims(o), w = o.w / 2, d = o.d / 2, f = o.flip ? -1 : 1, r = (n) => Math.round(n / 10) * 10, deep = (v) => r(fit(v + d, MIN, o.d));
  const out = [{ at: [f * (-w + ret), -d + seat], set: (u, v) => ({ ret: r(fit(f * u + w, MIN, o.w - (two ? ret2 + MIN : MIN))), seat: deep(v), ...(two ? { ret2: r(ret2) } : {}) }) }];
  if (two) out.push({ at: [f * (w - ret2), -d + seat], set: (u, v) => ({ ret2: r(fit(w - f * u, MIN, o.w - ret - MIN)), seat: deep(v) }) }, { at: [f * (w - ret2 / 2), -d + len2], set: (u, v) => ({ len2: r(fit(v + d, seat, o.d)) }) });
  return out;
}
