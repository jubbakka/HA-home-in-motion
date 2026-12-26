// Objects on top of others: a server on a desk, a dryer on a washing machine.
import { CATALOG } from "./items.js";
import { frame } from "./geometry.js";

export const sizeOf = (i) => { const c = CATALOG[i.type], s = c.size ? c.size(i) : c.s; return [i.w || s[0], i.d || s[1]]; };
const full = (i, more) => { const [w, d] = sizeOf(i); return { ...i, w, d, on: 0, ...more }; };
const shapeOf = (i, more) => CATALOG[i.type].parts?.(full(i, more)) || [];
/** Heights one can put things at, from bottom to top. */
export const tiersOf = (i, more) => CATALOG[i.type].tiers?.(full(i, more)) || [shapeOf(i, more).reduce((a, p) => Math.max(a, p.z1), 0)];
/** Height of the surface that carries `i`. */
export function topOf(support, i, more) { const t = tiersOf(support, more); return t[Math.min(t.length - 1, i.tier ?? t.length - 1)]; }
/** Some objects are drawn at the height of a usual table: the lowest point tells. */
export const baseOf = (i) => { const p = shapeOf(i); return p.length ? Math.min(...p.map((q) => q.z0)) : 0; };

/** Can it ever stand on something? */
export const canStand = (i) => { const c = CATALOG[i.type]; return !!c?.parts && !c.flat && !c.fixed; };
const isPut = (c, i) => (typeof c.put === "function" ? c.put(i) : !!c.put);
/** Does it climb by itself? `on` is the choice of the user; a height given by hand is kept. */
const climbs = (i) => canStand(i) && i.on !== false && (i.on === true || (isPut(CATALOG[i.type], i) && !(CATALOG[i.type].alt && i.h != null)));
const within = (s, i) => { const [w, d] = sizeOf(s), a = (-(s.rot || 0) * Math.PI) / 180, X = i.x - s.x, Y = i.y - s.y; return Math.abs(X * Math.cos(a) - Y * Math.sin(a)) <= w / 2 && Math.abs(X * Math.sin(a) + Y * Math.cos(a)) <= d / 2; };
// Of two objects that could both climb, the larger one carries; a dryer always goes on the washing machine.
const rank = (i) => { const [w, d] = sizeOf(i); return w * d * (i.type === "dryer" ? 0.5 : 1); };

/** What each object stands on, whatever `on` says for `asked`: Map of id to object. */
export function supports(items, asked) {
  const all = items.filter((i) => CATALOG[i.type]), at = new Map(all.map((i, n) => [i, n])), out = new Map(), memo = new Map();
  const goes = (i) => climbs(i) || (i.id === asked && canStand(i));
  const below = (s, i) => { if (!goes(s)) return true; const a = rank(s), b = rank(i); return a > b || (a === b && at.get(s) < at.get(i)); };
  const lift = (i) => {
    if (memo.has(i)) return memo.get(i);
    let best = null;
    if (goes(i)) for (const s of all) if (s !== i && CATALOG[s.type].sup && within(s, i) && below(s, i)) { const z = lift(s) + topOf(s, i); if (!best || z > best.z) best = { s, z }; }
    if (best) out.set(i.id, best.s);
    const v = best ? best.z - baseOf(i) : 0; memo.set(i, v); return v;
  };
  all.forEach(lift); return out;
}
/** Everything that stands on `id`, directly or not. */
export function carried(items, id) {
  const under = supports(items), out = [];
  for (const i of items) for (let s = under.get(i.id), n = 0; s && n < 20; s = under.get(s.id), n++) if (s.id === id) { out.push(i.id); break; }
  return out;
}
/** Move what `id` carries along with it, from where it was to where it is. */
export function follow(was, now, ids, before) {
  const a = ((was.rot || 0) * Math.PI) / 180, F = frame(now);
  for (const i of ids) {
    const o = before.find((q) => q.id === i.id); if (!o) continue;
    const X = o.x - was.x, Y = o.y - was.y, p = F(X * Math.cos(a) + Y * Math.sin(a), -X * Math.sin(a) + Y * Math.cos(a));
    i.x = Math.round(p[0]); i.y = Math.round(p[1]); const r = ((((o.rot || 0) + (now.rot || 0) - (was.rot || 0)) % 360) + 360) % 360; if (r || i.rot) i.rot = r;
  }
}
