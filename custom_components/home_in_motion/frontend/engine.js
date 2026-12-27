// The living model: draws a compiled plan on a canvas and keeps it moving.
import { compile, frame, pictureOf, paintOrder, labelPoint, project, clamp, lerp, dist, bounds, inside, lightWalls, strips, reach, sees, offWall } from "./geometry.js";
import { supports, topOf, baseOf } from "./stack.js";
import { CATALOG, STAIR_RISE, stairSteps, openStairs, stairLook, MATERIALS, isActive, phaseOf, minutesOf } from "./items.js";
import { tr, nm, isFr } from "./i18n.js";
import { roofOf, drawRoof, drawFlow } from "./roof.js";
import { correct, realSky } from "./sky.js";
import { floorHeat, drawCoil } from "./heating.js";
import { windOf, airPaths, drawAir } from "./air.js";

const WALL = [226, 222, 214], RAIL = [120, 135, 150], THICK = 130, SLAB = 240, FULL = 2500, LINTEL = 2150;
const FLOORS = { wood: "#b98d5e", tiles: "#8ea6b8", carpet: "#b9b2a6", concrete: "#a7a9ab", grass: "#7f9f6a", deck: "#8d7a62" };
const SCALE = {
  t: [[16, 43, 108, 255], [19, 53, 195, 232], [21, 79, 207, 122], [22.5, 243, 200, 59], [24, 245, 138, 52], [26, 229, 56, 46]],
  h: [[30, 229, 115, 46], [40, 232, 197, 71], [50, 79, 207, 122], [60, 53, 182, 232], [75, 43, 79, 255]],
};
// condition: [fr, en, icon, greyness, clouds, effects]
const SKY = {
  "clear-night": ["Nuit claire", "Clear night", "weather-night", 0, 0, ""], cloudy: ["Couvert", "Cloudy", "weather-cloudy", 0.85, 9, ""], exceptional: ["Alerte météo", "Severe weather", "alert-circle-outline", 0.6, 6, ""],
  fog: ["Brouillard", "Fog", "weather-fog", 1, 3, "f"], hail: ["Grêle", "Hail", "weather-hail", 1, 9, "n"], lightning: ["Orage", "Thunderstorm", "weather-lightning", 1, 9, "z"], "lightning-rainy": ["Orage et pluie", "Thunderstorm, rain", "weather-lightning-rainy", 1, 9, "pz"],
  partlycloudy: ["Partiellement nuageux", "Partly cloudy", "weather-partly-cloudy", 0.3, 4, ""], pouring: ["Forte pluie", "Heavy rain", "weather-pouring", 1, 9, "P"], rainy: ["Pluie", "Rain", "weather-rainy", 0.9, 8, "p"], snowy: ["Neige", "Snow", "weather-snowy", 0.8, 8, "n"], "snowy-rainy": ["Neige et pluie", "Sleet", "weather-snowy-rainy", 0.9, 8, "np"],
  sunny: ["Ensoleillé", "Sunny", "weather-sunny", 0, 0, ""], windy: ["Venteux", "Windy", "weather-windy", 0.3, 4, ""], "windy-variant": ["Venteux et nuageux", "Windy, cloudy", "weather-windy-variant", 0.7, 7, ""],
};

const CSS = `
.mq{position:relative;width:100%;height:100%;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;color:#fff;text-align:left;font-size:14px;line-height:1.3;isolation:isolate}
.mq canvas{position:absolute;inset:0;width:100%;height:100%}
.mq ha-icon{--mdc-icon-size:18px;display:inline-flex;flex:none}
.mq button{font:inherit;color:inherit;border:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mq button:focus-visible{outline:2px solid #9dbbff;outline-offset:2px}
.mq .o{position:absolute;left:0;top:0;transform-origin:0 0;white-space:nowrap}
.mq{-webkit-touch-callout:none}.mq.edt .hud,.mq.edt .sh{display:none!important}
.mq .lb{background:rgba(12,18,32,.72);border-radius:12px;padding:5px 10px;font-size:12px;line-height:1.25;text-align:center}
.mq .lb b{display:block;font-size:15px;font-weight:600}
.mq .ic{--mdc-icon-size:16px;width:28px;height:28px;padding:0;border-radius:50%;background:rgba(12,18,32,.72);color:#aab4c8;display:grid;place-items:center;transition:background .4s,color .4s,box-shadow .4s}
.mq .ic.on{background:#5b8cff;color:#fff}.mq .ic.on.lamp{background:#ffcf70;color:#3a2500;box-shadow:0 0 18px #ffb84d}.mq .ic.al{background:#ff5f3a;color:#fff;box-shadow:0 0 18px #ff5f3a}.mq .ic.of{opacity:.4}
.mq .hud{position:absolute;left:14px;top:14px;right:14px;display:flex;flex-wrap:wrap;gap:8px;pointer-events:none}
.mq .hud>*{background:rgba(12,18,32,.72);border-radius:14px;padding:7px 12px;font-size:13px;display:flex;gap:6px;align-items:center;pointer-events:auto}
.mq.small .hud{right:0;flex-wrap:nowrap;overflow-x:auto;padding-right:14px;scrollbar-width:none;pointer-events:auto;touch-action:pan-x}.mq.small .hud>*{flex:none;white-space:nowrap;font-size:12px;padding:6px 10px}
.mq .hud .w{background:#ff8a3d;color:#2a0f00}.mq .hud .y{background:#ffc24d;color:#3a2500}.mq .hud .r{background:#e5382e;color:#fff;font-weight:600}
.mq .ct{position:absolute;right:14px;bottom:18px;display:flex;flex-direction:column;gap:8px}
.mq .ct button{width:44px;height:44px;border-radius:14px;padding:0;background:rgba(12,18,32,.78);display:grid;place-items:center}
.mq .ct .on{background:#5b8cff}
.mq .lv{position:absolute;right:14px;top:14px;display:flex;flex-direction:column-reverse;gap:6px}
.mq .lv button{background:rgba(12,18,32,.72);border-radius:12px;padding:8px 12px;font-size:13px}.mq .lv .on{background:#5b8cff}.mq.small .lv{top:58px;gap:5px;align-items:flex-end}.mq.small .lv button{padding:7px 10px;font-size:12px}
.mq.tight .lv{left:14px;top:54px;flex-direction:row-reverse;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;touch-action:pan-x}.mq.tight .lv button{flex:none;padding:7px 10px;font-size:12px}
.mq.low .ct{display:grid;grid-template-rows:repeat(4,auto);grid-auto-flow:column;gap:6px}.mq.low .ct button{width:38px;height:38px}
.mq .sh{position:absolute;left:14px;bottom:18px;max-width:min(430px,calc(100% - 88px));max-height:55%;overflow:auto;box-sizing:border-box;background:rgba(12,18,32,.9);border-radius:20px;padding:14px;display:none;touch-action:pan-y}
.mq .sh h3{margin:0 0 10px;font-size:17px;font-weight:600}.mq .sh div{display:flex;flex-wrap:wrap;gap:8px}
.mq .sh button{background:rgba(255,255,255,.1);border-radius:12px;padding:10px 12px;font-size:13px;min-height:42px}.mq .sh button.on{background:#ffcf70;color:#3a2500}
.mq .lg{position:absolute;left:14px;bottom:18px;width:min(300px,calc(100% - 100px));box-sizing:border-box;background:rgba(12,18,32,.82);border-radius:16px;padding:11px 14px;font-size:12px;display:none}
.mq .lg i{display:block;height:10px;border-radius:5px;margin:8px 0 5px}.mq .lg p{display:flex;justify-content:space-between;margin:0;opacity:.85}
.mq.small .sh{max-height:44%;padding:12px}.mq.small .sh h3{margin-bottom:8px}.mq.small .sh div{gap:6px}.mq.small .sh button{padding:8px 10px;min-height:38px}
.mq.small .lg{bottom:auto;right:14px;width:auto;padding:8px 12px;font-size:11px}.mq.small .ic{--mdc-icon-size:14px;width:25px;height:25px}.mq.small .lb{font-size:11px;padding:4px 8px}.mq.small .lb b{font-size:13px}
.mq .sn{position:absolute;left:0;top:0;width:260px;height:260px;margin:-130px 0 0 -130px;border-radius:50%;pointer-events:none;display:none}
.mq .wx{position:absolute;inset:0;overflow:hidden;pointer-events:none}.mq .wx i{position:absolute;display:block}
.mq .wx .c{border-radius:50%;filter:blur(18px);animation:mqc 80s ease-in-out infinite alternate}
.mq .wx .p{left:-10%;width:120%;top:-240px;bottom:0;background-size:240px 240px;animation:mqp linear infinite}
.mq .wx .f{inset:0;background:linear-gradient(rgba(225,230,236,.75),rgba(225,230,236,.35));animation:mqf 14s ease-in-out infinite alternate}
.mq .wx .z{inset:0;background:#fff;opacity:0;animation:mqz 9s infinite}
.mq .wx .m{width:220px;height:220px;border-radius:50%;right:5%;top:-50px;background:radial-gradient(circle,rgba(240,244,255,.95) 0 11%,rgba(190,205,255,.25) 16%,transparent 55%)}
.mq.still .wx i{animation-play-state:paused}
@keyframes mqc{from{transform:translateX(-50px)}to{transform:translateX(90px)}}@keyframes mqp{to{transform:translateY(240px)}}@keyframes mqf{from{opacity:.55}to{opacity:1}}@keyframes mqz{0%,93%,96%,100%{opacity:0}94%,97%{opacity:.5}}`;

const el = (cls, parent, tag = "div") => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
const rgb = (c, m) => `rgb(${Math.min(255, Math.round(c[0] * m))},${Math.min(255, Math.round(c[1] * m))},${Math.min(255, Math.round(c[2] * m))})`;
const hex = (h) => (/^#[0-9a-f]{6}$/i.test(h || "") ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null);
const kelvin = (k) => { const t = clamp(k, 1500, 6500); return [255, Math.round(lerp(150, 249, (t - 1500) / 5000)), Math.round(lerp(60, 253, (t - 1500) / 5000))]; };
const heatColor = (m, v) => {
  const a = SCALE[m];
  if (v <= a[0][0]) return a[0].slice(1);
  for (let i = 1; i < a.length; i++) if (v <= a[i][0]) { const f = (v - a[i - 1][0]) / (a[i][0] - a[i - 1][0]); return [1, 2, 3].map((n) => Math.round(lerp(a[i - 1][n], a[i][n], f))); }
  return a[a.length - 1].slice(1);
};
const tile = (rain, n) => {
  const s = Array.from({ length: n }, (_, i) => { const x = ((i * 97 + 13) % 236) + 2, y = ((i * 61 + 29) % 200) + 10; return rain ? `<path d='M${x} ${y}l-3 18' stroke='#e6f1ff' stroke-opacity='.6' stroke-width='1.4'/>` : `<circle cx='${x}' cy='${y}' r='${1.4 + (i % 3) * 0.8}' fill='#fff' fill-opacity='.85'/>`; }).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'>${s}</svg>`)}")`;
};

export class Scene {
  constructor(root) {
    const style = document.createElement("style");
    style.textContent = CSS;
    this.el = el("mq");
    root.append(style, this.el);
    this.sunEl = el("sn", this.el); this.wx = el("wx", this.el); this.cv = el("", this.el, "canvas"); this.g = this.cv.getContext("2d");
    this.lay = el("", this.el); this.hud = el("hud", this.el); this.lvEl = el("lv", this.el); this.ct = el("ct", this.el); this.sh = el("sh", this.el); this.lg = el("lg", this.el);
    Object.assign(this, { yaw: null, pitch: 0.92, tilt: 0.92, zoom: 1, pan: [0, 0], focus: null, heat: null, air: false, spin: false, all: false, still: matchMedia("(prefers-reduced-motion:reduce)").matches, e: new Map(), trails: {}, levelIx: 0, stack: true, shut: false, roof: null, floors: [], edit: null, sel: null, selRoom: null, onHold: null, onLevel: null });
    this._controls(); this._pointer();
    this.ro = new ResizeObserver(() => { this._fit(); this.kick(); }); this.ro.observe(this.el);
    this.io = new IntersectionObserver((r) => { this.seen = r[r.length - 1].isIntersecting; if (this.seen) this.kick(); }); this.io.observe(this.el);
    this._vis = () => !document.hidden && this.kick(); document.addEventListener("visibilitychange", this._vis);
  }
  destroy() { this.dead = true; clearTimeout(this._hold); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("visibilitychange", this._vis); window.removeEventListener("pointermove", this._mv); ["pointerup", "pointercancel"].forEach((n) => window.removeEventListener(n, this._up)); }

  // ------------------------------------------------------------------ data
  S = (id) => (id ? this.hass?.states[id] : undefined);
  on(id) { return this.S(id)?.state === "on"; }
  /** The weather to draw: the forecast, corrected by the satellite if the plan asks for it. */
  cond() { const s = this.S(this.plan.weather)?.state; return s && this.plan.satellite ? correct(s, realSky(this.hass, this.onSky)) : s; }
  onSky = () => { if (!this.dead && this.m) this.update(); };
  num(id) { const v = parseFloat(this.S(id)?.state); return isNaN(v) ? null : v; }

  setPlan(plan) { this.plan = plan; this.levelIx = clamp(this.levelIx, 0, Math.max(0, (plan.levels || []).length - 1)); this._build(); }
  /** Show one floor, every floor with "all", or the closed house with "house". */
  setLevel(i) { const was = this.stacked; if (i === "house" && !this.canShut) i = "all"; this.shut = i === "house"; this.stack = i === "all" || this.shut; if (!this.stack) this.levelIx = i; this.focus = null; this.trails = {}; if (was !== this.stacked && this.pitch < 1.4) this.yaw = null; const p = this.pitch; this._same = was && this.stacked; this._build(); this._move = this._same && this.pitch !== p ? [p, this.pitch] : null; this._same = false; if (this._move) this.pitch = p; }
  /** Stacked floors read better from lower; an angle chosen by hand is kept. */
  _tilt() { const t = !this.stacked ? (!this.onLevel && this.plan.levels[this.levelIx]?.rooms?.some((r) => r.tall) ? 0.62 : 0.92) : this.shut ? 0.5 : this.el.clientWidth < 600 ? 0.8 : 0.62; if (this.pitch === this.tilt) this.pitch = t; this.tilt = t; }
  /** Floors with something on them, from the lowest to the highest. */
  get storeys() { return (this.plan?.levels || []).filter((l) => l.rooms?.length); }
  /** The editor works on one floor at a time. */
  get stacked() { return this.stack && (!this.onLevel || this.shut) && (this.storeys.length > 1 || this.canShut); }
  /** A house with a roof can be looked at from outside, closed. */
  get canShut() { return !!this.plan?.roof && this.storeys.length > 0; }
  /** Index in the plan of the floor being looked at. */
  get levelNow() { const r = this.focus && this.m?.rooms.find((q) => q.id === this.focus); return r ? r.fl.ix : this.levelIx; }

  _build() {
    this._tilt(); this.H = this.plan.wall || 1050; if (!this._same) { this.e.clear(); this._move = null; } this.lay.textContent = "";
    const none = { rooms: [], openings: [], items: [] }, show = this.stacked ? this.storeys : [this.plan.levels[this.levelIx] || none];
    this.floors = show.map((l, i) => this._floorOf(l, i));
    const F = this.floors, all = (k) => F.flatMap((f) => f.m[k]), bx = F.map((f) => f.m.box);
    this.m = F.length > 1 ? { rooms: all("rooms"), openings: all("openings"), box: bounds(bx.flatMap((b) => [[b.x0, b.y0], [b.x1, b.y1]])) } : F[0].m;
    this.items = F.flatMap((f) => f.items);
    this.roof = this.stacked && this.plan.roof ? roofOf(this.plan.roof, F[F.length - 1].m.rooms) : null;
    if (this.roof) this.roof.elb = el("o lb", this.lay, "button");
    const L = this.plan.levels, add = (t, on, fn) => { const b = el(on ? "on" : "", this.lvEl, "button"); b.textContent = t; b.onclick = fn; };
    this.lvEl.textContent = "";
    if (L.length > 1 || this.canShut) L.forEach((l, i) => add(l.name, !this.stacked && i === this.levelIx, () => (this.onLevel ? this.onLevel(i) : this.setLevel(i))));
    if (!this.onLevel && (this.storeys.length > 1 || this.canShut)) add(tr("allLevels"), this.stacked && !this.shut, () => this.setLevel("all"));
    if (!this.onLevel && this.canShut) add(tr("house"), this.shut, () => this.setLevel("house"));
    if (this.hass) this.update(true);
  }

  /** One floor, ready to draw; `i` is its place in the stack. */
  _floorOf(level, i) {
    const M = compile(level), H = this.H, ix = this.plan.levels.indexOf(level), f = { level, i, ix, stop: lightWalls(M, THICK), m: M, wallPrims: [], lamps: [], holes: [], order: null };
    // Walls are cut in short pieces so that the light can vary along them.
    const piece = (a, b, u, t, z0, z1, c, more) => {
      const L = dist(a, b), n = Math.max(1, Math.round(L / 900));
      for (let i = 0; i < n; i++) {
        const s = (L * i) / n - (i ? 0 : t / 2 - 1), e = (L * (i + 1)) / n + (i === n - 1 ? t / 2 - 1 : 0), w = [-u[1] * t / 2, u[0] * t / 2];
        const P = [a[0] + u[0] * s, a[1] + u[1] * s], Q = [a[0] + u[0] * e, a[1] + u[1] * e];
        f.wallPrims.push({ p: [[P[0] - w[0], P[1] - w[1]], [Q[0] - w[0], Q[1] - w[1]], [Q[0] + w[0], Q[1] + w[1]], [P[0] + w[0], P[1] + w[1]]], z0, z1, c, wall: 1, ...more, join: [i < n - 1, i > 0], at: [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2] });
      }
    };
    for (const w of M.walls) piece(w.a, w.b, w.u, w.rail ? 50 : THICK, 0, w.rail ? Math.min(650, H) : H, w.rail ? RAIL : WALL, w.rail ? null : { low: w.open ? 0 : H, high: FULL });
    for (const o of M.openings) if (o.type === "window" || o.type === "french") piece(o.a, o.b, o.u, THICK - 4, 0, o.type === "french" ? 60 : Math.min(380, H), WALL, o.inRoom?.void ? { low: 0, high: o.type === "french" ? 60 : 900 } : o.type === "french" ? null : { low: Math.min(380, H), high: 900 });
    // An open passage above a void gets a railing.
    for (const o of M.openings) if (o.type === "passage" && (o.inRoom?.void || o.outRoom?.void)) { const u = o.u[0] < -1e-6 || (Math.abs(o.u[0]) <= 1e-6 && o.u[1] < 0); piece(u ? o.b : o.a, u ? o.a : o.b, u ? [-o.u[0], -o.u[1]] : o.u, 50, 0, Math.min(650, H), RAIL); }
    // Above windows and doors, once the house is closed.
    for (const o of M.openings) if (o.type !== "passage") piece(o.a, o.b, o.u, THICK - 4, LINTEL, FULL, WALL, { lintel: 1 });
    // Stairs of the floor below come out through a hole, with a railing where there is no wall.
    for (const s of this.plan.levels[ix - 1]?.items || []) {
      if (s.type !== "stairs" || s.up === false || !M.roomAt([s.x, s.y])) continue;
      const at = frame(s), steps = stairSteps(s).map((p) => ({ ...p, q: p.q.map((q) => at(q[0], q[1])) })), rails = [];
      steps.forEach((p, n) => p.q.forEach((a, j) => {
        const b = p.q[(j + 1) % 4], l = dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (j === p.out || l < 100) return;
        const c = labelPoint(p.q), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let nn = [-u[1], u[0]]; if ((m[0] - c[0]) * nn[0] + (m[1] - c[1]) * nn[1] < 0) nn = [-nn[0], -nn[1]];
        const o = [m[0] + nn[0] * 40, m[1] + nn[1] * 40]; if (steps.some((q, k) => k !== n && inside(o, q.q)) || M.lines.some((w) => project(m, w.a, w.b).d < 200)) return;
        rails.push(Math.abs(u[0]) > Math.abs(u[1]) ? (u[0] > 0 ? [a, b] : [b, a]) : u[1] > 0 ? [a, b] : [b, a]);
      }));
      // Steps in a row share one rail.
      for (let k = 0; k < rails.length; k++) for (let n = 0; n < rails.length; n++) { const [a, b] = rails[k], [c, d] = rails[n]; if (k !== n && dist(b, c) < 2 && project(b, a, d).d < 2) { rails[k] = [a, d]; rails.splice(n, 1); k = -1; break; } }
      for (const [a, b] of rails) { const l = dist(a, b); piece(a, b, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], 40, 0, Math.min(600, H), RAIL); }
      f.holes.push({ id: s.id, steps, c: stairLook({ ...s, rgb: hex(s.color) }).step.c });
    }
    f.vaults = M.rooms.filter((r) => r.tall && !r.outdoor && !r.void).map((r) => this._vault(r, M));
    for (const r of M.rooms) {
      r.fl = f;
      r.at = r.label || labelPoint(r.poly); r.grp = M.groupOf(r); r.b = bounds(r.poly);
      r.elb = el("o lb", this.lay, "button"); r.elb.onclick = () => { if (this.edit) return this.edit.room(r.id); this.focus = this.focus === r.id ? null : r.id; this.update(); };
    }
    f.items = M.items.filter((i) => CATALOG[i.type]).map((it) => {
      const def = CATALOG[it.type], [sw, sd] = def.size ? def.size(it) : def.s, o = { ...it, w: it.w || sw, d: it.d || sd, rgb: hex(it.color), rgb2: hex(it.color2), rgb3: hex(it.color3) }, F = frame(o);
      o.fl = f; o.def = def; o.F = F; o.grp = M.groupOf(o.room); o.foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => F((a * o.w) / 2, (b * o.d) / 2));
      if (it.entity || it.asleep || it.power) { o.eic = el("o ic", this.lay, "button"); const ic = el("", o.eic, "ha-icon"); ic.setAttribute("icon", it.icon || def.i); o.eic.onclick = (e) => (this.edit ? e.detail || this.edit.tap(null, o.id) : this._tap(o)); }
      if (def.lamp) f.lamps.push(o);
      if (def.picture) o.shot = pictureOf(o, M);
      // Light comes from the object, or from the picture it throws.
      if (def.glow) o.src = o.shot ? F(0, o.shot.d) : [o.x, o.y];
      // Walls stop it, even between rooms that share their light.
      if (def.lamp || def.glow) { const p = o.src || [o.x, o.y]; o.from = offWall(p, M.roomAt(p) || o.room, THICK / 2 + 20); o.reach = reach(o.from, f.stop, def.glow ? 9000 : def.lamp * 1.1); o.seen = new Map(); }
      return o;
    });
    // What stands on what: the height follows, even on a desk that moves.
    const on = supports(f.items); for (const o of f.items) { const s = on.get(o.id); if (s) { o.under = s; o.base = baseOf(o); } }
    return f;
  }

  /** A cathedral ceiling, open towards the viewer: the walls above the cut and the line of the roof. */
  _vault(r, M) {
    const top = this.storeys[this.storeys.length - 1], R = (this.plan.roof && roofOf(this.plan.roof, top.rooms)) || roofOf({}, [r]), eave = this.H + 700;
    const mid = R.at(0, 0), across = (p) => (p[0] - mid[0]) * R.v[0] + (p[1] - mid[1]) * R.v[1], along = (p) => (p[0] - mid[0]) * R.u[0] + (p[1] - mid[1]) * R.u[1];
    const z = (p) => eave + R.top * Math.max(0, 1 - Math.abs(across(p)) / R.W), q = this._out(r), a = q.map(along);
    const walls = q.map((A, i) => {
      const B = q[(i + 1) % q.length], l = dist(A, B) || 1, u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [u[1], -u[0]], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], ca = across(A), cb = across(B), t = ca * cb < 0 ? ca / (ca - cb) : 0;
      const near = M.roomAt([m[0] + n[0] * 300, m[1] + n[1] * 300]), cut = M.openings.filter((o) => o.type !== "passage" && project(o.mid, A, B).d < 90 && Math.abs(o.u[0] * u[1] - o.u[1] * u[0]) < 0.1).map((o) => [clamp(project(o.a, A, B).t * l, 0, l), clamp(project(o.b, A, B).t * l, 0, l), o.type === "window" || o.type === "french" ? 450 : o.exterior ? 150 : 0]);
      return { A, B, u, n, m, l, cut, inner: !!near && !near.outdoor, line: t ? [A, [lerp(A[0], B[0], t), lerp(A[1], B[1], t)], B] : [A, B] };
    }).filter((w) => w.l > 100);
    return { r, R, z, walls, a0: Math.min(...a), a1: Math.max(...a), c0: Math.min(...q.map(across)), c1: Math.max(...q.map(across)), max: eave + R.top };
  }
  /** Walls of the vault that stand behind the room, for this point of view. */
  _vaultUnits(v, units, { view, right, amb, cl }) {
    const g = this.g, H = this.H, T = THICK / 2; let mask = 0;
    v.walls.forEach((w, i) => {
      if (w.n[0] * view[0] + w.n[1] * view[1] > -0.12) return; mask |= 1 << i;
      const off = (p, d) => [p[0] + w.n[0] * d, p[1] + w.n[1] * d], ends = [off([w.A[0] - w.u[0] * T, w.A[1] - w.u[1] * T], 0), off([w.B[0] + w.u[0] * T, w.B[1] + w.u[1] * T], 0)], line = [ends[0], ...w.line.slice(1, -1), ends[1]];
      const side = Math.abs(w.n[0] * right[0] + w.n[1] * right[1]), shade = -(w.n[0] * right[0] + w.n[1] * right[1]) > 0 ? 0.82 - 0.2 * side : 0.82 - 0.1 * side;
      units.push({ p: [off(ends[0], -T), off(ends[1], -T), off(ends[1], T), off(ends[0], T)], z0: H, z1: v.max, at: w.m, grp: v.r.grp, draw: (P, lit) => {
        const m = amb + 0.12 + (lit - amb - 0.12) * 0.45, go = (q) => { q.forEach((p, j) => (j ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); }, up = (p, d) => { const q = off(p, d); return P(q[0], q[1], v.z(p)); }, lo = (p, d, z = H) => { const q = off(p, d); return P(q[0], q[1], z); };
        g.globalAlpha = (1 - cl) * (w.inner ? 0.5 : 1);
        for (const e of [[ends[0], -1], [ends[1], 1]]) if ((w.u[0] * view[0] + w.u[1] * view[1]) * e[1] > 0) { g.beginPath(); go([lo(e[0], -T), lo(e[0], T), up(e[0], T), up(e[0], -T)]); g.fillStyle = rgb(WALL, m * 0.7); g.fill(); }
        g.beginPath(); go([lo(ends[0], -T), ...line.map((p) => up(p, -T)), lo(ends[1], -T)]);
        for (const [a, b, h] of w.cut) if (h) { const at = (s) => [w.A[0] + w.u[0] * s, w.A[1] + w.u[1] * s]; go([lo(at(a), -T), lo(at(b), -T), lo(at(b), -T, H + h), lo(at(a), -T, H + h)]); }
        g.fillStyle = rgb(WALL, m * shade); g.fill("evenodd");
        for (let j = 0; j + 1 < line.length; j++) { g.beginPath(); go([up(line[j], -T), up(line[j + 1], -T), up(line[j + 1], T), up(line[j], T)]); g.fillStyle = rgb(WALL, m * 1.05); g.fill(); }
      } });
    });
    return mask;
  }
  /** The timber frame: ridge beam, purlin and rafters on the far side, so that the room stays in view. */
  _beams(v, P, { view, amb, cl, k }) {
    const g = this.g, { R, a0, a1, c0, c1 } = v, far = view[0] * R.v[0] + view[1] * R.v[1] > 0 ? -1 : 1, e = far < 0 ? c0 : c1, wood = (m) => rgb([176, 122, 76], (amb + 0.1) * m), pt = (a, c, d = 0) => { const p = R.at(a, c); return P(p[0], p[1], v.z(p) - d); };
    const beam = (a, b, w, m) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineCap = "butt"; g.strokeStyle = wood(m * 0.62); g.lineWidth = Math.max(1.6, w * k * 1.35); g.stroke(); g.strokeStyle = wood(m); g.lineWidth = Math.max(1.1, w * k * 0.8); g.stroke(); };
    // The room may sit on one side of the ridge only.
    const ridge = clamp(0, c0, c1), n = Math.max(2, Math.round((a1 - a0) / 1150)); if (Math.abs(e - ridge) < 200) return;
    g.save(); g.globalAlpha = 1 - cl; beam(pt(a0, (e + ridge) / 2, 130), pt(a1, (e + ridge) / 2, 130), 130, 0.86);
    for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); beam(pt(a, e), pt(a, ridge), 130, 0.98); }
    if (c0 <= 0 && c1 >= 0) beam(pt(a0, 0, 60), pt(a1, 0, 60), 210, 1.08); g.restore();
  }

  setHass(hass) { this.hass = hass; if (this.m) this.update(); }

  ease(key, target, ms = 700) {
    let s = this.e.get(key);
    if (!s) { this.e.set(key, (s = { v: target, to: target, ms })); return s.v; }
    if (s.to !== target) { s.from = s.v; s.to = target; s.t0 = performance.now(); s.ms = ms; }
    if (s.v !== s.to) {
      const f = clamp((performance.now() - s.t0) / s.ms, 0, 1), q = f * f * (3 - 2 * f);
      s.v = f >= 1 ? s.to : lerp(s.from, s.to, q); this.moving = true;
    }
    return s.v;
  }

  opening(o) {
    const st = this.S(o.sensor), v = String(st?.state ?? "").toLowerCase();
    if (!o.sensor) return "n";
    if (!st || v === "unavailable" || v === "unknown") return "u";
    if ((o.tilt && this.on(o.tilt)) || /tilt|oscill|kipp|bascul|inclin/.test(v)) return "t";
    return /^(on|open|opening|ouvert|ouverte|offen|true)$/.test(v) ? "o" : "c";
  }

  // ----------------------------------------------------------------- update
  /** Called on every state change: refreshes labels, then draws. */
  update() {
    const S = this.S, M = this.m, H = [], fmt = (id, d) => { const v = this.num(id); return v == null ? null : v.toFixed(d).replace(".", isFr() ? "," : "."); };
    const text = (id) => { const st = S(id); return st ? this.hass.formatEntityState?.(st) ?? st.state : ""; };
    const left = (o) => { const m = minutesOf(o.remaining, S); return m == null ? "" : m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`; };
    for (const r of M.rooms) {
      const h = this.heat === "h", t = h ? fmt(r.hum, 0) : fmt(r.temp, 1);
      r.elb.textContent = r.name || ""; if (t) el("", r.elb, "b").textContent = t + (h ? " %" : "°");
      r.elb.style.display = (r.name || t) && !r.void ? "" : "none";
    }
    let alarm = false;
    for (const o of this.items) {
      const seen = !o.show || !S(o.show) || !["off", "not_home", "unavailable"].includes(S(o.show).state);
      // Hidden objects stay reachable while editing.
      o.shown = seen || !!this.edit; o.active = seen && isActive(o, S);
      const st = S(o.entity || o.asleep), un = !!o.entity && (!st || st.state === "unavailable");
      if (o.def.lamp && st) { const a = st.attributes; o.effect = !!a.effect && !/^(off|none|solid)$/i.test(a.effect); o.bri = o.active ? 0.4 + 0.6 * ((a.brightness ?? 255) / 255) : o.bri || 1; const c = a.rgb_color || (a.color_temp_kelvin && kelvin(a.color_temp_kelvin)) || null; if (o.active || !o.lit) o.lit = o.def.tint || c || [255, 200, 130]; }
      if (o.def.fresh) o.value = un ? "" : text(o.entity);
      if (o.type === "washer") o.ph = phaseOf(o, S);
      if (o.type === "ac") o.heatMode = /heat/.test(`${st?.attributes.hvac_action || st?.state}`);
      if (o.progress) { const p = this.num(o.progress); o.prog = p == null ? null : clamp(p / 100, 0, 1); }
      if (o.type === "desk" && o.entity) { const v = this.num(o.entity), u = st?.attributes.unit_of_measurement, p = st?.attributes.current_position; o.level = p != null ? 640 + p * 6 : v ? clamp(u === "m" ? v * 1000 : u === "mm" ? v : v * 10, 550, 1350) : null; }
      o.done = !!st && /^(finish|finished|program_ended|complete|completed|end|done)$/.test(String(st.state).toLowerCase());
      if (o.def.alarm && o.active) { alarm = true; H.unshift(["mdi:alert", `${tr("alarm")} · ${o.room?.name || nm(o.def.n)}`, "r", o.entity]); }
      if (o.def.hud && o.active) { const l = left(o), p = o.prog != null ? `${Math.round(o.prog * 100)} %` : "", s = o.phase && S(o.phase) ? text(o.phase) : o.name || nm(o.def.n); H.push([o.icon || o.def.i, [s, p, l].filter(Boolean).join(" · "), "", o.entity]); }
      else if (o.def.hud && o.done) H.push([o.icon || o.def.i, `${o.name || nm(o.def.n)} : ${tr("done")}`, "y", o.entity]);
      if (o.eic) {
        const lamp = !!o.def.lamp, small = this.el.clientWidth < 600, near = this.focus && o.room?.id === this.focus;
        const vis = o.shown && !this.heat && (!this.air || o.def.alarm) && (this.edit || this.all || near || o.active || (lamp && !small && !this.stacked));
        o.eic.style.display = vis ? "" : "none"; o.eic.className = `o ic${o.active ? (o.def.alarm ? " al" : " on") : ""}${lamp ? " lamp" : ""}${un ? " of" : ""}`;
        o.eic.title = o.name || st?.attributes.friendly_name || nm(o.def.n);
      }
    }
    const win = { o: [], t: [] }, doors = [];
    for (const o of M.openings) { const s = (o.st = this.opening(o)); if (s !== "o" && s !== "t") continue; if (o.type === "window" || o.type === "french") win[s].push(o); else if (o.exterior || o.type === "garage") doors.push(o); }
    const where = (o) => o.name || o.inRoom?.name || o.outRoom?.name || "", one = (l, k1, kn, c, ic) => { if (l.length) H.push([ic, l.length > 1 ? `${l.length} ${tr(kn)}` : `${where(l[0])} : ${tr(k1)}`, c, l[0].sensor]); };
    if (doors.length) H.push(["mdi:door-open", doors.length > 1 ? `${doors.length} ${tr("doorsOpen")}` : `${doors[0].name || tr(doors[0].type)} : ${tr("doorOpen")}`, "w", doors[0].sensor]);
    one(win.o, "windowOpen", "windowsOpen", "w", "mdi:window-open-variant"); one(win.t, "windowTilt", "windowsTilt", "y", "mdi:window-open");
    // One light may be drawn several times; count entities, on every floor.
    const lights = new Set(this.plan.levels.flatMap((l) => l.items || []).filter((i) => CATALOG[i.type]?.lamp && i.entity?.startsWith("light.") && this.on(i.entity)).map((i) => i.entity)).size;
    H.push(["mdi:lightbulb", lights ? `${lights} ${tr(lights > 1 ? "lightsOn" : "lightOn")}` : tr("allOff"), ""]);
    const ppl = (this.plan.people || []).filter(S);
    if (ppl.length) { const at = ppl.filter((p) => S(p).state === "home").map((p) => S(p).attributes.friendly_name || p); H.unshift(["mdi:account", at.length ? (at.length > 1 ? at.slice(0, -1).join(", ") + ` ${tr("and")} ` : "") + at[at.length - 1] : tr("nobody"), ""]); }
    if (this.plan.roof) {
      const kw = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace(".", isFr() ? "," : ".")} kW` : `${Math.round(v)} W`), arr = this.plan.roof.solar || [];
      const W = arr.filter((q, i) => arr.findIndex((p) => p.power === q.power) === i).reduce((a, q) => a + this._watts(q), 0), days = [...new Set(arr.map((q) => q.today))].filter((q) => this.num(q) != null), day = days.reduce((a, q) => a + this.num(q) * (/^wh$/i.test(S(q).attributes.unit_of_measurement || "") ? 0.001 : 1), 0);
      if (arr.some((q) => S(q.power))) H.unshift(["mdi:solar-power-variant", `${tr("solar")} · ${kw(W)}`, W > 50 ? "y" : "", arr[0].power]);
      if (this.roof) { const e = this.roof.elb; e.textContent = tr("solar"); el("", e, "b").textContent = kw(W); if (days.length) el("", e, "span").textContent = `${day.toFixed(1).replace(".", isFr() ? "," : ".")} kWh ${tr("today")}`; e.style.display = arr.length ? "" : "none"; e.onclick = () => arr[0]?.power && this._info(arr[0].power); }
    }
    const w = S(this.plan.weather), sk = w && SKY[this.cond()];
    if (sk) { const ws = w.attributes.wind_speed; H.unshift([`mdi:${sk[2]}`, sk[isFr() ? 0 : 1] + (ws >= 20 ? ` · ${tr("wind")} ${Math.round(ws)} ${w.attributes.wind_speed_unit || "km/h"}` : ""), "", this.plan.weather]); }
    if (this.air) this._airNow(w, H);
    this.hud.textContent = "";
    for (const [ic, t, c, id] of H) { const b = el(c, this.hud, "button"); el("", b, "ha-icon").setAttribute("icon", ic); b.append(t); b.onclick = () => id && this._info(id); if (!id) b.style.cursor = "default"; }
    this.hud.style.right = (this.plan.levels.length > 1 || this.canShut) && this.el.clientWidth >= 600 ? "150px" : "";
    clearTimeout(this._fd); if (this.items.some((o) => (o.type === "feeder" || o.def.fresh) && o.active)) this._fd = setTimeout(() => !this.dead && this.update(), 20000);
    this.alarm = alarm; this._sheet(); this._legend(); this.kick();
  }

  /** Works out the path of the air again, only when an opening, a shutter or the wind has changed. */
  _airNow(w, H) {
    const wind = windOf(w), th = wind.from == null || !(wind.kmh > 1) ? null : (Math.round(wind.from / 5) * 5 - (this.plan.north || 0)) * (Math.PI / 180), dir = th == null ? null : [-Math.sin(th), Math.cos(th)];
    const shut = (o) => { const s = this.S(o.cover), p = s?.attributes.current_position; return !s || s.state === "unavailable" ? 1 : p != null ? p / 100 : +(s.state !== "closed"); }; let best = null, still = null;
    for (const f of this.floors) {
      const key = `${th}|${f.m.openings.map((o) => o.st + (o.cover ? shut(o).toFixed(1) : "")).join()}`;
      if (f.airKey !== key) { f.airKey = key; f.air = airPaths(f.m, dir, shut); }
      f.airRate = clamp(((wind.kmh || 0) * f.air.push) / 14, 0.35, 2.2); if (f.air.ways[0] && (!best || f.air.push > best.push)) best = { ...f.air.ways[0], push: f.air.push }; still ||= f.air.still[0];
    }
    const at = (o) => o.inRoom?.name || o.name || tr(o.type), v = best && wind.kmh * best.push;
    H.unshift(["mdi:weather-windy", best ? `${tr(v < 7 ? "airLow" : v < 20 ? "airMid" : "airHigh")} · ${at(best.from)} → ${at(best.to)}` : tr(still ? (dir ? "airOne" : "airNoWind") : "airNone"), best && v >= 7 ? "w" : "", this.plan.weather]);
  }

  _sheet() {
    const r = this.m.rooms.find((q) => q.id === this.focus);
    this.sh.style.display = r ? "block" : "none"; this.sh.textContent = "";
    if (!r) return;
    el("", this.sh, "h3").textContent = r.name || "";
    const box = el("", this.sh), add = (t, fn, on) => { const b = el(on ? "on" : "", box, "button"); b.textContent = t; b.onclick = fn; };
    const S = this.S, name = (id) => S(id)?.attributes.friendly_name || id, fmt = (id) => this.hass.formatEntityState?.(S(id)) ?? S(id).state;
    if (S(r.temp)) add(fmt(r.temp), () => this._info(r.temp)); if (S(r.hum)) add(`${fmt(r.hum)}`, () => this._info(r.hum));
    const seen = new Set(), fl = r.ufh && !r.outdoor && S(r.heater);
    if (fl) { const v = floorHeat(fl), d = r.heater.split(".")[0], t = fl.attributes.temperature; seen.add(r.heater); add(`${tr("ufh")} : ${tr(v > 0 ? "ufhOn" : v < 0 ? "ufhCool" : "ufhOff")}${d === "climate" && typeof t === "number" ? ` · ${String(t).replace(".", isFr() ? "," : ".")}°` : ""}`, () => this._info(r.heater), v); }
    for (const o of this.items) {
      const id = o.entity || o.asleep; if (o.room?.id !== r.id || !id || seen.has(id) || !S(id) || !o.shown) continue; seen.add(id);
      const d = id.split(".")[0], t = ["light", "switch", "input_boolean", "fan", "humidifier"].includes(d);
      add(t ? o.name || name(id) : `${o.name || nm(o.def.n)} : ${fmt(id)}`, () => (t ? this._toggle(id) : this._info(id)), o.active);
    }
    for (const o of this.m.openings) if (o.sensor && (o.inRoom?.id === r.id || o.outRoom?.id === r.id)) add(`${o.name || tr(o.type)} : ${tr({ o: "open", t: "tilt", c: "closed", u: "unknown" }[o.st])}`, () => this._info(o.sensor), o.st === "o" || o.st === "t");
    for (const id of new Set(this.m.openings.filter((o) => o.cover && (o.inRoom?.id === r.id || o.outRoom?.id === r.id)).map((o) => o.cover))) if (S(id)) add(`${name(id)} : ${fmt(id)}`, () => this._info(id));
    add(tr("close"), () => { this.focus = null; this.update(); });
  }
  _legend() {
    const m = this.heat; this.lg.style.display = m && !this.focus ? "block" : "none"; this.small = this.el.clientWidth < 600; this.el.classList.toggle("small", this.small); this.pad = 0; this._fit();
    if (!m) return;
    const a = SCALE[m], a0 = a[0][0], a1 = a[a.length - 1][0];
    this.lg.textContent = tr(m === "t" ? "temperature" : "humidity");
    el("", this.lg, "i").style.background = `linear-gradient(90deg,${a.map((q) => `rgb(${q.slice(1).join()}) ${Math.round(((q[0] - a0) / (a1 - a0)) * 100)}%`).join()})`;
    const p = el("", this.lg, "p"); for (const t of m === "t" ? [`16° ${tr("cold")}`, "21°", `26° ${tr("hot")}`] : [`30 % ${tr("dry")}`, "52 %", `75 % ${tr("humid")}`]) el("", p, "span").textContent = t;
    this.lg.style.top = this.small ? `${Math.max(this.hud.offsetTop + this.hud.offsetHeight, this.lvEl.childElementCount ? this.lvEl.offsetTop + this.lvEl.offsetHeight : 0) + 8}px` : "";
    if (this.small && !this.focus) this.pad = Math.max(0, this.lg.offsetTop + this.lg.offsetHeight - 60);
  }

  /** Short cards, or a phone showing the heat scale: floor names go in a row, then the tools take two columns if they still don't fit. */
  _fit() {
    const h = this.el.clientHeight, C = this.el.classList, key = `${this.el.clientWidth}|${h}|${this.small}|${this.lvEl.childElementCount}|${!!this.heat}`; if (!h || key === this._fitKey) return;
    this._fitKey = key; C.remove("tight", "low");
    const over = () => this.lvEl.offsetTop + this.lvEl.offsetHeight + 8 > this.ct.offsetTop || this.ct.offsetTop < 8;
    if (this.lvEl.childElementCount && ((this.small && this.heat) || over())) C.add("tight"); if (over()) C.add("low");
  }

  /** What an array of panels gives right now, in watts. */
  _watts(q) { const st = this.S(q.power), v = parseFloat(st?.state); return isNaN(v) ? 0 : Math.max(0, /^kw$/i.test(st.attributes.unit_of_measurement || "") ? v * 1000 : v); }

  // ---------------------------------------------------------------- actions
  _info(id) { this.el.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } })); }
  _toggle(id) { this.hass.callService("homeassistant", "toggle", { entity_id: id }); }
  _tap(o) { const id = o.entity || o.asleep || o.power, d = id.split(".")[0]; ["light", "input_boolean"].includes(d) || (d === "switch" && (o.def.lamp || o.type === "plug")) ? this._toggle(id) : this._info(id); }

  _controls() {
    const add = (icon, key, fn) => { const b = el("", this.ct, "button"); b.title = tr(key); b.setAttribute("aria-label", tr(key)); const i = el("", b, "ha-icon"); i.setAttribute("icon", icon); b.onclick = () => fn(b, i); return b; };
    this.homeEl = add("mdi:image-filter-center-focus", "recenter", () => { this._center(); this.kick(); }); this.homeEl.style.display = "none";
    add("mdi:rotate-3d-variant", "spin", (b) => { this.spin = !this.spin; b.className = this.spin ? "on" : ""; this.kick(); });
    add("mdi:floor-plan", "top", (b) => { const t = this.pitch > 1.4; this._move = null; this.pitch = t ? this.tilt : 1.57; this.yaw = t ? null : 0; b.className = t ? "" : "on"; this.kick(); });
    add("mdi:thermometer", "heat", (b, i) => { this.heat = !this.heat ? "t" : this.heat === "t" ? "h" : null; b.className = this.heat ? "on" : ""; i.setAttribute("icon", this.heat === "h" ? "mdi:water-percent" : "mdi:thermometer"); this.update(); });
    add("mdi:weather-windy", "air", (b) => { this.air = !this.air; b.className = this.air ? "on" : ""; this.update(); });
    add("mdi:eye-outline", "icons", (b) => { this.all = !this.all; b.className = this.all ? "on" : ""; this.update(); });
    const p = add(this.still ? "mdi:play" : "mdi:pause", "pause", (b, i) => { this.still = !this.still; b.className = this.still ? "on" : ""; i.setAttribute("icon", this.still ? "mdi:play" : "mdi:pause"); this.el.classList.toggle("still", this.still); this.kick(); });
    p.className = this.still ? "on" : ""; this.el.classList.toggle("still", this.still);
    add("mdi:plus", "zoomIn", () => { this.zoom = Math.min(5, this.zoom * 1.25); this.kick(); });
    add("mdi:minus", "zoomOut", () => { this.zoom = Math.max(0.5, this.zoom / 1.25); this.kick(); });
  }
  /** Slide the view by some pixels. What stands in the middle is also what the view turns around. */
  _slide(dx, dy) { const { k, c, s, sp, max } = this._cam || {}; if (!k) return; const A = -dx / k, B = -dy / (k * sp), x = this.pan[0] + A * c - B * s, y = this.pan[1] + A * s + B * c, f = Math.min(1, max / (Math.hypot(x, y) || 1)); this.pan = [x * f, y * f]; }
  /** Zoom on a point of the screen, which stays in place. */
  _zoomAt(f, x, y) { const was = this.zoom, C = this._cam; this.zoom = clamp(was * f, 0.5, 5); if (C) { const q = 1 - this.zoom / was; this._slide((x - C.cx) * q * (was / this.zoom), (y - C.cy) * q * (was / this.zoom)); C.k *= this.zoom / was; } }
  /** With floors pulled apart, the view turns around the floor in the middle of the screen, not around the gap between two floors. */
  _hang() {
    const C = this._cam; if (!C || !this.stacked || this.shut || this.focus || (!this.pan[0] && !this.pan[1] && this.zoom === 1)) return; let best = null;
    for (const f of this.floors) { const p = f.unP(C.cx, C.cy), b = f.m.box, d = Math.hypot(p[0] - clamp(p[0], b.x0, b.x1), p[1] - clamp(p[1], b.y0, b.y1)); if (!best || d <= best.d) best = { f, p, d }; }
    this.pan = [this.pan[0] + best.p[0] - C.ox, this.pan[1] + best.p[1] - C.oy]; this._floorAt = best.f.i; C.ox = best.p[0]; C.oy = best.p[1];
  }
  /** Back to the whole view, gently. */
  _center(zoom = true) { const C = this._cam; if (this._floorAt != null && C) { const B = (C.mid - C.mid0) / -C.sp; this.pan = [this.pan[0] - B * C.s, this.pan[1] + B * C.c]; this._floorAt = null; } const go = (k, f) => { const e = this.e.get(k); if (e) { e.v = f(e.v); e.to = NaN; } }; go("ox", (v) => v + this.pan[0]); go("oy", (v) => v + this.pan[1]); this.pan = [0, 0]; if (zoom) { go("k", (v) => v * this.zoom); this.zoom = 1; } }
  _pointer() {
    const pt = new Map(); let mv = 0, pd = 0, pm = null, slide = false;
    const at = (e) => { const r = this.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const under = (e) => { const p = e.composedPath(); return this.items?.find((o) => o.eic && p.includes(o.eic)) || (this.m?.rooms.some((r) => p.includes(r.elb)) ? null : this.hitItem(...at(e))); };
    const hold = (o) => { if (!o || !this.onHold) return; clearTimeout(this._hold); mv = 99; pt.clear(); this.onHold(o.id); };
    let down = null, tapped = null;
    this.el.addEventListener("pointerdown", (e) => {
      mv = 0; pd = 0; pm = null; down = tapped = null; clearTimeout(this._hold);
      const path = e.composedPath(); if (path.some((n) => n === this.ct || n === this.sh || n === this.lvEl || n === this.hud)) return;
      pt.set(e.pointerId, [e.clientX, e.clientY]); slide = pt.size === 1 && (e.button === 1 || (!e.button && e.shiftKey)); if (slide) { this.el.style.cursor = "grabbing"; return; } if (pt.size === 2) { const [a, b] = [...pt.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); pm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } if (pt.size > 1 || e.button) return; this._hang();
      if (this.edit) { if (!this.m.rooms.some((r) => path.includes(r.elb))) { const o = under(e); down = { at: at(e), id: o?.id, grab: !!o && o.id === this.sel }; } }
      else if (this.onHold) { const o = under(e); if (o) this._hold = setTimeout(() => mv <= 6 && hold(o), 550); }
    });
    this.el.addEventListener("contextmenu", (e) => { if (!this.edit && !this.onHold) return; e.preventDefault(); if (!this.edit) hold(under(e)); });
    this._mv = (e) => {
      const p = pt.get(e.pointerId); if (!p) return;
      if (e.pointerType === "mouse" && !e.buttons) { pt.delete(e.pointerId); return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); mv += Math.abs(dx) + Math.abs(dy);
      if (mv > 6) clearTimeout(this._hold);
      if (pt.size === 1 && down?.grab) { if (mv > 6) { const a = this.unP(...down.at), b = this.unP(...at(e)); if (!down.on) { down.on = 1; this.edit.grab(); } this.edit.move(b[0] - a[0], b[1] - a[1]); } return; }
      if (pt.size === 2) { const a = [...pt.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; if (pd) { const b = this.el.getBoundingClientRect(); this._slide(m[0] - pm[0], m[1] - pm[1]); this._zoomAt(d / pd, m[0] - b.left, m[1] - b.top); } pd = d; pm = m; }
      else if (slide) { if (mv > 3) this._slide(dx, dy); }
      else if (mv > 6) { this._move = null; this.yaw += dx * 0.007; this.pitch = clamp(this.pitch + dy * 0.005, 0.4, 1.57); } else return;
      this.kick();
    };
    this._up = (e) => { clearTimeout(this._hold); if (!pt.delete(e.pointerId)) return; pd = 0; pm = null; if (slide) { slide = false; this.el.style.cursor = ""; } const d = down; down = null; if (!d || !this.edit) return; if (d.on) this.edit.drop(); else if (e.type === "pointerup" && mv <= 6) tapped = d; };
    window.addEventListener("pointermove", this._mv); ["pointerup", "pointercancel"].forEach((n) => window.addEventListener(n, this._up));
    this.el.addEventListener("click", (e) => { if (mv > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
    // On the click, not before: the panel that opens must not receive it.
    this.el.addEventListener("click", () => { const d = tapped; tapped = null; if (d && this.edit) this.edit.tap(this.unP(...d.at), d.id); });
    this.el.addEventListener("wheel", (e) => { if (e.composedPath().includes(this.sh)) return; e.preventDefault(); this._zoomAt(e.deltaY < 0 ? 1.08 : 0.93, ...at(e)); this.kick(); }, { passive: false });
    // The wheel button must not start the scrolling of the page.
    this.el.addEventListener("mousedown", (e) => { if (e.button === 1) e.preventDefault(); });
  }

  /** How far an object is raised by what carries it. */
  _lift(o) { const s = o.under; return s ? this._lift(s) + topOf(s, o, { level: s.lvl }) - o.base : 0; }
  /** Outline of an object on screen: the hull of its box. */
  _hulls(o) { return o.def.blocks ? o.def.blocks(o).map((b) => this._hull(o, b.map((q) => o.F(...q)))) : [this._hull(o)]; }
  _hull(o, foot = o.foot) {
    if (!o.zr) { const p = o.def.parts?.({ ...o, on: 0 }), h = o.h || 60; o.zr = p?.length ? [Math.min(...p.map((q) => q.z0)), Math.max(...p.map((q) => q.z1))] : o.def.flat || !o.def.lamp ? [0, o.def.flat ? 5 : h] : o.type === "led_strip" ? [Math.max(0, (o.h || 40) - 60), (o.h || 40) + 40] : [o.def.z - 130, o.def.z + 30]; }
    const pts = foot.flatMap((q) => o.zr.map((z) => o.fl.P(q[0], q[1], z + (o.lift || 0)))).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    return [...half(pts), ...half(pts.slice().reverse())];
  }
  /** The object under a point of the screen; the smallest one wins, rugs come last. */
  hitItem(x, y) {
    if (!this.P) return null;
    // From the top floor down: what a floor hides cannot be touched.
    for (const f of [...this.floors].reverse()) {
      if (f.gone) continue; const o = this._hitOn(f, x, y); if (o) return o;
      if (this.floors.length > 1) { const p = f.unP(x, y); if (f.m.rooms.some((r) => !r.void && inside(p, r.poly))) return null; }
    }
    return null;
  }
  _hitOn(f, x, y) {
    let best = null;
    for (const o of f.items) {
      if (!o.shown) continue;
      const all = this._hulls(o), h = all.flat(), xs = h.map((p) => p[0]), ys = h.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), near = Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2) < 14;
      if (!near && !all.some((q) => q.length > 2 && inside([x, y], q))) continue;
      const a = (x1 - x0) * (y1 - y0) + (o.def.flat ? 1e9 : 0) - (o.id === this.sel ? 1e10 : 0); if (!best || a < best.a) best = { o, a };
    }
    return best?.o || null;
  }

  // ------------------------------------------------------------------- loop
  /** Draw soon; keep going only while something really moves. */
  kick() { if (!this.raf && !this.dead) this.raf = requestAnimationFrame((t) => this._frame(t)); }
  _frame(now) {
    this.raf = 0;
    if (this.dead || document.hidden || this.seen === false || !this.el.isConnected || !this.m || !this.hass) return;
    const quick = this.moving || this.spin, gap = quick ? 0 : 42;
    if (this.last && now - this.last < gap) { this.raf = requestAnimationFrame((t) => this._frame(t)); return; }
    const dt = Math.min(100, now - (this.last || now)); this.last = now;
    if (!this.still) this.clock = (this.clock || 0) + dt / 1000;
    if (this.spin && !this.still) this.yaw += dt * 0.00035;
    this.moving = false; this.draw();
    if (this.moving || (!this.still && (this.spin || this.busy))) this.raf = requestAnimationFrame((t) => this._frame(t));
  }

  _sky(day, cond) {
    const key = cond ? cond + (day > 0.4 ? "j" : "n") : ""; if (this.wk === key) return; this.wk = key;
    const w = SKY[cond]; if (!w) { this.wx.innerHTML = ""; return; }
    const j = day > 0.4, f = w[5], col = j ? (w[3] > 0.6 ? "236,240,245" : "255,255,255") : "120,130,160"; let t = "";
    if (!j && w[3] < 0.5) t += '<i class="m"></i>';
    for (let i = 0; i < w[4]; i++) t += `<i class="c" style="left:${((i * 37) % 100) - 8}%;top:${((i * 23) % 34) - 7}%;width:${210 + ((i * 53) % 170)}px;height:${56 + ((i * 19) % 40)}px;background:rgba(${col},${j ? 0.75 : 0.35});animation-delay:-${i * 13}s"></i>`;
    if (f.includes("f")) t += '<i class="f"></i>'; if (/p/i.test(f)) t += `<i class="p rn" style="animation-duration:${f.includes("P") ? 0.45 : 0.7}s"></i>`;
    if (f.includes("n")) t += '<i class="p sw" style="animation-duration:9s"></i>'; if (f.includes("z")) t += '<i class="z"></i>';
    this.wx.innerHTML = t; const r = this.wx.querySelector(".rn"), s = this.wx.querySelector(".sw"); if (r) r.style.backgroundImage = tile(1, f.includes("P") ? 34 : 17); if (s) s.style.backgroundImage = tile(0, 20);
  }

  // ------------------------------------------------------------------- draw
  draw() {
    const { g, cv, m: M, S, H, floors: FL } = this, N = FL.length, w = this.el.clientWidth, h = this.el.clientHeight, T = this.clock || 0;
    if (!w || !h) return;
    const dp = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dp) || cv.height !== Math.round(h * dp)) { cv.width = Math.round(w * dp); cv.height = Math.round(h * dp); }
    this.busy = false;
    const foc = M.rooms.find((r) => r.id === this.focus), b = foc ? foc.b : M.box;
    if (this.yaw == null && this.roof) {
      // Start on the side of the panels.
      const q = this.roof.arrays[0], n = this.roof.v; this.yaw = this.plan.roof.yaw ?? (q ? [-0.62, 0.62, Math.PI - 0.62, Math.PI + 0.62].find((a) => (n[1] * Math.cos(a) - n[0] * Math.sin(a)) * q.side > 0.5) : null) ?? null;
    }
    if (this.yaw == null && FL[0].vaults.length && this.plan.roof?.yaw != null) this.yaw = this.plan.roof.yaw;
    if (this.yaw == null) { const bw = M.box.x1 - M.box.x0, bh = M.box.y1 - M.box.y0; const turn = w < 600 ? [0.16, -1.41] : N > 1 ? [0.6, -0.95] : [0.35, -1.2];
      // Stacked floors need height: keep the angle that shows them larger.
      const fit = (a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), q = (s * bw + c * bh) * Math.sin(this.pitch); return Math.min(w / (c * bw + s * bh), (h - 90) / (N * (q + 1500 * Math.cos(this.pitch)))); };
      this.yaw = N > 1 ? (fit(turn[0]) >= fit(turn[1]) ? turn[0] : turn[1]) : bw > bh === w > h ? turn[0] : turn[1]; }
    // The view tips over while the house opens or closes.
    const cl = this.ease("cl", this.shut ? 1 : 0, 1500), M2 = this._move; if (M2) { this.pitch = lerp(M2[0], M2[1], this.shut ? cl : 1 - cl); if (cl === (this.shut ? 1 : 0)) { this.pitch = M2[1]; this._move = null; } }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
    const bw = b.x1 - b.x0 + 500, bh = b.y1 - b.y0 + 500, ew = Math.abs(c) * bw + Math.abs(s) * bh, eh = (Math.abs(s) * bw + Math.abs(c) * bh) * sp + (H + 450) * cp + this._extra(foc) * cp;
    // Floors are pulled apart on the screen, so that none hides the one below, from any angle.
    const X = this.roof ? FL[N - 1].m.box : M.box, deep = (Math.abs(s) * (X.x1 - X.x0) + Math.abs(c) * (X.y1 - X.y0)) * sp;
    const gap = N > 1 ? (deep + (H + 450) * cp) * (0.72 + 0.36 * sp ** 4) : 0;
    // Closing the house: floors come together, walls grow to their full height, the roof lands on top.
    const R = this.roof, wallH = lerp(H, FULL, cl), place = (q) => { const o = FL.map((f) => f.i * lerp(gap, (FULL + SLAB) * cp, q)), last = o[N - 1]; o.roof = last + lerp(R ? (H + 450) * cp + 0.5 * deep : 0, FULL * cp, q); o.top = R ? o.roof + (R.top + 500) * cp - (H + 450) * cp : last; return o; };
    const off = place(cl), goal = M2 ? off : place(this.shut ? 1 : 0);
    this.lay.style.opacity = 1 - cl; this.lay.style.visibility = cl > 0.98 ? "hidden" : "";
    // On a phone, the room sheet must not hide the room it describes.
    const low = this.small && foc ? this.sh.offsetHeight + 12 : 0, k0 = Math.min((w * 0.94) / ew, (h - 90 - (this.pad || 0) - low) / (eh + (foc ? 0 : goal.top))) * (foc ? (foc.tall ? 0.95 : 0.72) : 1);
    // Another room or floor starts from its own centre again.
    const place0 = `${this.focus}|${this.shut || this.stack || this.levelIx}`; if (this._at !== place0) { if (this._at !== undefined) this._center(false); this._at = place0; }
    const ox = this.ease("ox", (b.x0 + b.x1) / 2, 600) + this.pan[0], oy = this.ease("oy", (b.y0 + b.y1) / 2, 600) + this.pan[1], k = (M2 ? k0 : this.ease("k", k0, 600)) * this.zoom; if (M2) this.e.set("k", { v: k0, to: k0 });
    const cx = w / 2, cy = h / 2 + 20 + (this.pad || 0) / 2 - this.ease("low", low / 2, 600), view = [-s, c], right = [c, s]; this._cam = { k, c, s, sp, cx, cy, max: Math.hypot(bw, bh) / 2 + goal.top / 2 / sp };
    const off0 = this.pan[0] || this.pan[1] || this.zoom !== 1 ? "" : "none"; if (this.homeEl.style.display !== off0) { this.homeEl.style.display = off0; this._fitKey = null; this._fit(); }
    // Looking at a room lifts the floors above it out of the way.
    if (foc) this._fi = foc.fl.i; const mid0 = lerp(off.top / 2, off[Math.min(this._fi || 0, N - 1)], this.ease("mid", foc ? 1 : 0, 600)), mid = !foc && off[this._floorAt] != null ? off[this._floorAt] : mid0; Object.assign(this._cam, { ox, oy, mid, mid0 });
    for (const f of FL) {
      const up = this.ease(`up${f.i}`, foc && f.i > foc.fl.i ? 1 : 0, 600), dy = (f.dy = (mid - off[f.i]) * k - up * h * 1.6); f.gone = up === 1; f.up = up;
      f.P = (x, y, z) => { const X = x - ox, Y = y - oy; return [cx + (X * c + Y * s) * k, cy + dy + ((Y * c - X * s) * sp - z * cp) * k]; };
      f.unP = (px, py) => { const A = (px - cx) / k, B = (py - cy - dy) / (k * sp); return [ox + A * c - B * s, oy + A * s + B * c]; };
    }
    this.P = FL[0].P; this.unP = FL[0].unP;

    // Sky and sun
    const sun = S("sun.sun")?.attributes || {}, el0 = sun.elevation ?? 25, cond = this.cond(), W = SKY[cond], grey = W ? W[3] : 0, day = clamp((el0 + 6) / 16, 0, 1);
    const mix = (a, e, q) => `rgb(${a.map((v, i) => { const n = v + (e[i] - v) * day, y = lerp(q[0], q[1], day); return Math.round(n + (y - n) * grey * 0.6); }).join()})`;
    this.el.style.background = `linear-gradient(${mix([20, 28, 56], [122, 164, 205], [34, 150])},${mix([58, 62, 98], [214, 222, 224], [62, 205])})`;
    this._sky(day, cond);
    const th = (((sun.azimuth ?? 180) - (this.plan.north || 0)) * Math.PI) / 180, sd = [-Math.sin(th), Math.cos(th)], bright = el0 > 0 ? Math.max(0, 1 - grey * 1.1) * Math.min(1, 0.35 + el0 / 12) : 0;
    if (el0 > -1) {
      const u = -(sd[0] * c + sd[1] * s), v = -(sd[0] * s - sd[1] * c), lo = clamp(el0 / 14, 0, 1), big = !this.small, sx = cx + u * w * (big ? 0.43 : 0.4), sy = clamp(cy - v * h * 0.4 - Math.sin((el0 * Math.PI) / 180) * h * 0.14, big ? 70 : 130, lerp(h - 60, h * 0.3, cl)), G = Math.round(150 + 94 * lo), B = Math.round(70 + 130 * lo);
      Object.assign(this.sunEl.style, { display: "block", opacity: (1 - 0.72 * grey).toFixed(2), transform: `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${big ? 1 : 0.72})`, background: `radial-gradient(circle,rgba(255,${G},${B},1) 0 17%,rgba(255,${Math.round(130 + 96 * lo)},${Math.round(60 + 80 * lo)},.45) 30%,transparent 68%)` });
    } else this.sunEl.style.display = "none";

    g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h);
    const V = { w, h, T, dp, foc, c, s, sp, cx, cy, ox, oy, k, view, right, sd, bright, el0, cl, wallH, amb: (0.62 + 0.26 * day) * (1 - 0.08 * grey) };
    FL.forEach((f, i) => { this._floor(f, V); if (FL[i + 1] && !f.gone) this._shafts(f, FL[i + 1], cl); });
    if (R) this._roof(R, V, { dy: (mid - off.roof) * k, cp, day, cond, foc });
  }

  /** The roof, its panels and the current that comes down to the battery. */
  _roof(R, { w, h, T, dp, c, s, sp, cx, cy, ox, oy, k, view, sd, bright, el0, amb, cl }, { dy, cp, day, cond, foc }) {
    const g = this.g, up = this.ease("upr", foc ? 1 : 0, 600), Y = cy + dy - up * h * 1.6; R.elb.style.display = up > 0.5 || this.heat || !R.arrays.length ? "none" : ""; if (up === 1) return;
    const P = (x, y, z) => { const X = x - ox, y0 = y - oy; return [cx + (X * c + y0 * s) * k, Y + ((y0 * c - X * s) * sp - z * cp) * k]; }, er = (Math.max(0, el0) * Math.PI) / 180;
    const power = (q) => this.ease(`pv${R.arrays.indexOf(q)}`, clamp(this._watts(q) / R.arrays.reduce((a, p) => a + (p.power === q.power ? p.peak : 0), 0), 0, 1), 1200);
    g.setTransform(dp, 0, 0, dp, 0, 0); g.save();
    const F = this.floors[0], bat = this.plan.levels[0] === F.level && F.items.find((o) => o.type === "battery" && o.shown), q0 = R.arrays[0];
    const cur = () => {
      if (!bat || !q0 || this.heat) return;
      // Straight down from the edge of the roof, above the battery.
      const a = P(bat.x, bat.y, -R.over * Math.tan(R.tilt) - 190), b = F.P(bat.x, bat.y, 1300), pw = R.arrays.reduce((m, q) => Math.max(m, power(q)), 0);
      g.save(); g.globalAlpha = 1 - up; drawFlow(g, a, b, pw, T, k); g.restore();
    };
    const facing = bat && view[0] * bat.F(0, 1)[0] + view[1] * bat.F(0, 1)[1] - view[0] * bat.x - view[1] * bat.y > 0; if (facing) cur();
    drawRoof(R, { g, P, view, sp, cp, T, k, amb, bright, night: 1 - day, sun: [-sd[0] * Math.cos(er), -sd[1] * Math.cos(er), Math.sin(er)], snow: /snow/.test(cond || ""), power, busy: () => { this.busy = true; } });
    g.restore();
    // Beside the roof when there is room, above it on a phone.
    const e = [-1, 1].map((m) => P(...R.at(m * (R.L + R.over), (q0?.side || 1) * R.W * 0.6), R.top * 0.4)).sort((a, b) => a[0] - b[0])[0], q = this.small ? P(...R.at(0, 0), R.top) : e;
    R.elb.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(${this.small ? "-50%,-125%" : "-108%,-50%"}) scale(${this.small ? 0.85 : 1})`;
  }

  /** Dashed lines from a staircase to its hole in the floor above. */
  _shafts(f, up, cl) {
    const g = this.g; if (up.up === 1 || cl > 0.99) return;
    for (const h of up.holes) {
      const o = f.items.find((q) => q.id === h.id); if (!o?.shown) continue;
      const a = o.foot.map((q) => f.P(q[0], q[1], STAIR_RISE)), b = o.foot.map((q) => up.P(q[0], q[1], 0)); g.save(); g.globalAlpha = (1 - cl) * (1 - up.up) * clamp((1.5 - this.pitch) * 5, 0, 1);
      a.forEach((p, i) => { const j = (i + 1) % 4; g.beginPath(); [p, a[j], b[j], b[i]].forEach((q, n) => (n ? g.lineTo(...q) : g.moveTo(...q))); g.fillStyle = "rgba(255,255,255,.04)"; g.fill(); });
      g.setLineDash([5, 5]); g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.75)"; g.beginPath(); a.forEach((p, i) => { g.moveTo(...p); g.lineTo(...b[i]); }); g.stroke(); g.restore();
    }
  }

  _floor(f, { w, h, T, dp, foc, c, s, sp, cx, cy, ox, oy, k, view, right, sd, bright, el0, amb, cl, wallH }) {
    const { g, S, H } = this, { m: M, items, P } = f;
    const floor = () => g.setTransform(dp * k * c, -dp * k * s * sp, dp * k * s, dp * k * c * sp, dp * (cx - (ox * c + oy * s) * k), dp * (cy + f.dy + (ox * s - oy * c) * sp * k));
    const path = (p) => { p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); };
    const clipTo = (fn) => { g.beginPath(); M.rooms.filter((r) => !r.void && fn(r)).forEach((r) => path(r.poly)); g.clip(); };
    const heat = this.heat;

    // Eased activity of every object
    for (const o of items) {
      o.v1 = this.ease(`i${o.id}`, o.active ? 1 : 0, o.def.lamp ? 600 : 900);
      if (o.occupied) o.occ = this.ease(`c${o.id}`, this.on(o.occupied) ? 1 : 0, 900);
      if (o.type === "desk") o.lvl = o.level ? this.ease(`l${o.id}`, o.level, 1500) : null;
      if (o.shown && o.def.fx && !heat && (o.def.always || ((o.v1 > 0 || o.occ > 0) && (!o.def.lamp || o.effect || o.type === "tree" || o.type === "candle")))) this.busy = true;
    }
    for (const o of items) o.lift = this._lift(o);
    const lampOn = f.lamps.filter((o) => o.shown && o.v1 > 0.005 && !heat);
    const lit = (o, x, y) => { const key = `${Math.round(x)},${Math.round(y)}`; let v = o.seen.get(key); if (v === undefined) { if (o.seen.size > 3000) o.seen.clear(); o.seen.set(key, (v = sees(o.from, [x, y], f.stop, THICK + 70))); } return v; };
    const lum = (x, y, grp) => { let v = amb; for (const l of lampOn) { if (l.grp !== grp) continue; const d = Math.hypot(x - l.x, y - l.y) / l.def.lamp; if (d < 1 && lit(l, x, y)) v += 0.5 * (1 - d) * l.v1 * l.bri; } for (const o of glows) if (o.grp === grp) { const d = Math.hypot(x - o.src[0], y - o.src[1]) / 3600; if (d < 1 && lit(o, x, y)) v += 0.28 * (1 - d) * o.v1; } return Math.min(1.08, v + 0.12); };
    const glows = items.filter((o) => o.def.glow && o.shown && o.v1 > 0.005 && !heat);

    if (f.gone) return this._labels(f, foc);
    // Shadow under the building
    floor(); g.save(); if (f.i) g.globalAlpha = 0.55 * (1 - cl); if (bright > 0) g.translate(sd[0] * 560, sd[1] * 560); else g.translate(s * 380, c * 380);
    g.beginPath(); M.rooms.forEach((r) => r.void || path(this._out(r))); g.fillStyle = `rgba(0,0,0,${0.24 + 0.14 * bright})`; g.fill("nonzero"); g.restore();

    // Edge of the slab, when floors are pulled apart
    if ((this.floors.length > 1 || this.roof) && !(f.i && cl > 0.5)) {
      g.setTransform(dp, 0, 0, dp, 0, 0);
      for (const r of M.rooms) { if (r.void) continue; const q = this._out(r); q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = dist(a, b) || 1, n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; if (n[0] * view[0] + n[1] * view[1] <= 0) return; g.beginPath(); path([P(...a, 0), P(...b, 0), P(...b, -SLAB), P(...a, -SLAB)]); g.fillStyle = g.strokeStyle = rgb([176, 172, 166], amb * (0.9 - 0.25 * Math.abs(n[0] * right[0] + n[1] * right[1]))); g.lineWidth = 0.6; g.fill(); g.stroke(); }); }
      floor();
    }

    // Floors
    const F0 = (r) => FLOORS[r.floor] || (r.outdoor ? FLOORS.concrete : FLOORS.wood);
    for (const r of M.rooms) {
      if (r.void) continue; const { x0, y0, x1, y1 } = r.b, f = r.floor || (r.outdoor ? "concrete" : "wood");
      g.save(); g.beginPath(); path(r.poly); g.fillStyle = F0(r); g.fill(); g.clip(); g.lineWidth = 14; g.strokeStyle = "rgba(40,20,5,.2)"; g.beginPath();
      if (f === "wood" || f === "deck") { if (x1 - x0 > y1 - y0) for (let y = y0; y < y1; y += 190) { g.moveTo(x0, y); g.lineTo(x1, y); } else for (let x = x0; x < x1; x += 190) { g.moveTo(x, y0); g.lineTo(x, y1); } }
      else if (f === "tiles" || f === "concrete") { const q = f === "tiles" ? 450 : 900; for (let x = x0; x < x1; x += q) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y < y1; y += q) { g.moveTo(x0, y); g.lineTo(x1, y); } }
      else if (f === "grass") { g.strokeStyle = "rgba(30,60,20,.28)"; for (let i = 0; i < 260; i++) { const x = x0 + ((i * 7919) % 997) / 997 * (x1 - x0), y = y0 + ((i * 6101) % 991) / 991 * (y1 - y0); g.moveTo(x, y); g.lineTo(x + 25, y - 70); } }
      g.stroke(); g.fillStyle = `rgba(8,12,34,${1 - amb})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (heat) { const src = r[heat === "t" ? "temp" : "hum"] ? r : M.rooms.find((q) => q.grp === r.grp && q[heat === "t" ? "temp" : "hum"]), hv = src && this.num(src[heat === "t" ? "temp" : "hum"]); g.fillStyle = hv == null ? "rgba(70,76,90,.72)" : `rgba(${heatColor(heat, hv).join()},.8)`; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
      if (r.ufh && !r.outdoor && !heat) { const v = this.ease(`u${r.id}`, floorHeat(this.S(r.heater)), 1600); if (Math.abs(v) > 0.01) this.busy = true; drawCoil(g, r, v, T, !!this.edit); }
      const mo = r.motion && this.on(r.motion) && !heat, mv = r.motion ? this.ease(`m${r.id}`, mo ? 1 : 0, 900) : 0;
      if (mv > 0.01) { this.busy = true; for (let i = 0; i < 3; i++) { const f2 = (T * 0.4 + i / 3) % 1; g.beginPath(); g.arc(r.at[0], r.at[1], 150 + f2 * 1700, 0, 6.3); g.strokeStyle = `rgba(255,220,130,${0.6 * (1 - f2) * mv})`; g.lineWidth = 45; g.stroke(); } }
      if (this.focus === r.id || this.selRoom === r.id) { g.strokeStyle = "#8fb2ff"; g.lineWidth = 110; g.beginPath(); path(r.poly); g.stroke(); }
      g.restore();
    }

    // Sunlight through the windows, with the true height and direction
    if (bright > 0 && !heat) {
      const tn = Math.tan((Math.max(el0, 2) * Math.PI) / 180), w1 = Math.min(1, el0 / 25);
      const beam = (p, q, n, z0, z1, depth, fn) => {
        const ic = sd[0] * n[0] + sd[1] * n[1]; if (ic < 0.05) return;
        const zt = depth ? Math.min(z1, 2500 - (depth / ic) * tn) : z1; if (zt <= z0) return;
        // Each strip of light stops at the first wall. Outside, the walls the sun passes over put the foot of the window in the shade.
        const from = (a, d) => [a[0] + sd[0] * d, a[1] + sd[1] * d], back = [-sd[0], -sd[1]], spots = [];
        for (const o of strips(p, q, back, f.stop, (FULL - z0) / tn)) for (const i of strips(o.a, o.b, sd, f.stop, zt / tn)) {
          const edge = (a, d) => { const t = dist(o.a, a) / dist(o.a, o.b), d0 = FULL / tn - lerp(o.da, o.db, t); return [d0, Math.max(d0, d)]; }, [a0, a1] = edge(i.a, i.da), [b0, b1] = edge(i.b, i.db);
          if (a1 > a0 || b1 > b0) spots.push([from(i.a, a0), from(i.b, b0), from(i.b, b1), from(i.a, a1)]);
        }
        if (!spots.length) return;
        g.save(); clipTo(fn); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(255,${Math.round(176 + 50 * w1)},${Math.round(96 + 92 * w1)},${bright * (0.2 + 0.22 * Math.min(1, ic * 1.5))})`;
        g.beginPath(); spots.forEach(path); g.fill(); g.restore();
      };
      for (const o of M.openings) {
        if (!o.exterior || !o.inRoom || !["window", "french"].includes(o.type) && !(o.type === "garage")) continue;
        const cov = o.outRoom?.covered ? Math.abs((o.outRoom.b.x1 - o.outRoom.b.x0) * o.sun[0]) + Math.abs((o.outRoom.b.y1 - o.outRoom.b.y0) * o.sun[1]) : 0;
        const shut = o.cover ? 1 - this._cover(o) : 0, n = Math.max(1, o.leaves || (o.l > 1500 ? 2 : 1)), top = 2200, z0 = o.type === "french" ? 80 : 900, z1 = lerp(top, z0, shut);
        for (let i = 0; i < n; i++) { const at = (f) => [o.a[0] + o.u[0] * f, o.a[1] + o.u[1] * f], a = (o.l * i) / n + 60, e = (o.l * (i + 1)) / n - 60; if (z1 > z0 + 50) beam(at(a), at(e), o.sun, z0, z1, cov, (r) => r.grp === o.inRoom.grp && !r.outdoor); }
      }
      g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(255,214,150,${0.16 * bright})`; g.beginPath(); M.rooms.filter((r) => r.outdoor && !r.covered).forEach((r) => path(r.poly)); g.fill(); g.restore();
    }

    // Lamps and screens on the floor
    for (const l of lampOn) {
      g.save(); clipTo((r) => (l.room ? r.grp === l.grp : true)); g.beginPath(); path(l.reach); g.clip(); g.globalCompositeOperation = "lighter";
      const R = l.def.lamp, col = l.effect ? [Math.round(150 + 105 * Math.sin(T * 0.7)), Math.round(120 + 100 * Math.sin(T * 0.7 + 2.1)), Math.round(150 + 105 * Math.sin(T * 0.7 + 4.2))] : l.lit, a = l.v1 * l.bri, q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, R);
      q.addColorStop(0, `rgba(${col.join()},${0.46 * a})`); q.addColorStop(0.45, `rgba(${col.join()},${0.19 * a})`); q.addColorStop(1, `rgba(${col.join()},0)`); g.fillStyle = q; g.fillRect(l.x - R, l.y - R, R * 2, R * 2); g.restore();
    }
    for (const o of glows) {
      const f = 0.86 + 0.14 * Math.sin(T * 2.6) * Math.sin(T * 1.3), p = o.shot, hw = (p ? p.w : o.w) / 2, v0 = p ? p.d : 0, v1 = p ? v0 - 3700 : 3700, col = o.type === "tv" || p ? [120 + 30 * Math.sin(T * 0.6), 140 + 20 * Math.sin(T * 0.9), 255].map(Math.round) : o.def.glow;
      g.save(); clipTo((r) => (o.room ? r.grp === o.grp : true)); g.beginPath(); path(o.reach); g.clip(); g.globalCompositeOperation = "lighter"; const q = g.createRadialGradient(...o.src, 100, ...o.src, 3700);
      q.addColorStop(0, `rgba(${col.join()},${0.42 * o.v1 * f})`); q.addColorStop(0.5, `rgba(${col.join()},${0.18 * o.v1 * f})`); q.addColorStop(1, `rgba(${col.join()},0)`); g.fillStyle = q; g.beginPath(); path([o.F(-hw, v0), o.F(hw, v0), o.F(hw + 2200, v1), o.F(-hw - 2200, v1)]); g.fill(); g.restore();
    }

    // Stairs coming up from the floor below, darker as they go down
    for (const q of f.holes) { floor(); for (const p of q.steps) { g.beginPath(); path(p.q); g.fillStyle = rgb(q.c, amb * (0.12 + 0.72 * p.t * p.t)); g.fill(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 18; g.stroke(); } }

    // Flat things: rugs, camera cones, ripples
    const ctxOf = (o) => ({ item: o, t: T, on: o.v1, k, pt: (u, v, z) => { const q = o.F(u, v); return P(q[0], q[1], z + o.lift); }, amb, value: o.value, faces: (n) => { const a = ((o.rot || 0) * Math.PI) / 180, X = n[0] * Math.cos(a) - n[1] * Math.sin(a), Y = n[0] * Math.sin(a) + n[1] * Math.cos(a); return X * view[0] + Y * view[1] > 0.02; }, v: clamp(o.lm, 0, 1), col: o.def.lamp ? (o.effect ? null : o.lit) : null, effect: o.effect, phase: o.ph, progress: o.prog, done: o.done, occupied: o.occ || 0, heat: o.heatMode, jx: o.jx || 0, jy: o.jy || 0 });
    const flat = (o) => {
      if (!o.shown) return;
      if (o.def.floor) { floor(); g.save(); if (o.type === "camera") clipTo((r) => (o.room ? r.grp === o.grp : true)); g.translate(o.x, o.y); g.rotate(((o.rot || 0) * Math.PI) / 180); if (!heat || o.type === "rug") o.def.floor(g, ctxOf(o)); if (o.type === "rug") { g.fillStyle = `rgba(8,12,34,${(1 - amb) * 0.8})`; g.fillRect(-o.w / 2, -o.d / 2, o.w, o.d); } g.restore(); }
      if (o.def.flat && o.def.fx && !heat) { g.setTransform(dp, 0, 0, dp, 0, 0); g.save(); o.def.fx(g, ctxOf(o)); g.restore(); }
    };
    items.forEach((o) => { o.lm = lum(o.x, o.y, o.grp); });
    items.filter((o) => o.type === "rug").forEach(flat); items.filter((o) => o.type !== "rug").forEach(flat);

    // Robot: live position when its map gives one
    for (const o of items) if (o.type === "vacuum" || o.type === "mower") this._robot(o, floor, T);
    g.setTransform(dp, 0, 0, dp, 0, 0);

    // Upright shapes, far to near
    const rise = this.floors[f.i + 1] ? SLAB * cl : 0, slant = Math.cos((Math.max(0, el0) * Math.PI) / 180), grown = f.wallPrims.filter((u) => (!u.lintel || wallH > LINTEL + 5) && (u.low !== 0 || cl > 0.01)), units = grown;
    for (const u of units) { if (u.lintel) u.z1 = wallH + rise; else if (u.high) u.z1 = lerp(u.low, u.high, cl) + (u.high === FULL ? rise : 0); }
    for (const o of items) {
      if (!o.shown || !o.def.parts) continue;
      const shake = o.def.shake && o.v1 > 0 && !heat && !this.still ? o.def.shake * (o.ph === "spin" ? 24 : 8) * o.v1 : 0; o.jx = shake * Math.sin(T * 47); o.jy = shake * Math.cos(T * 39);
      const parts = o.def.parts({ ...o, on: o.v1, level: o.lvl, t: T }), z1 = o.lift + parts.reduce((a, p) => Math.max(a, p.z1), 0), z0 = o.lift + parts.reduce((a, p) => Math.min(a, p.z0), 9999), up = (z) => z + o.lift, T0 = (q) => o.F(q[0] + o.jx, q[1] + o.jy);
      const list = parts.map((p) => ({ p: p.q.map(T0), top: p.top && p.top.map(T0), z0: up(p.z0), z1: up(p.z1), c: p.c, mat: p.mat, lows: p.lows?.map(up), tops: p.tops?.map(up), round: p.round }));
      // Things can stand under open stairs or on a shelf: each piece finds its own place in the drawing order.
      if (openStairs(o) || o.def.pieces) for (const p of list) units.push({ p: p.p, z0: p.z0, z1: p.z1, item: o, list: [p] });
      else units.push({ p: o.foot, z0, z1, item: o, list });
      if (o.shot && !heat) { const { d, w, z } = o.shot; units.push({ p: [[-w / 2, d - 10], [w / 2, d - 10], [w / 2, d + 10], [-w / 2, d + 10]].map((q) => o.F(...q)), z0: z, z1: z + w * 0.5625, at: o.src, grp: o.grp, draw: () => o.def.picture(g, ctxOf(o)) }); }
    }
    // From outside at night, windows show which rooms are lit.
    for (const o of M.openings) { o.night = cl * (1 - clamp((el0 + 6) / 12, 0, 1)); o.warm = o.exterior && o.night && o.inRoom ? lampOn.reduce((a, l) => (l.grp === o.inRoom.grp ? Math.max(a, l.v1) : a), 0) : 0; if (o.inRoom?.void) { if (cl < 0.25) continue; if (o.night) o.warm = (this.floors[f.i - 1]?.lamps || []).reduce((a, l) => (M.roomAt([l.x, l.y])?.void ? Math.max(a, l.v1 || 0) : a), 0); } this._openingUnits(o, units, cl); }
    let backs = ""; if (cl < 0.99) for (const v of f.vaults) backs += `|${this._vaultUnits(v, units, { view, right, amb, cl })}`;
    // The order only depends on the angle, unless something moves.
    const key = `${this.yaw.toFixed(2)}|${cl}${backs}|${units.length}|${this.moving || items.some((o) => o.live) ? T : ""}`;
    let list = units;
    if (f.order?.key === key) list = f.order.ix.map((i) => units[i]);
    else { units.forEach((u, i) => (u.ix = i)); list = paintOrder(units, view, right); f.order = { key, ix: list.map((u) => u.ix) }; }
    const face = (q, col) => { g.beginPath(); path(q); g.fillStyle = g.strokeStyle = col; g.lineWidth = 0.6; g.fill(); g.stroke(); };
    // Grain, veins or shine on top of a step; `f` runs across it, `e` along its length.
    const texture = (q, z, mat, v) => {
      const flip = dist(q[0], q[1]) < dist(q[1], q[2]), [A, B, C, D] = flip ? [q[1], q[2], q[3], q[0]] : q, at = (e, f) => { const m = (i) => lerp(lerp(A[i], B[i], e), lerp(D[i], C[i], e), f); return P(m(0), m(1), z); }, deep = Math.min(dist(A, D), dist(B, C)) || 1;
      const line = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }, n = Math.max(2, Math.round(Math.max(dist(A, D), dist(B, C)) / 75));
      g.save(); g.beginPath(); path(q.map((p) => P(p[0], p[1], z))); g.clip();
      if (mat === "wood") { g.strokeStyle = `rgba(45,22,6,${0.24 * v})`; g.lineWidth = Math.max(0.6, 9 * k); for (let i = 1; i < n; i++) line([0, 0.25, 0.5, 0.75, 1].map((e, j) => at(e, (i + 0.32 * Math.sin(i * 2.4 + j * 1.7)) / n))); }
      else if (mat === "marble") { g.strokeStyle = `rgba(110,116,128,${0.5 * v})`; g.lineWidth = Math.max(0.6, 11 * k); const m = Math.max(2, Math.round(dist(A, B) / 330)); for (let i = 0; i < m; i++) line([0, 0.3, 0.65, 1].map((f, j) => at((i + 0.25 + f * 0.5 + 0.12 * Math.sin(i * 3.1 + j * 2.3 + deep)) / m, f))); }
      else if (mat === "concrete") { g.fillStyle = `rgba(60,60,58,${0.3 * v})`; const r = Math.max(0.5, 9 * k); for (let i = 0; i < n * 9; i++) { const p = at(((i * 7919) % 997) / 997, ((i * 6101) % 991) / 991); g.fillRect(p[0] - r / 2, p[1] - r / 2, r, r); } }
      else if (mat === "metal" || mat === "glass") { const a = at(0, 0), b = at(1, 1), s = g.createLinearGradient(...a, ...b), w = `rgba(255,255,255,${(mat === "glass" ? 0.5 : 0.34) * v})`; s.addColorStop(0.25, "rgba(255,255,255,0)"); s.addColorStop(0.45, w); s.addColorStop(0.6, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(-1e5, -1e5, 2e5, 2e5); }
      g.restore();
    };
    const solid = (p, v, out = 0) => {
      const see = MATERIALS[p.mat]?.a; if (see) { g.save(); g.globalAlpha *= see; }
      const top = p.top || p.p, n = p.p.length, b0 = p.p.map((q, i) => P(q[0], q[1], p.lows ? p.lows[i] : p.z0)), b1 = top.map((q, i) => P(q[0], q[1], p.tops ? p.tops[i] : p.z1)); let A = 0;
      for (let i = 0; i < n; i++) A += p.p[i][0] * p.p[(i + 1) % n][1] - p.p[(i + 1) % n][0] * p.p[i][1];
      for (let i = 0; i < n; i++) { if (out && p.join && ((i === 1 && p.join[0]) || (i === 3 && p.join[1]))) continue; const a = p.p[i], e = p.p[(i + 1) % n]; let nx = e[1] - a[1], ny = a[0] - e[0]; if (A < 0) { nx = -nx; ny = -ny; } const l = Math.hypot(nx, ny) || 1, d = (nx * view[0] + ny * view[1]) / l; if (d <= 0) continue; const side = Math.abs((nx * right[0] + ny * right[1]) / l); const sunny = out ? out * bright * slant * 0.34 * Math.max(0, -(nx * sd[0] + ny * sd[1]) / l) : 0; face([b0[i], b0[(i + 1) % n], b1[(i + 1) % n], b1[i]], rgb(p.c, sunny + v * (nx * right[0] > 0 ? 0.82 - 0.2 * side : 0.82 - 0.1 * side))); }
      face(b1, rgb(p.c, v * 1.02));
      if (see) g.restore();
      if (p.mat && p.mat !== "plain" && n === 4 && !p.tops) texture(top, p.z1, p.mat, Math.min(1, v));
    };
    for (const u of list) {
      if (u.item) {
        const o = u.item, order = paintOrder(u.list, view, right); for (const p of order) solid(p, heat ? amb + 0.12 : o.lm);
        if (o.def.fx && !heat) { g.save(); o.def.fx(g, ctxOf(o)); g.restore(); }
      } else if (u.draw) { g.save(); u.draw(P, lum(u.at[0], u.at[1], u.grp), face); g.restore(); }
      else { const v = amb + 0.12 + (lum(u.at[0], u.at[1], u.wall ? this._near(u, M) : null) - amb - 0.12) * 0.3 * (1 - cl); solid(u, v, u.high || u.lintel ? cl : 0); }
    }
    if (!heat) for (const o of items) if (o.shown && !o.def.parts && !o.def.flat && o.def.fx) { g.save(); o.def.fx(g, ctxOf(o)); g.restore(); }

    if (cl < 0.99) for (const v of f.vaults) if (v.r.beams !== false) this._beams(v, P, { view, amb, cl, k });

    if (this.air && f.air && cl < 0.99 && (f.air.lines.length || f.air.still.length)) { this.busy = true; drawAir(g, f.air, { P, T, rate: f.airRate, z: H - 60, alpha: 1 - cl }); }

    // Alarm: the room flashes
    for (const o of items) if (o.def.alarm && o.v1 > 0.01 && o.room) { floor(); g.beginPath(); path(o.room.poly); g.fillStyle = `rgba(${o.def.alarm.join()},${o.v1 * (0.3 + 0.25 * Math.sin(T * 6))})`; g.fill(); g.setTransform(dp, 0, 0, dp, 0, 0); this.busy = true; }

    const pick = this.edit && this.sel && items.find((o) => o.id === this.sel);
    if (pick) { g.save(); g.beginPath(); this._hulls(pick).forEach(path); g.fillStyle = "rgba(91,140,255,.22)"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 4.5; g.lineJoin = "round"; g.stroke(); g.strokeStyle = "#5b8cff"; g.lineWidth = 2.5; g.stroke(); g.restore(); }
    // The picture of the selected projector stays outlined, even when it is off.
    if (pick?.shot) { const { d, w, z } = pick.shot; g.save(); g.beginPath(); path([[-w / 2, z], [w / 2, z], [w / 2, z + w * 0.5625], [-w / 2, z + w * 0.5625]].map(([u, h]) => P(...pick.F(u, d), h))); g.setLineDash([7, 5]); g.strokeStyle = "#5b8cff"; g.lineWidth = 2.5; g.stroke(); g.restore(); }

    this._labels(f, foc);
  }

  /** Labels and buttons follow the drawing. */
  _labels({ m: M, items, P }, foc) {
    const put = (e, x, y, z, q) => { const p = P(x, y, z); e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%) scale(${q})`; };
    const q = !foc && this.zoom < 1.4 ? (this.small ? 0.86 : 1) * (this.stacked ? 0.9 : 1) : 1;
    for (const r of M.rooms) put(r.elb, r.at[0], r.at[1], 200, q);
    const top = (o) => (o.def.z ?? (o.def.parts ? (o.topZ ??= o.def.parts({ ...o, on: 0 }).reduce((a, p) => Math.max(a, p.z1), 0)) + 330 : 400));
    for (const o of items) if (o.eic) put(o.eic, o.live ? o.live[0] : o.x, o.live ? o.live[1] : o.y, top(o) + (o.lift || 0), q);
  }

  /** Height to add to the framing for a cathedral ceiling. */
  _extra(foc) { const v = this.floors.flatMap((f) => f.vaults).filter((q) => !foc || q.r === foc); return v.length && (foc || (this.floors.length === 1 && !this.shut)) ? Math.max(...v.map((q) => q.max)) - this.H - 450 : 0; }

  _out(r) {
    if (r.out) return r.out;
    // Same winding for every room, so overlapping shadows do not cancel out.
    let A = 0; r.poly.forEach((p, i) => { const e = r.poly[(i + 1) % r.poly.length]; A += p[0] * e[1] - e[0] * p[1]; });
    return (r.out = A < 0 ? r.poly.slice().reverse() : r.poly);
  }
  _near(u, M) { if (u.grp === undefined) { const d = M.rooms.find((r) => !r.outdoor && inside([u.at[0] + 130, u.at[1] + 130], r.poly)) || M.rooms.find((r) => inside([u.at[0] - 130, u.at[1] - 130], r.poly)); u.grp = d ? d.grp : null; } return u.grp; }
  _cover(o) { const st = this.S(o.cover); if (!st || st.state === "unavailable") return 1; const p = st.attributes.current_position; return this.ease(`v${o.id}`, p != null ? p / 100 : st.state === "closed" ? 0 : 1, 2500); }

  /** Windows and doors: frame, glass, and a leaf that really turns. */
  _openingUnits(o, units, cl) {
    if (o.type === "passage") return; const first = units.length;
    const st = o.st || "n", glass = o.type === "window" || o.type === "french", H = this.H, door = o.type === "door";
    const open = this.ease(`o${o.id}`, st === "o" ? 1 : st === "n" && door && o.rest !== false ? 0.92 : 0, 900), tilt = this.ease(`t${o.id}`, st === "t" ? 1 : 0, 900);
    const z0 = o.type === "french" ? 60 : glass ? Math.min(380, H) : 0, z1 = glass ? H + 450 : H + (o.exterior ? 150 : -50), grp = (o.inRoom || o.outRoom)?.grp;
    const n = door ? o.leaves || (o.l > 1300 ? 2 : 1) : glass ? o.leaves || (o.l > 1500 ? 2 : 1) : 1, at = (f) => [o.a[0] + o.u[0] * f, o.a[1] + o.u[1] * f];
    const quad = (a, b) => { const l = dist(a, b) || 1, nx = (-(b[1] - a[1]) / l) * 25, ny = ((b[0] - a[0]) / l) * 25; return [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]; };
    if (o.type === "garage") {
      const lift = o.cover ? this._cover(o) : open;
      units.push({ p: quad(at(20), at(o.l - 20)), z0: 0, z1: H, at: o.mid, grp, draw: (P, v, face) => { const N = 6, z = lift * (H - 90); for (let i = 0; i < N; i++) { const a = z + ((H - z) * i) / N, b = z + ((H - z) * (i + 1)) / N, A = at(20), B = at(o.l - 20); face([P(...A, a), P(...B, a), P(...B, b), P(...A, b)], rgb([188, 194, 202], v * (i % 2 ? 0.92 : 1))); } } });
      if (cl) { const u = units[first], d = u.draw, Z = (z) => lerp(z, (z / H) * LINTEL, cl); u.z1 = Z(H); u.draw = (P, v, face) => d((x, y, z) => P(x, y, Z(z)), v, face); }
      return;
    }
    // In a closed house openings take their true height.
    const grow = (za, zb, ta, tb) => { if (!cl) return; const ex = o.exterior ? -o.sun[0] * 95 * cl : 0, ey = o.exterior ? -o.sun[1] * 95 * cl : 0; const Z = (z) => lerp(z, ta + ((z - za) / (zb - za)) * (tb - ta), cl); for (const u of units.slice(first)) { const d = u.draw; u.z0 = Z(u.z0); u.z1 = Z(u.z1); u.p = u.p.map((q) => [q[0] + ex, q[1] + ey]); u.draw = (P, v, face) => d((x, y, z) => P(x + ex, y + ey, Z(z)), v, face); } };
    const pivot = clamp((o.opens || 1) - 1, 0, n - 1);
    for (let i = 0; i < n; i++) {
      const moves = door || i === pivot, f0 = (o.l * i) / n + 20, f1 = (o.l * (i + 1)) / n - 20;
      let hingeEnd = o.hinge === "b"; if (n > 1) hingeEnd = i >= n / 2 ? true : false; if (n > 1 && o.hinge === "b") hingeEnd = !hingeEnd;
      const a = at(hingeEnd ? f1 : f0), b = at(hingeEnd ? f0 : f1), l = dist(a, b), dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const an = moves ? open * (door ? 1.5 : 1.22) : 0, e = [a[0] + (dir[0] * Math.cos(an) + o.n[0] * Math.sin(an)) * l, a[1] + (dir[1] * Math.cos(an) + o.n[1] * Math.sin(an)) * l], ti = moves ? tilt * 430 : 0;
      const hot = moves && (st === "o" || st === "t"), amt = Math.max(moves && st !== "n" ? open : 0, tilt), foot = quad(a, e); if (ti > 1) foot[2] = [foot[2][0] + o.n[0] * ti, foot[2][1] + o.n[1] * ti], foot[3] = [foot[3][0] + o.n[0] * ti, foot[3][1] + o.n[1] * ti];
      units.push({ p: foot, z0, z1, at: [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], grp, draw: (P, v) => {
        const g = this.g, k = Math.abs(P(1000, 0, 0)[0] - P(0, 0, 0)[0]) + Math.abs(P(0, 1000, 0)[0] - P(0, 0, 0)[0]), lw = Math.max(1.5, 52 * (k / 1300)), li = (al) => `rgba(${Math.round(246 * Math.min(1, v))},${Math.round(249 * Math.min(1, v))},${Math.round(255 * Math.min(1, v))},${al})`;
        const go = (q) => { g.beginPath(); q.forEach((p, j) => (j ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
        const fr = [P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1)], q = [P(...a, z0), P(...e, z0), P(e[0] + o.n[0] * ti, e[1] + o.n[1] * ti, z1 - ti * 0.14), P(a[0] + o.n[0] * ti, a[1] + o.n[1] * ti, z1 - ti * 0.14)];
        const warn = tilt > open ? [255, 194, 77] : [255, 95, 58]; g.lineJoin = g.lineCap = "round";
        if (glass && amt > 0.01) { go(fr); g.strokeStyle = li(0.85); g.lineWidth = lw * 0.7; g.stroke(); if (ti > 5) { g.beginPath(); for (const j of [2, 3]) { g.moveTo(...fr[j]); g.lineTo(...q[j]); } g.strokeStyle = `rgb(${warn.join()})`; g.lineWidth = lw * 0.5; g.stroke(); } }
        go(q);
        if (glass) { g.fillStyle = hot && amt > 0.02 ? `rgba(${warn.join()},${0.2 + 0.22 * amt})` : `rgba(150,212,250,.42)`; g.fill(); if (o.exterior && o.night) { g.fillStyle = `rgba(16,24,48,${0.62 * o.night * (1 - o.warm)})`; g.fill(); g.fillStyle = `rgba(255,196,104,${0.6 * o.night * o.warm})`; g.shadowColor = "#ffb648"; g.shadowBlur = 26 * o.night * o.warm; g.fill(); g.shadowBlur = 0; } g.strokeStyle = st === "u" ? "#8a8f9c" : hot ? `rgb(${warn.map((n2, j) => Math.round(lerp([246, 249, 255][j] * Math.min(1, v), n2, amt))).join()})` : li(1); g.lineWidth = lw * (1 + 0.25 * amt); if (hot) { g.shadowColor = `rgb(${warn.join()})`; g.shadowBlur = 12 * amt; } g.stroke(); g.shadowBlur = 0; }
        else { const ext = o.exterior, base = ext ? [158, 112, 72] : [206, 170, 126]; g.fillStyle = ext && hot ? `rgb(${base.map((n2, j) => Math.round(lerp(n2 * Math.min(1, v), [201, 85, 47][j], amt))).join()})` : rgb(base, Math.min(1, v)); g.fill(); g.strokeStyle = rgb(base.map((n2) => n2 * 0.72), Math.min(1, v)); g.lineWidth = Math.max(1, lw * 0.7); g.stroke();
          const lk = this.S(o.lock); if (lk) { const p = P(lerp(a[0], e[0], 0.86), lerp(a[1], e[1], 0.86), z1 * 0.5), c = lk.state === "locked" ? "#5fe08a" : lk.state === "unavailable" ? "#8a8f9c" : "#ff5f3a"; g.fillStyle = g.shadowColor = c; g.shadowBlur = 10; g.beginPath(); g.arc(p[0], p[1], Math.max(2.5, lw * 1.1), 0, 6.3); g.fill(); g.shadowBlur = 0; } }
        if (glass && o.cover) { const down = 1 - this._cover(o); if (down > 0.01) { const N = 9, zb = lerp(z1, z0, down), out = [-o.sun[0] * 45, -o.sun[1] * 45], A = [a[0] + out[0], a[1] + out[1]], B = [b[0] + out[0], b[1] + out[1]]; for (let j = 0; j < N; j++) { const h0 = lerp(z1, zb, j / N), h1 = lerp(z1, zb, (j + 0.86) / N); go([P(...A, h0), P(...B, h0), P(...B, h1), P(...A, h1)]); g.fillStyle = rgb([196, 200, 206], Math.min(1, v) * (j % 2 ? 0.95 : 1)); g.globalAlpha = 0.94; g.fill(); } g.globalAlpha = 1; } }
      } });
    }
    grow(z0, z1, o.type === "french" ? 60 : glass ? 900 : 0, LINTEL);
  }

  _robot(o, floor, T) {
    const a = this.S(o.map)?.attributes, pos = a?.vacuum_position || a?.robot_position, R = o.fl.level.robot, g = this.g, trail = (this.trails[o.id] ||= []);
    if (pos && R && isFinite(pos.x)) {
      const to = [R[0] * pos.x + R[2] * pos.y + R[4], R[1] * pos.x + R[3] * pos.y + R[5]];
      const x = this.ease(`rx${o.id}`, to[0], 2500), y = this.ease(`ry${o.id}`, to[1], 2500); o.live = [x, y];
      if (o.active) { const l = trail[trail.length - 1]; if (!l || dist(l, o.live) > 60) trail.push([x, y]); if (trail.length > 900) trail.shift(); } else if (o.v1 === 0) trail.length = 0;
    } else o.live = null;
    const F = frame({ ...o, x: o.live ? o.live[0] : o.x, y: o.live ? o.live[1] : o.y }); o.F = F; o.foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => F((u * o.w) / 2, (v * o.d) / 2));
    if (o.v1 < 0.01 || this.heat) return;
    floor(); const here = o.live && o.fl.m.roomAt(o.live);
    if (here) { g.beginPath(); here.poly.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = `rgba(110,170,255,${o.v1 * (0.12 + 0.05 * Math.sin(T * 2.5))})`; g.fill(); }
    if (trail.length > 1) { g.beginPath(); trail.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.strokeStyle = `rgba(150,205,255,${0.55 * o.v1})`; g.lineWidth = 130; g.lineJoin = g.lineCap = "round"; g.stroke(); }
  }
}
