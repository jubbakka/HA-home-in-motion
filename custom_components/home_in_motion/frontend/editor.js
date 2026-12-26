// Plan editor: rooms, openings and objects on a zoomable drawing board.
import { compile, pictureOf, wallLines, nearestWall, project, frame, dist, clamp, uid, bounds, inside, area, centroid } from "./geometry.js";
import { roofOf, TILES } from "./roof.js";
import { supports, carried, follow, canStand, tiersOf } from "./stack.js";
import { sofaDims } from "./sofa.js";
import { STAIRS, stairSteps, stairLook, MATERIALS, RAIL_SIDES, RAIL_STYLES, railEdges, railColor, PENDANT, pendantLamps, CATALOG, GROUPS, guessType } from "./items.js";
import { Scene } from "./engine.js";
import { HEATERS, isFloorHeat } from "./heating.js";
import { tr, nm } from "./i18n.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const toHex = (c) => `#${c.map((n) => n.toString(16).padStart(2, "0")).join("")}`, rgbOf = (h) => h && [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mk = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.append(e); return e; };
const icon = (n, parent) => { const i = mk("ha-icon", "", parent); i.setAttribute("icon", n); return i; };
const TINT = { wood: "#e7d3b8", tiles: "#cfdde8", carpet: "#e2dcd2", concrete: "#dddfe1", grass: "#cfe0c2", deck: "#dccbb5" };
const OPEN_W = { window: 1200, french: 2000, door: 850, garage: 2400 };

const CSS = `
.ed{position:absolute;inset:0;display:grid;grid-template-columns:76px 1fr 320px;grid-template-rows:1fr;background:var(--primary-background-color,#fafafa);color:var(--primary-text-color,#1c1c1c);font-size:14px;line-height:1.4}
.ed ha-icon{--mdc-icon-size:22px;display:inline-flex}
.ed button,.ed input,.ed select{font:inherit;color:inherit}.ed button{cursor:pointer;border:0;background:none;-webkit-tap-highlight-color:transparent}
.ed :focus-visible{outline:2px solid var(--primary-color,#03a9f4);outline-offset:1px}
.ed .tb{display:flex;flex-direction:column;gap:2px;padding:8px 6px;overflow:auto;border-right:1px solid var(--divider-color,#ddd);background:var(--card-background-color,#fff)}
.ed .tb button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border-radius:12px;font-size:11px;line-height:1.15;text-align:center;min-height:52px;justify-content:center;flex:none}
.ed .tb button.on{background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff)}
.ed .bd{position:relative;overflow:hidden;touch-action:none;min-width:0;background:var(--secondary-background-color,#eef0f2)}
.ed svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none}
.ed .hp{position:absolute;left:50%;top:12px;transform:translateX(-50%);max-width:calc(100% - 24px);box-sizing:border-box;background:rgba(20,26,40,.86);color:#fff;border-radius:14px;padding:9px 14px;font-size:13px;pointer-events:none;text-align:center;width:max-content}
.ed .zm{position:absolute;right:12px;bottom:12px;display:flex;flex-direction:column;gap:6px}.ed .zm button{width:42px;height:42px;border-radius:12px;background:var(--card-background-color,#fff);box-shadow:0 1px 5px rgba(0,0,0,.2);display:grid;place-items:center}
.ed .in{border-left:1px solid var(--divider-color,#ddd);background:var(--card-background-color,#fff);overflow:auto;padding:16px;box-sizing:border-box}
.ed .in h2{margin:0 0 12px;font-size:18px;font-weight:600;display:flex;align-items:center;gap:8px}.ed .in h2 button{margin-left:auto;padding:6px;border-radius:50%;display:grid}
.ed .in h3{margin:20px 0 8px;font-size:13px;font-weight:600;color:var(--secondary-text-color,#666)}
.ed .f{display:block;margin:0 0 12px}.ed .f>span{display:block;font-size:12px;color:var(--secondary-text-color,#666);margin-bottom:4px}
.ed .f input:not([type=checkbox]):not([type=range]):not([type=color]),.ed .f select,.ed .pk{width:100%;box-sizing:border-box;min-height:42px;border:1px solid var(--divider-color,#ccc);border-radius:10px;padding:8px 10px;background:var(--primary-background-color,#fff);text-align:left}
.ed .f input[type=range]{width:100%}.ed .f input[type=color]{width:56px;height:36px;padding:2px;border:1px solid var(--divider-color,#ccc);border-radius:8px;background:none;vertical-align:middle}
.ed .pk{display:flex;align-items:center;gap:8px}.ed .pk span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ed .pk.no{color:var(--secondary-text-color,#777)}
.ed .ck{display:flex;align-items:center;gap:10px;margin:0 0 12px;min-height:32px;cursor:pointer}.ed .ck input{width:20px;height:20px;margin:0;accent-color:var(--primary-color,#03a9f4)}
.ed .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ed .bt{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;box-sizing:border-box;min-height:42px;border-radius:12px;padding:8px 14px;margin:0 0 8px;background:var(--secondary-background-color,#eee);font-weight:500}
.ed .bt.p{background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff)}.ed .bt.d{background:none;color:var(--error-color,#db4437)}
.ed .sr{position:sticky;top:-16px;z-index:2;background:var(--card-background-color,#fff);padding:10px 0 8px;margin:-6px 0 0}
.ed .gr{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ed .gr button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;border-radius:12px;background:var(--secondary-background-color,#f0f0f0);font-size:11.5px;line-height:1.2;text-align:center;min-height:68px;overflow-wrap:anywhere;hyphens:auto}
.ed .mu{color:var(--secondary-text-color,#666);font-size:13px;margin:0 0 12px}
.ed .md{position:absolute;inset:0;background:rgba(10,14,24,.5);display:grid;place-items:center;z-index:5;padding:16px;box-sizing:border-box}
.ed .md>div{background:var(--card-background-color,#fff);border-radius:20px;padding:20px;width:min(440px,100%);max-height:100%;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}
.ed .md h2{margin:0 0 12px;font-size:18px;font-weight:600}.ed .md .ls{overflow:auto;margin:8px -8px 0;flex:1}
.ed .md .ls button{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:9px 10px;border-radius:10px}.ed .md .ls button:hover{background:var(--secondary-background-color,#eee)}
.ed .md .ls span{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis}.ed .md .ls small{display:block;color:var(--secondary-text-color,#777);overflow:hidden;text-overflow:ellipsis}.ed .md .ls em{font-style:normal;color:var(--secondary-text-color,#777);white-space:nowrap;max-width:35%;overflow:hidden;text-overflow:ellipsis}
.ed .md .rw{display:flex;gap:8px;margin-top:14px}.ed .md .rw .bt{margin:0}
.ed .to{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:#1d2333;color:#fff;border-radius:12px;padding:10px 16px;z-index:6;max-width:calc(100% - 32px);box-sizing:border-box;width:max-content}
.ed .fl{position:absolute;right:12px;top:12px;display:flex;flex-direction:column-reverse;gap:6px}.ed .fl button{border-radius:12px;padding:9px 12px;min-height:38px;font-size:13px;background:var(--card-background-color,#fff);box-shadow:0 1px 5px rgba(0,0,0,.2)}.ed .fl button.on{background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff)}.ed.sm .fl{top:62px}
.ed .v3{position:absolute;inset:0;z-index:1}.ed .hp{z-index:2}
.ed.sm{grid-template-columns:1fr;grid-template-rows:1fr auto}.ed.sm .tb{grid-row:2;flex-direction:row;border-right:0;border-top:1px solid var(--divider-color,#ddd);padding:6px}.ed.sm .tb button{min-width:64px}
.ed.sm .in{position:absolute;left:0;right:0;bottom:0;max-height:52%;border-left:0;border-radius:20px 20px 0 0;box-shadow:0 -4px 24px rgba(0,0,0,.25);z-index:3}.ed.sm .in:not(.open){display:none}`;

export class Editor {
  constructor(root, { plan, images, hass, onChange, onImage, onMode }) {
    const st = document.createElement("style"); st.textContent = CSS;
    this.el = mk("div", "ed"); root.append(st, this.el); this.styleEl = st;
    Object.assign(this, { plan, images, hass, onChange, onImage, onMode, levelIx: 0, tool: "select", sel: null, past: [], future: [], v: { x: 0, y: 0, s: 0.06 } });
    this.tb = mk("div", "tb", this.el); this.bd = mk("div", "bd", this.el); this.in = mk("div", "in", this.el);
    this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); this.bd.append(this.svg);
    this.hp = mk("div", "hp", this.bd); this.fl = mk("div", "fl", this.bd); const z = mk("div", "zm", this.bd);
    for (const [i, k, f] of [["mdi:fit-to-screen-outline", "reset", () => this.fit()], ["mdi:plus", "zoomIn", () => this.zoomAt(1.3)], ["mdi:minus", "zoomOut", () => this.zoomAt(1 / 1.3)]]) { const b = mk("button", "", z); icon(i, b); b.title = tr(k); b.setAttribute("aria-label", tr(k)); b.onclick = f; }
    this._tools(); this._events();
    this.ro = new ResizeObserver(() => { const sm = this.el.clientWidth < 760; if (sm !== this.sm) { this.sm = sm; this.el.classList.toggle("sm", sm); } if (!this.fitted && this.bd.clientWidth) { this.fitted = 1; this.fit(); } else this.render(); }); this.ro.observe(this.bd);
    this._key = (e) => { if (!this.el.isConnected || /INPUT|SELECT|TEXTAREA/.test(e.composedPath()[0]?.tagName || "")) return; if ((e.key === "Delete" || e.key === "Backspace") && this.sel) { e.preventDefault(); this.remove(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); } if (e.key === "Escape") { this.draft = null; this.ghost = null; this.setTool("select"); } };
    window.addEventListener("keydown", this._key);
    this.inspect();
  }
  get hass() { return this._hass; } set hass(h) { this._hass = h; this.scene?.setHass(h); }
  /** Switch between the flat plan and the 3D view; objects can be edited in both. */
  set3d(on, cam) {
    if (!!on === !!this.scene) return; const drop = () => { this.scene.destroy(); this.box3.remove(); this.scene = this._j = null; };
    if (!on) { drop(); this.setTool(this.tool === "place" ? "object" : this.tool === "roof" ? "settings" : this.tool); }
    else {
      if (!["select", "object", "settings", "roof"].includes(this.tool)) this.setTool("select");
      this.box3 = mk("div", "v3", this.bd); const s = (this.scene = new Scene(this.box3)); s.el.classList.add("edt"); if (cam) Object.assign(s, cam);
      let base, was, rides; const show = () => { if (!this._rf) this._rf = requestAnimationFrame(() => { this._rf = 0; this.render(); }); };
      s.onLevel = (i) => this.goLevel(i);
      s.edit = {
        tap: (p, id) => { if (this.tool === "roof") return; if (this.tool === "place" && this.ghost) { if (p) this._tap(p); return; } const n = id ? { kind: "item", id } : null; if (this.tool !== "select") this.setTool("select"); this.sel = n; this.render(); this.inspect(true); },
        room: (id) => { if (this.tool === "roof") return; if (this.tool !== "select") this.setTool("select"); this.sel = { kind: "room", id }; this.render(); this.inspect(true); },
        grab: () => { this.mark(); const i = this.get(this.sel); base = [i.x, i.y]; was = JSON.parse(JSON.stringify(this.level.items)); rides = carried(was, i.id); if (this.sm) this.inspect(false); },
        move: (dx, dy) => { const i = this.get(this.sel); if (!i) return; i.x = Math.round((base[0] + dx) / 10) * 10; i.y = Math.round((base[1] + dy) / 10) * 10; const go = () => { this._bring(was, i, rides); show(); }; this._hover(i, [base[0] + dx, base[1] + dy], false, go); go(); },
        drop: () => { this._rest(); this.commit(); },
      };
      s.levelIx = this.levelIx; this.render(); s.setHass(this.hass);
    }
    this.onMode?.(!!on);
  }
  _sync() {
    const s = this.scene, j = JSON.stringify(this.plan); s.sel = this.sel?.kind === "item" ? this.sel.id : null; s.selRoom = this.sel?.kind === "room" ? this.sel.id : null;
    const house = this.tool === "roof" && !!this.plan.roof; if (house !== s.shut) { s.shut = house; s.yaw = null; this._j = null; }
    if (j !== this._j || s.levelIx !== this.levelIx) { this._j = j; s.levelIx = this.levelIx; s.setPlan(cleanPlan(JSON.parse(j))); }
    if (this.tool === "select") this.help(this.sel ? "" : tr("help3d")); s.kick();
  }
  destroy() { cancelAnimationFrame(this._rf); this.scene?.destroy(); this.ro.disconnect(); window.removeEventListener("keydown", this._key); this.el.remove(); this.styleEl.remove(); }
  get level() { return this.plan.levels[this.levelIx]; }
  /** The floor used as a guide: the one below, or above for the lowest. */
  get guide() { const L = this.plan.levels, has = (l) => (l?.rooms.length ? l : null); return has(L[this.levelIx - 1]) || has(L[this.levelIx + 1]); }
  goLevel(i) { if (this.tool === "roof") this.setTool("select"); this.levelIx = i; this.sel = this.draft = this.ghost = null; if (["place", "calib", "scale", "picmove", "floormove"].includes(this.tool)) this.setTool("select"); this.scene ? this.render() : this.fit(); this.inspect(); }
  _floors() {
    const L = this.plan.levels, k = L.length > 1 ? `${this.levelIx}|${L.map((l) => l.name).join("|")}` : ""; if (k === this._fk) return; this._fk = k; this.fl.textContent = "";
    if (k) L.forEach((l, i) => { mk("button", i === this.levelIx ? "on" : "", this.fl, l.name).onclick = () => this.goLevel(i); });
  }
  /** Everything drawn on a floor, moved together. */
  _shiftLevel(L, B, dx, dy) {
    const mv = (p) => [p[0] + dx, p[1] + dy];
    L.rooms = B.rooms.map((r) => ({ ...r, poly: r.poly.map(mv), ...(r.label ? { label: mv(r.label) } : {}) })); L.openings = B.openings.map((o) => ({ ...o, a: mv(o.a), b: mv(o.b) })); L.items = B.items.map((i) => ({ ...i, x: i.x + dx, y: i.y + dy }));
    if (B.bg) L.bg = { ...B.bg, x: B.bg.x + dx, y: B.bg.y + dy }; if (B.robot) L.robot = [...B.robot.slice(0, 4), B.robot[4] + dx, B.robot[5] + dy];
  }
  /** Move a floor by hand: corners stick to those of the guide. */
  _moveLevel(D, p) {
    let dx = Math.round((p[0] - this.down[0]) / 10) * 10, dy = Math.round((p[1] - this.down[1]) / 10) * 10, bx = 11 / this.v.s, by = bx, sx = 0, sy = 0; const G = (this.guide?.rooms || []).flatMap((r) => r.poly);
    for (const r of D.base.rooms) for (const q of r.poly) for (const g of G) { const x = g[0] - q[0] - dx, y = g[1] - q[1] - dy; if (Math.abs(x) < bx) { bx = Math.abs(x); sx = x; } if (Math.abs(y) < by) { by = Math.abs(y); sy = y; } }
    this._shiftLevel(this.level, D.base, dx + sx, dy + sy);
  }
  get lines() { return wallLines(this.level.rooms); }

  // --------------------------------------------------------------- history
  /** Call before a change; commit() afterwards tells the panel. */
  mark() { this.past.push(JSON.stringify(this.plan)); if (this.past.length > 80) this.past.shift(); this.future = []; }
  commit(keep) { this.render(); if (!keep) this.inspect(); this.onChange(); }
  edit(fn, keep) { this.mark(); fn(); this.commit(keep); }
  _swap(a, b) { if (!a.length) return; b.push(JSON.stringify(this.plan)); const p = JSON.parse(a.pop()); Object.keys(this.plan).forEach((k) => delete this.plan[k]); Object.assign(this.plan, p); this.levelIx = clamp(this.levelIx, 0, this.plan.levels.length - 1); if (this.sel && !this.get(this.sel)) this.sel = null; this.commit(); }
  undo() { this._swap(this.past, this.future); } redo() { this._swap(this.future, this.past); }
  get(s) { return s && this.level[{ room: "rooms", opening: "openings", item: "items" }[s.kind]].find((o) => o.id === s.id); }

  // ----------------------------------------------------------------- tools
  _tools() {
    this.tb.textContent = ""; this.btn = {};
    for (const [k, i] of [["select", "mdi:cursor-default-outline"], ["rect", "mdi:vector-square-plus"], ["poly", "mdi:vector-polygon"], ["door", "mdi:door"], ["window", "mdi:window-closed-variant"], ["french", "mdi:door-sliding"], ["passage", "mdi:wall"], ["garage", "mdi:garage-variant"], ["object", "mdi:sofa-outline"], ["picture", "mdi:image-outline"], ["settings", "mdi:cog-outline"]]) {
      const b = (this.btn[k] = mk("button", "", this.tb)); icon(i, b); mk("span", "", b, tr(k)); b.onclick = () => this.setTool(k);
    }
    this.setTool("select");
  }
  setTool(k) {
    if (this.scene && !["select", "object", "place", "settings", "roof"].includes(k)) this.set3d(false);
    this.tool = k; this.draft = null; this.ghost = null; if (k !== "select") this.sel = null;
    for (const n in this.btn) this.btn[n].classList.toggle("on", n === k);
    const h = { select: "helpSelect", rect: "helpRect", poly: "helpPoly", door: "helpOpening", window: "helpOpening", french: "helpOpening", garage: "helpOpening", passage: "helpPassage", scale: "helpScale" }[k];
    this.help(h && !(k === "select" && this.level.rooms.length > 2) ? tr(h) : ""); this.bd.style.cursor = k === "select" ? "default" : "crosshair";
    if (this.svg) this.render(); if (this.in) this.inspect();
  }
  help(t) { this.hp.textContent = t; this.hp.style.display = t ? "" : "none"; }
  toast(t) { this.tt?.remove(); this.tt = mk("div", "to", this.el, t); clearTimeout(this._tt); this._tt = setTimeout(() => this.tt?.remove(), 3500); }

  // ------------------------------------------------------------------ view
  fit() {
    const pts = this.level.rooms.flatMap((r) => r.poly).concat(this.level.items.map((i) => [i.x, i.y])), g = this.level.bg;
    if (g && this.images[this.level.id]) pts.push([g.x, g.y], [g.x + g.w, g.y + g.h]);
    const b = pts.length ? bounds(pts) : { x0: -500, y0: -500, x1: 10500, y1: 7500 }, w = this.bd.clientWidth || 800, h = this.bd.clientHeight || 600;
    this.v.s = Math.min((w - 90) / (b.x1 - b.x0 + 400), (h - 110) / (b.y1 - b.y0 + 400)); this.v.x = (b.x0 + b.x1) / 2 - w / 2 / this.v.s; this.v.y = (b.y0 + b.y1) / 2 - h / 2 / this.v.s; this.render();
  }
  zoomAt(f, px = this.bd.clientWidth / 2, py = this.bd.clientHeight / 2) { const a = this.toPlan(px, py); this.v.s = clamp(this.v.s * f, 0.008, 0.8); this.v.x = a[0] - px / this.v.s; this.v.y = a[1] - py / this.v.s; this.render(); }
  toPlan(px, py) { return [this.v.x + px / this.v.s, this.v.y + py / this.v.s]; }
  pos(e) { const r = this.bd.getBoundingClientRect(); return this.toPlan(e.clientX - r.left, e.clientY - r.top); }

  /** Align on neighbours first, on a 5 cm grid otherwise. */
  snap(p, skip = [], from) {
    const T = 11 / this.v.s, out = [...p], G = []; let bx = T, by = T; const all = this.level.rooms.flatMap((r) => r.poly.map((q, i) => ({ q, k: `${r.id}:${i}` }))).filter((o) => !skip.includes(o.k)).map((o) => o.q); if (from) all.push(from); all.push(...(this.guide?.rooms || []).flatMap((r) => r.poly));
    for (const q of all) { if (Math.abs(q[0] - p[0]) < bx) { bx = Math.abs(q[0] - p[0]); out[0] = q[0]; G[0] = q; } if (Math.abs(q[1] - p[1]) < by) { by = Math.abs(q[1] - p[1]); out[1] = q[1]; G[1] = q; } }
    for (const r of this.level.rooms) if (!skip.some((k) => k.startsWith(r.id + ":"))) r.poly.forEach((a, i) => { const b = r.poly[(i + 1) % r.poly.length], q = project(p, a, b); if (q.d < T) { if (Math.abs(a[0] - b[0]) < 2 && !G[0]) { out[0] = a[0]; G[0] = a; } if (Math.abs(a[1] - b[1]) < 2 && !G[1]) { out[1] = a[1]; G[1] = a; } } });
    if (!G[0]) out[0] = Math.round(out[0] / 50) * 50; if (!G[1]) out[1] = Math.round(out[1] / 50) * 50;
    this.guides = [G[0] && [out[0], G[0][1], out[0], out[1]], G[1] && [G[1][0], out[1], out[0], out[1]]].filter(Boolean); return out;
  }

  // --------------------------------------------------------------- drawing
  render() {
    this._floors(); if (this.scene) return this._sync();
    const { x, y, s } = this.v, w = this.bd.clientWidth, h = this.bd.clientHeight, px = 1 / s, L = this.level; if (!w) return;
    const col = getComputedStyle(this.el), ink = col.getPropertyValue("--primary-text-color").trim() || "#1c1c1c", acc = col.getPropertyValue("--primary-color").trim() || "#03a9f4", o = [];
    this.svg.setAttribute("viewBox", `${x} ${y} ${w * px} ${h * px}`);
    const g = L.bg, im = this.images[L.id]; if (g && im) o.push(`<image href="${esc(im)}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" opacity="${g.op ?? 0.6}" preserveAspectRatio="none"/>`);
    const step = s > 0.045 ? 500 : 1000; o.push(`<defs><pattern id="gd" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M${step} 0H0V${step}" fill="none" stroke="${ink}" stroke-opacity=".09" stroke-width="${px}"/></pattern></defs><rect x="${x}" y="${y}" width="${w * px}" height="${h * px}" fill="url(#gd)"/>`);
    const P = (a) => a.map((q) => q.map((n) => Math.round(n)).join()).join(" "), sel = this.get(this.sel), trans = im && g ? 0.45 : 0.92;
    for (const r of L.rooms) o.push(`<polygon points="${P(r.poly)}" fill="${TINT[r.floor] || (r.outdoor ? TINT.concrete : TINT.wood)}" fill-opacity="${r.void ? 0.12 : trans}" ${sel === r ? `stroke="${acc}" stroke-width="${6 * px}"` : ""}/>`);
    const cut = compile({ rooms: L.rooms, openings: L.openings, items: [] });
    for (const q of cut.walls) o.push(`<path d="M${q.a.join()}L${q.b.join()}" stroke="${q.rail ? "#8793a3" : "#3c4250"}" stroke-width="${q.rail ? 50 : 130}" stroke-linecap="square"/>`);
    // A void is crossed out, as on an architect's plan.
    for (const r of L.rooms) if (r.void) { const b = bounds(r.poly); o.push(`<path d="M${b.x0},${b.y0}L${b.x1},${b.y1}M${b.x1},${b.y0}L${b.x0},${b.y1}" stroke="${ink}" stroke-opacity=".35" stroke-width="${1.5 * px}" stroke-dasharray="${8 * px} ${6 * px}"/>`); }
    // Dashed: the neighbouring floor, and the stairs that come up from below.
    if (this.guide) {
      for (const r of this.guide.rooms) o.push(`<polygon points="${P(r.poly)}" fill="none" stroke="${acc}" stroke-opacity=".75" stroke-width="${2 * px}" stroke-dasharray="${7 * px} ${5 * px}"/>`);
      for (const i of this.plan.levels[this.levelIx - 1]?.items || []) if (i.type === "stairs" && i.up !== false) { const F = frame(i), st = stairSteps(i); o.push(st.map((q) => `<polygon points="${P(q.q.map((a) => F(a[0], a[1])))}" fill="${acc}" fill-opacity=".14" stroke="${acc}" stroke-opacity=".7" stroke-width="${1.2 * px}"/>`).join("")); }
    }
    for (const q of cut.openings) o.push(this._openingSvg(q, px, sel && sel.id === q.id, acc));
    const under = supports(L.items), deep = (i) => { let n = 0; for (let s = under.get(i.id); s && n < 20; s = under.get(s.id)) n++; return n; };
    for (const i of [...L.items].sort((a, b) => deep(a) - deep(b))) o.push(this._itemSvg(i, px, sel === i, acc, ink, 0, cut));
    for (const r of L.rooms) { const c = r.label || centroid(r.poly), sz = clamp(13 * px, 90, 420); o.push(`<text x="${c[0]}" y="${c[1]}" font-size="${sz}" text-anchor="middle" fill="#20242e" stroke="#fff" stroke-width="${sz * 0.22}" stroke-opacity=".75" paint-order="stroke" font-weight="600">${esc(r.name)}<tspan x="${c[0]}" dy="${sz * 1.15}" font-weight="400" font-size="${sz * 0.82}">${(Math.abs(area(r.poly)) / 1e6).toFixed(1).replace(".", ",")} m²</tspan></text>`); }
    if (this.ghost) o.push(`<g opacity=".65">${this._itemSvg(this.ghost, px, true, acc, ink, 1, cut)}</g>`);
    if (sel && this.sel.kind === "room") {
      { const n = sel.poly.length; sel.poly.forEach((a, i) => { const b = sel.poly[(i + 1) % n], l = dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let an = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; if (an > 90 || an <= -90) an += 180; if (l * s > 46) o.push(`<text x="${m[0]}" y="${m[1]}" transform="rotate(${an} ${m.join()}) translate(0 ${-13 * px})" font-size="${12 * px}" text-anchor="middle" fill="${acc}" stroke="#fff" stroke-width="${3 * px}" paint-order="stroke" font-weight="600">${(l / 1000).toFixed(2).replace(".", ",")} m</text>`); if (l * s > 34) o.push(`<rect x="${m[0] - 7 * px}" y="${m[1] - 7 * px}" width="${14 * px}" height="${14 * px}" rx="${4 * px}" transform="rotate(${an} ${m.join()})" fill="#fff" stroke="${acc}" stroke-width="${2 * px}"/>`); }); sel.poly.forEach((a) => o.push(`<circle cx="${a[0]}" cy="${a[1]}" r="${8 * px}" fill="${acc}" stroke="#fff" stroke-width="${2.5 * px}"/>`)); }
    }
    if (sel && this.sel.kind === "opening") for (const a of [sel.a, sel.b]) o.push(`<circle cx="${a[0]}" cy="${a[1]}" r="${8 * px}" fill="${acc}" stroke="#fff" stroke-width="${2.5 * px}"/>`);
    if (sel && this.sel.kind === "item") { const H = this._handles(sel); o.push(`<path d="M${H.t.join()}L${H.r.join()}" stroke="${acc}" stroke-width="${2 * px}"/><circle cx="${H.r[0]}" cy="${H.r[1]}" r="${9 * px}" fill="#fff" stroke="${acc}" stroke-width="${2.5 * px}"/>`); for (const c of H.g) o.push(`<circle cx="${c[0]}" cy="${c[1]}" r="${8 * px}" fill="${acc}" stroke="#fff" stroke-width="${2.5 * px}"/>`); for (const c of H.c) o.push(`<rect x="${c[0] - 6 * px}" y="${c[1] - 6 * px}" width="${12 * px}" height="${12 * px}" rx="${3 * px}" fill="#fff" stroke="${acc}" stroke-width="${2 * px}"/>`); }
    const d = this.draft;
    if (d?.rect) { const [a, b] = d.rect; o.push(`<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(b[0] - a[0])}" height="${Math.abs(b[1] - a[1])}" fill="${acc}" fill-opacity=".2" stroke="${acc}" stroke-width="${2.5 * px}"/><text x="${(a[0] + b[0]) / 2}" y="${(a[1] + b[1]) / 2}" text-anchor="middle" font-size="${15 * px}" fill="${ink}" font-weight="600">${(Math.abs(b[0] - a[0]) / 1000).toFixed(2)} × ${(Math.abs(b[1] - a[1]) / 1000).toFixed(2)} m</text>`); }
    if (d?.pts) { const q = d.cur ? [...d.pts, d.cur] : d.pts; o.push(`<polyline points="${P(q)}" fill="${acc}" fill-opacity=".12" stroke="${acc}" stroke-width="${3 * px}"/>`); d.pts.forEach((a, i) => o.push(`<circle cx="${a[0]}" cy="${a[1]}" r="${(i ? 6 : 10) * px}" fill="${i ? acc : "#fff"}" stroke="${acc}" stroke-width="${3 * px}"/>`)); }
    for (const q of (this.drag && this.guides) || (d?.cur && this.guides) || []) o.push(`<path d="M${q[0]},${q[1]}L${q[2]},${q[3]}" stroke="#ff4d8d" stroke-width="${1.5 * px}" stroke-dasharray="${6 * px} ${4 * px}"/>`);
    this.svg.innerHTML = o.join("");
  }
  _openingSvg(q, px, on, acc) {
    const c = on ? acc : { window: "#4aa3df", french: "#4aa3df", door: "#b07a45", garage: "#7c8796", passage: "#9aa3b2" }[q.type] || "#999", w = q.type === "passage" ? 40 : q.type === "door" ? 60 : 110; let s = `<path d="M${q.a.join()}L${q.b.join()}" stroke="${c}" stroke-width="${w}" ${q.type === "passage" ? `stroke-dasharray="120 90"` : ""}/>`;
    if (q.type === "door") { const n = q.leaves || (q.l > 1300 ? 2 : 1), l = q.l / n; for (let i = 0; i < n; i++) { const b = n > 1 ? (i > 0) !== (q.hinge === "b") : q.hinge === "b", h = n > 1 ? (b ? q.b : q.a) : b ? q.b : q.a, e = n > 1 ? q.mid : b ? q.a : q.b, t = [h[0] + q.n[0] * l, h[1] + q.n[1] * l]; const sw = (e[0] - h[0]) * (t[1] - h[1]) - (e[1] - h[1]) * (t[0] - h[0]) > 0 ? 1 : 0; s += `<path d="M${h.join()}L${t.join()}A${l},${l} 0 0 ${1 - sw} ${e.join()}" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-width="${Math.max(22, 1.5 * px)}"/>`; } }
    if (q.sensor || q.cover || q.lock) s += `<circle cx="${q.mid[0]}" cy="${q.mid[1]}" r="${5 * px}" fill="#2ebd6b" stroke="#fff" stroke-width="${1.5 * px}"/>`;
    return s;
  }
  _itemSvg(i, px, on, acc, ink, ghost, cut) {
    const def = CATALOG[i.type]; if (!def) return ""; const [w, d] = this._dims(i), lit = def.g === "light" || def.g === "sensor", round = lit || ["table_round", "speaker", "humidifier", "plant", "vacuum", "purifier", "fan"].includes(i.type), c = lit ? "#ffc24d" : i.color || (def.g === "furniture" || def.g === "kitchen" || def.g === "bath" ? "#ffffff" : "#aebfe6"), sw = `stroke="${on ? acc : "#4a5162"}" stroke-width="${(on ? 2.5 : 1.3) * px}"`;
    const body = i.type === "pendant" ? pendantLamps({ ...i, w, d }).lamps.map((l) => `<circle cx="${l.u}" cy="${l.v}" r="${l.r}" fill="${c}" fill-opacity=".9" ${sw}/>`).join("") : i.type === "stairs" ? this._stairSvg({ ...i, w, d }, c, sw, px) : def.blocks ? this._blocksSvg({ ...i, w, d }, c, sw) : round ? `<ellipse rx="${w / 2}" ry="${d / 2}" fill="${c}" fill-opacity=".9" ${sw}/>` : `<rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" rx="${Math.min(60, d * 0.15)}" fill="${c}" fill-opacity=".9" ${sw}/><path d="M${-w / 2},${-d / 2}h${w}" stroke="${on ? acc : "#4a5162"}" stroke-width="${3 * px}"/>`;
    const show = Math.max(w, d) / px > 58 || on, linked = i.entity || i.asleep, shot = i.type === "projector" && cut ? pictureOf(i, cut) : null;
    return `<g transform="translate(${i.x} ${i.y}) rotate(${i.rot || 0})">${body}${i.type === "camera" ? `<path d="M0,0L-420,620H420Z" fill="#7aa7ff" fill-opacity=".35"/>` : ""}${shot ? `<path d="M0,${d / 2}L${-shot.w / 2},${shot.d}H${shot.w / 2}Z" fill="#7aa7ff" fill-opacity=".18" pointer-events="none"/><path d="M${-shot.w / 2},${shot.d}h${shot.w}" stroke="#5b8cff" stroke-width="${4 * px}"/>` : ""}${linked ? `<circle cx="${w / 2}" cy="${-d / 2}" r="${5 * px}" fill="#2ebd6b" stroke="#fff" stroke-width="${1.5 * px}"/>` : ""}</g>${show && !ghost ? `<text x="${i.x}" y="${i.y + 4 * px}" font-size="${11 * px}" text-anchor="middle" fill="#20242e" stroke="#fff" stroke-width="${2.5 * px}" stroke-opacity=".8" paint-order="stroke">${esc(i.name || nm(def.n))}</text>` : ""}`;
  }
  /** Steps, and an arrow that points up. */
  /** The real shape of an object made of several parts. */
  _blocksSvg(i, c, sw) {
    const b = CATALOG[i.type].blocks(i), P = (q) => q.map((a) => a.map(Math.round).join()).join(" ");
    const backs = CATALOG[i.type].parts({ ...i, on: 0 }).filter((p) => p.z1 > 500);
    return b.map((q) => `<polygon points="${P(q)}" fill="${c}" fill-opacity=".9" ${sw}/>`).join("") + backs.map((p) => `<polygon points="${P(p.q)}" fill="#4a5162" fill-opacity=".22"/>`).join("");
  }
  _stairSvg(i, c, sw, px) {
    const st = stairSteps(i), mid = st.map((s) => centroid(s.q)), n = mid.length, a = mid[n - 1], b = mid[n - 2], an = Math.atan2(a[1] - b[1], a[0] - b[0]), tip = (t) => `L${a[0] - Math.cos(an + t) * 150},${a[1] - Math.sin(an + t) * 150}`;
    return st.map((s) => `<polygon points="${s.q.map((q) => q.join()).join(" ")}" fill="${c}" fill-opacity=".9" ${sw}/>`).join("") + st.map((s) => railEdges(i, s).flat().map(([j]) => `<path d="M${s.q[j].join()}L${s.q[(j + 1) % 4].join()}" stroke="#4a5162" stroke-width="${Math.max(60, 3 * px)}" stroke-linecap="round"/>`).join("")).join("") + `<path d="M${mid.map((q) => q.join()).join("L")}M${a.join()}${tip(0.6)}M${a.join()}${tip(-0.6)}" fill="none" stroke="#4a5162" stroke-width="${1.8 * px}"/>`;
  }
  _dims(i) { const c = CATALOG[i.type], s = c.size ? c.size(i) : c.s; return [i.w || s[0], i.d || s[1]]; }
  _handles(i) { const [w, d] = this._dims(i), F = frame(i), out = 30 / this.v.s; return { c: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => F((a * w) / 2, (b * d) / 2)), t: F(0, d / 2), r: F(0, d / 2 + out), g: (CATALOG[i.type].grips?.({ ...i, w, d }) || []).map((q) => F(...q.at)) }; }

  // ------------------------------------------------------------ interaction
  hit(p) {
    const T = 14 / this.v.s, s = this.get(this.sel), L = this.level;
    if (s && this.sel.kind === "room") { const n = s.poly.length; for (let i = 0; i < n; i++) if (dist(p, s.poly[i]) < T) return { h: "vertex", i }; for (let i = 0; i < n; i++) { const a = s.poly[i], b = s.poly[(i + 1) % n]; if (dist(p, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) < T && dist(a, b) * this.v.s > 34) return { h: "edge", i }; } }
    if (s && this.sel.kind === "opening") for (const e of ["a", "b"]) if (dist(p, s[e]) < T) return { h: "end", e };
    if (s && this.sel.kind === "item") { const H = this._handles(s); if (dist(p, H.r) < T) return { h: "rot" }; const g = H.g.findIndex((q) => dist(p, q) < T); if (g >= 0) return { h: "grip", g }; const c = H.c.findIndex((q) => dist(p, q) < T * 0.8); if (c >= 0) return { h: "size", c }; }
    const under = supports(L.items), items = L.items.map((i) => { const [w, d] = this._dims(i), a = (-(i.rot || 0) * Math.PI) / 180, X = p[0] - i.x, Y = p[1] - i.y, u = X * Math.cos(a) - Y * Math.sin(a), v = X * Math.sin(a) + Y * Math.cos(a), m = Math.max(0, 16 / this.v.s - Math.min(w, d) / 2); const bl = CATALOG[i.type].blocks; return (bl ? bl({ ...i, w, d }).some((q) => inside([u, v], q)) : Math.abs(u) < w / 2 + m && Math.abs(v) < d / 2 + m) ? { i, a: w * d } : null; }).filter(Boolean).sort((a, b) => a.a - b.a);
    const flat = (i) => CATALOG[i.type].flat && !CATALOG[i.type].fx; let it = items.find((q) => !flat(q.i));
    // What stands on top is taken first.
    for (let up = it; up; up = items.find((q) => under.get(q.i.id) === it.i)) it = up;
    if (it) return { sel: { kind: "item", id: it.i.id } };
    const op = L.openings.map((o) => ({ o, d: project(p, o.a, o.b).d })).sort((a, b) => a.d - b.d)[0]; if (op && op.d < Math.max(90, T)) return { sel: { kind: "opening", id: op.o.id } };
    if (items[0]) return { sel: { kind: "item", id: items[0].i.id } };
    const r = L.rooms.filter((q) => inside(p, q.poly)).sort((a, b) => Math.abs(area(a.poly)) - Math.abs(area(b.poly)))[0]; return r ? { sel: { kind: "room", id: r.id } } : null;
  }
  _events() {
    const pts = new Map(), b = this.bd; let pinch = 0, last = 0, lastAt = [0, 0];
    b.addEventListener("wheel", (e) => { e.preventDefault(); const r = b.getBoundingClientRect(); this.zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    this.svg.addEventListener("pointerdown", (e) => {
      this.svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { if (this.drag?.done) this._cancel(); this.drag = null; pinch = 0; return; }
      const p = this.pos(e), tap = Date.now(); this.down = p; this.guides = []; const dbl = tap - last < 380 && dist(lastAt, [e.clientX, e.clientY]) < 12; last = tap; lastAt = [e.clientX, e.clientY]; this.pdrag = { pan: 1, c: [e.clientX, e.clientY], v: { ...this.v } };
      if (e.button === 1 || this.tool === "settings") { this.drag = this.pdrag; return; }
      if (this.tool === "rect") { const q = this.snap(p); this.draft = { rect: [q, q] }; this.drag = { t: "rect" }; return; }
      if (this.tool === "floormove") { this.mark(); this.drag = { t: "floor", base: JSON.parse(JSON.stringify(this.level)) }; return; }
      if (this.tool === "picmove" && this.level.bg) { this.mark(); this.drag = { t: "pic", o: { ...this.level.bg } }; return; }
      if (this.tool !== "select") { this.drag = { t: "tap" }; return; }
      const h = this.hit(p);
      if (!h) { this.drag = { ...this.pdrag, empty: 1 }; return; }
      if (h.h) {
        if (h.h === "edge" && dbl) { this.edit(() => { const r = this.get(this.sel), a = r.poly[h.i], c = r.poly[(h.i + 1) % r.poly.length]; r.poly.splice(h.i + 1, 0, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]); }); this.drag = null; return; }
        this.drag = { t: h.h, ...h, base: JSON.parse(JSON.stringify(this.level)) };
      } else {
        const same = this.sel?.id === h.sel.id; if (!same) { this.sel = h.sel; this.render(); this.inspect(!this.sm); }
        this.drag = { t: "move", base: JSON.parse(JSON.stringify(this.level)), lock: h.sel.kind === "room" && !same };
      }
    });
    this.svg.addEventListener("pointermove", (e) => {
      const q = pts.get(e.pointerId), p = this.pos(e);
      if (!q) { if (this.ghost) this._ghostAt(p); if (this.draft?.pts) { this.draft.cur = this._polySnap(p); this.render(); } return; }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, c] = [...pts.values()], d = Math.hypot(a[0] - c[0], a[1] - c[1]), r = b.getBoundingClientRect(), mx = (a[0] + c[0]) / 2 - r.left, my = (a[1] + c[1]) / 2 - r.top; if (pinch) { this.v.x -= (mx - pinch.x) / this.v.s; this.v.y -= (my - pinch.y) / this.v.s; this.zoomAt(d / pinch.d, mx, my); } pinch = { d, x: mx, y: my }; return; }
      const D = this.drag; if (!D) return; const far = Math.hypot((p[0] - this.down[0]) * this.v.s, (p[1] - this.down[1]) * this.v.s) > 5 || D.on;
      if (D.pan) { D.on = far; if (far) { this.v.x = D.v.x - (e.clientX - D.c[0]) / D.v.s; this.v.y = D.v.y - (e.clientY - D.c[1]) / D.v.s; this.render(); } return; }
      if (D.t === "rect") { this.draft.rect[1] = this.snap(p); this.render(); return; }
      if (D.t === "tap") { if (this.ghost) this._ghostAt(p); return; }
      if (D.t === "floor") { this._moveLevel(D, p); D.done = 1; this.render(); return; }
      if (D.t === "pic") { this.level.bg.x = D.o.x + p[0] - this.down[0]; this.level.bg.y = D.o.y + p[1] - this.down[1]; D.done = 1; this.render(); return; }
      if (!far) return; if (D.lock) { this.drag = { ...this.pdrag, on: 1 }; return; }
      if (!D.done) { this.past.push(JSON.stringify({ ...this.plan, levels: this.plan.levels.map((l, i) => (i === this.levelIx ? D.base : l)) })); this.future = []; D.done = 1; } D.on = 1; this._dragTo(D, p); this.render();
    });
    const up = (e) => { this._rest();
      if (!pts.delete(e.pointerId)) return; const D = this.drag, p = this.pos(e); if (pts.size) { this.drag = null; return; } this.drag = null; this.guides = []; if (!D) return;
      if (e.type === "pointercancel") { this.draft = null; this.render(); return; }
      if (D.pan) { if (D.empty && !D.on) { this.sel = null; this.render(); this.inspect(); } return; }
      if (D.t === "rect") return this._endRect(); if (D.t === "tap") return this._tap(p);
      if (D.done) this.commit(); else if (D.t === "move" && this.sel) this.inspect(true); else this.render();
    };
    this.svg.addEventListener("pointerup", up); this.svg.addEventListener("pointercancel", up);
  }
  _cancel() { const p = JSON.parse(this.past.pop()); Object.assign(this.plan, p); this.render(); }

  _dragTo(D, p) {
    const s = this.get(this.sel), B = D.base, dx = p[0] - this.down[0], dy = p[1] - this.down[1], kind = this.sel.kind; if (!s) return;
    const near = (a, b) => dist(a, b) < 6, linked = (q) => q.id === s.id || (!s.free && !q.free); // A detached room moves its corners alone.
    if (D.t === "vertex" || D.t === "edge") {
      const r = B.rooms.find((q) => q.id === s.id), n = r.poly.length, a = r.poly[D.i], b = r.poly[(D.i + 1) % n]; let to, onIt;
      if (D.t === "vertex") { const skip = B.rooms.flatMap((q) => q.poly.map((v, i) => (near(v, a) ? `${q.id}:${i}` : null))).filter(Boolean); const v = this.snap(p, skip); to = [v[0] - a[0], v[1] - a[1]]; onIt = (q) => near(q, a); }
      else { const l = dist(a, b), nn = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], skip = B.rooms.flatMap((q) => q.poly.map((v, i) => (project(v, a, b).d < 6 ? `${q.id}:${i}` : null))).filter(Boolean), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k0 = dx * nn[0] + dy * nn[1], v = this.snap([m[0] + nn[0] * k0, m[1] + nn[1] * k0], skip), k = (v[0] - m[0]) * nn[0] + (v[1] - m[1]) * nn[1]; to = [nn[0] * k, nn[1] * k]; onIt = (q) => project(q, a, b).d < 6; }
      this.level.rooms.forEach((q) => { const o = B.rooms.find((z) => z.id === q.id); if (o && linked(o)) q.poly = o.poly.map((v) => (onIt(v) ? [Math.round(v[0] + to[0]), Math.round(v[1] + to[1])] : v)); });
      const e0 = D.t === "edge" ? [[a, b]] : [[a, r.poly[(D.i + n - 1) % n]], [a, b]];
      this.level.openings.forEach((o) => { const q = B.openings.find((z) => z.id === o.id); if (!q) return; const m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], on = e0.find(([c, d]) => project(m, c, d).d < 60); if (!on) return; if (D.t === "edge") { o.a = [q.a[0] + to[0], q.a[1] + to[1]]; o.b = [q.b[0] + to[0], q.b[1] + to[1]]; } else { const c = [on[0][0] + to[0], on[0][1] + to[1]], d = on[1], l0 = dist(on[0], d) || 1, l1 = dist(c, d) || 1, u = [(c[0] - d[0]) / l1, (c[1] - d[1]) / l1], t = (z) => clamp(dist(z, d), 0, l1); const A = t(q.a), Z = t(q.b); o.a = [d[0] + u[0] * A, d[1] + u[1] * A]; o.b = [d[0] + u[0] * Z, d[1] + u[1] * Z]; void l0; } });
      return;
    }
    if (D.t === "end") { const o = B.openings.find((q) => q.id === s.id), keep = D.e === "a" ? o.b : o.a, w = nearestWall([(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], this.lines); if (!w) return; const q = project(p, w.wall.a, w.wall.b).p, l = dist(q, keep); if (l < 250) return; const r = Math.round(l / 10) * 10, u = [(q[0] - keep[0]) / l, (q[1] - keep[1]) / l]; s[D.e] = [keep[0] + u[0] * r, keep[1] + u[1] * r]; return; }
    if (D.t === "rot") { const a = (Math.atan2(p[1] - s.y, p[0] - s.x) * 180) / Math.PI - 90; s.rot = (((Math.round(a / 15) * 15) % 360) + 360) % 360; this._bring(B.items, s, (D.on2 ||= carried(B.items, s.id))); return; }
    if (D.t === "grip") { const o = B.items.find((q) => q.id === s.id), [w, d] = this._dims(o), a = ((o.rot || 0) * Math.PI) / 180, X = p[0] - o.x, Y = p[1] - o.y; Object.assign(s, CATALOG[o.type].grips({ ...o, w, d })[D.g].set(X * Math.cos(a) + Y * Math.sin(a), -X * Math.sin(a) + Y * Math.cos(a))); return; }
    if (D.t === "size") { const o = B.items.find((q) => q.id === s.id), H = this._handles(o), c = H.c[(D.c + 2) % 4], a = ((o.rot || 0) * Math.PI) / 180, X = p[0] - c[0], Y = p[1] - c[1], u = X * Math.cos(a) + Y * Math.sin(a), v = -X * Math.sin(a) + Y * Math.cos(a), w = Math.max(100, Math.round(Math.abs(u) / 10) * 10), d = Math.max(50, Math.round(Math.abs(v) / 10) * 10), su = Math.sign(u) || 1, sv = Math.sign(v) || 1; s.w = w; s.d = d; s.x = c[0] + ((su * w) / 2) * Math.cos(a) - ((sv * d) / 2) * Math.sin(a); s.y = c[1] + ((su * w) / 2) * Math.sin(a) + ((sv * d) / 2) * Math.cos(a); return; }
    if (kind === "item") { const o = B.items.find((q) => q.id === s.id); s.x = Math.round((o.x + dx) / 10) * 10; s.y = Math.round((o.y + dy) / 10) * 10; D.on2 ||= carried(B.items, s.id); const go = () => this._bring(B.items, s, D.on2); this._hover(s, [o.x + dx, o.y + dy], false, () => { go(); this.render(); }); go(); return; }
    if (kind === "opening") { const o = B.openings.find((q) => q.id === s.id), l = dist(o.a, o.b); this._onWall(s, [(o.a[0] + o.b[0]) / 2 + dx, (o.a[1] + o.b[1]) / 2 + dy], l); return; }
    const o = B.rooms.find((q) => q.id === s.id), k = o.poly.map((_, i) => `${s.id}:${i}`); let best = null;
    o.poly.forEach((v) => { const t = [v[0] + dx, v[1] + dy], q = this.snap(t, k), g = this.guides.length; if (!best || g > best.g) best = { g, d: [q[0] - v[0], q[1] - v[1]], G: this.guides }; }); this.guides = best.G; const [mx, my] = best.d;
    s.poly = o.poly.map((v) => [v[0] + mx, v[1] + my]); if (o.label) s.label = [o.label[0] + mx, o.label[1] + my];
    this.level.items.forEach((i) => { const q = B.items.find((z) => z.id === i.id); if (q && inside([q.x, q.y], o.poly)) { i.x = q.x + mx; i.y = q.y + my; } });
    this.level.openings.forEach((i) => { const q = B.openings.find((z) => z.id === i.id); if (!q) return; const m = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2]; if (o.poly.some((v, j) => project(m, v, o.poly[(j + 1) % o.poly.length]).d < 60)) { i.a = [q.a[0] + mx, q.a[1] + my]; i.b = [q.b[0] + mx, q.b[1] + my]; } });
  }
  /** Slide an opening along the closest wall. */
  _onWall(o, p, l) { const w = nearestWall(p, this.lines); if (!w) return false; const L = dist(w.wall.a, w.wall.b), u = w.wall.u, len = Math.min(l, L - 60); if (len < 200) return false; let t = (w.p[0] - w.wall.a[0]) * u[0] + (w.p[1] - w.wall.a[1]) * u[1]; t = clamp(Math.round(t / 10) * 10, len / 2 + 30, L - len / 2 - 30); o.a = [w.wall.a[0] + u[0] * (t - len / 2), w.wall.a[1] + u[1] * (t - len / 2)]; o.b = [w.wall.a[0] + u[0] * (t + len / 2), w.wall.a[1] + u[1] * (t + len / 2)]; return w.d; }
  /** Put the back of an object against a nearby wall. */
  _stick(i, turn) {
    // On a piece of furniture, the object lines up with it instead of the wall.
    const under = supports([...this.level.items.filter((q) => q.id !== i.id), i]).get(i.id);
    if (under) { if (turn) i.rot = under.rot || 0; if (CATALOG[under.type].g === "home" && CATALOG[i.type].g === "home" && dist([under.x, under.y], [i.x, i.y]) < 250) { i.x = under.x; i.y = under.y; i.rot = under.rot || 0; } return; }
    const def = CATALOG[i.type]; if (["light"].includes(def.g) && !["led_strip", "wall_light"].includes(i.type) || def.flat || def.free || def.g === "sport" || ["chair", "office_chair", "table", "table_round", "coffee_table", "island", "vacuum", "camera", "smoke", "car", "pillar", "plant"].includes(i.type)) return;
    const w = nearestWall([i.x, i.y], this.lines); if (!w || w.d < 1) return; const [, d] = this._dims(i), n = [(i.x - w.p[0]) / w.d, (i.y - w.p[1]) / w.d], a = (Math.atan2(-n[0], n[1]) * 180) / Math.PI, gap = 65 + d / 2, near = Math.abs(w.d - gap) < Math.max(60, Math.min(120, 6 / this.v.s));
    if (Math.abs(n[0] * w.wall.u[0] + n[1] * w.wall.u[1]) > 0.05) return;
    if (turn && w.d < gap + 400) i.rot = ((Math.round(a) % 360) + 360) % 360;
    const diff = Math.abs(((((i.rot || 0) - a + 540) % 360) + 360) % 360 - 180); if ((near || (turn && w.d < gap + 200)) && diff < 3) { i.x = Math.round(w.p[0] + n[0] * gap); i.y = Math.round(w.p[1] + n[1] * gap); }
  }
  /** What stands on an object goes with it. */
  _bring(items, i, ids) { const o = items.find((q) => q.id === i.id); if (o && ids.length) follow(o, i, this.level.items.filter((q) => ids.includes(q.id)), items); }
  /** An object follows the pointer freely; it only sticks once the pointer has rested. */
  _hover(i, p, turn, done) {
    const h = this._hv; if (h?.i === i && h.stuck && dist(h.p, p) < Math.max(40, 9 / this.v.s)) { Object.assign(i, h.stuck); return; }
    this._rest(); const n = (this._hv = { i, p }); n.t = setTimeout(() => { if (this._hv !== n) return; this._stick(i, turn); n.stuck = { x: i.x, y: i.y, ...(i.rot != null ? { rot: i.rot } : {}) }; done(); }, 350);
  }
  _rest() { clearTimeout(this._hv?.t); this._hv = null; }
  _ghostAt(p, tap) {
    // A mouse has already shown where it goes; a finger has not.
    if (tap && this._gp && dist(this._gp, p) < 6 / this.v.s) { this._rest(); return; }
    this.ghost.x = Math.round(p[0] / 10) * 10; this.ghost.y = Math.round(p[1] / 10) * 10;
    if (tap) { this._rest(); this._stick(this.ghost, true); } else { this._gp = p; this._hover(this.ghost, p, true, () => this.render()); }
    this.render();
  }
  _polySnap(p) { const d = this.draft, l = d.pts[d.pts.length - 1], q = this.snap(p, [], l), f = d.pts[0]; return d.pts.length > 2 && dist(p, f) < 16 / this.v.s ? [...f] : q; }
  _endRect() {
    const [a, b] = this.draft.rect; this.draft = null; const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]); if (x1 - x0 < 400 || y1 - y0 < 400) return this.render();
    this.addRoom([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  }
  addRoom(poly) { const id = uid(); this.edit(() => { this.level.rooms.push({ id, name: `${tr("newRoom")} ${this.level.rooms.length + 1}`, poly, floor: "wood" }); this.sel = { kind: "room", id }; }, true); this.inspect(true); }
  _tap(p) {
    const t = this.tool;
    if (t === "poly") { const d = (this.draft ||= { pts: [] }), q = d.pts.length ? this._polySnap(p) : this.snap(p); if (d.pts.length > 2 && dist(q, d.pts[0]) < 2) { this.draft = null; const c = d.pts; if (Math.abs(area(c)) > 2e5) this.addRoom(c); return this.render(); } if (!d.pts.length || dist(q, d.pts[d.pts.length - 1]) > 50) d.pts.push(q); d.cur = null; return this.render(); }
    if (t === "place" && this.ghost) { this._ghostAt(p, true); this._gp = null; const i = { ...this.ghost, id: uid() }; this.edit(() => { this.level.items.push(i); this.sel = { kind: "item", id: i.id }; }, true); const s = this.sel; this.setTool("select"); this.sel = s; this.render(); return this.inspect(true); }
    if (t === "scale") { const d = (this.draft ||= { pts: [] }); d.pts.push(p); this.render(); if (d.pts.length === 2) this._scale(d.pts); return; }
    if (t === "calib") return this._calib(p);
    if (t === "passage") return this._passage(p);
    if (OPEN_W[t]) { const o = { id: uid(), type: t }, d = this._onWall(o, p, OPEN_W[t]); if (d === false || d > Math.max(500, 40 / this.v.s)) return this.toast(tr("helpOpening")); this.edit(() => { this.level.openings.push(o); this.sel = { kind: "opening", id: o.id }; }, true); const s = this.sel; this.setTool("select"); this.sel = s; this.render(); return this.inspect(true); }
  }
  _passage(p) {
    const w = nearestWall(p, this.lines), c = compile(this.level); if (!w || w.d > Math.max(500, 40 / this.v.s)) return this.toast(tr("helpPassage"));
    const u = w.wall.u, n = [-u[1], u[0]], at = (q) => [c.roomAt([q[0] + n[0] * 160, q[1] + n[1] * 160]), c.roomAt([q[0] - n[0] * 160, q[1] - n[1] * 160])], [A, B] = at(w.p); if (!A || !B || A === B || A.outdoor || B.outdoor) return this.toast(tr("helpPassage"));
    const go = (d) => { let q = w.p, k = 0; while (k < 40000) { const m = [q[0] + u[0] * d * 20, q[1] + u[1] * d * 20], [x, y] = at(m); if (x !== A || y !== B) break; q = m; k += 20; } return [q[0] - u[0] * d * 70, q[1] - u[1] * d * 70]; };
    const o = { id: uid(), type: "passage", a: go(-1), b: go(1) }; if (dist(o.a, o.b) < 200) return; this.edit(() => { this.level.openings.push(o); }); this.setTool("select");
  }
  remove() { const k = { room: "rooms", opening: "openings", item: "items" }[this.sel.kind], id = this.sel.id; this.edit(() => { this.level[k] = this.level[k].filter((o) => o.id !== id); if (k === "rooms") { const ls = this.lines; this.level.openings = this.level.openings.filter((o) => { const w = nearestWall([(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], ls); return w && w.d < 60; }); } this.sel = null; }); }

  // ------------------------------------------------------------- inspector
  inspect(open) {
    const I = this.in, s = this.get(this.sel), top = `${this.tool}${this.sel?.id}`; I.textContent = ""; if (top !== this._top) { this._top = top; I.scrollTop = 0; } const p = ["object", "picture", "settings", "roof"].includes(this.tool);
    I.classList.toggle("open", !!(p || (s && open !== false)));
    if (this.tool === "object") return this._catalog(); if (["picture", "scale", "picmove"].includes(this.tool)) return this._picture(); if (this.tool === "settings") return this._settings(); if (this.tool === "roof") return this._roof();
    if (!s) { if (!this.sm) { mk("h2", "", I, this.level.name); mk("p", "mu", I, tr("helpSelect")); } return; }
    ({ room: () => this._room(s), opening: () => this._opening(s), item: () => this._item(s) })[this.sel.kind]();
  }
  title(t, ic) { const h = mk("h2", "", this.in); if (ic) icon(ic, h); mk("span", "", h, t); const b = mk("button", "", h); icon("mdi:close", b); b.title = tr("close"); b.setAttribute("aria-label", tr("close")); b.onclick = () => { this.sel = null; this.setTool("select"); }; }
  field(label, parent = this.in) { const f = mk("label", "f", parent); mk("span", "", f, label); return f; }
  text(label, v, set, o = {}) { const i = mk("input", "", this.field(label, o.parent)); i.type = o.type || "text"; i.value = v ?? ""; if (o.type === "number") i.inputMode = "decimal"; if (o.ph) i.placeholder = o.ph; i.onchange = () => { let n = i.value; if (o.type === "number") { n = parseFloat(n.replace(",", ".")); if (isNaN(n)) { n = undefined; if (!o.empty) { i.value = v; return; } } } this.edit(() => set(n), o.keep !== false); }; return i; }
  color(label, o, key, def) {
    const f = this.field(label), c = mk("input", "", f); c.type = "color"; c.value = o[key] || def; c.onchange = () => this.edit(() => (o[key] = c.value));
    if (o[key]) { const b = mk("button", "", f, ` ${tr("reset")}`); b.style.cssText = "margin-left:12px;text-decoration:underline"; b.onclick = (e) => { e.preventDefault(); this.edit(() => delete o[key]); }; }
  }
  choice(label, v, opts, set, parent) { const i = mk("select", "", this.field(label, parent)); for (const [k, t] of opts) { const o = mk("option", "", i, t); o.value = k; } i.value = v ?? ""; i.onchange = () => this.edit(() => set(i.value)); return i; }
  check(label, v, set) { const f = mk("label", "ck", this.in), i = mk("input", "", f); i.type = "checkbox"; i.checked = !!v; mk("span", "", f, label); i.onchange = () => this.edit(() => set(i.checked)); }
  button(t, fn, cls = "", ic) { const b = mk("button", `bt ${cls}`, this.in); if (ic) icon(ic, b); mk("span", "", b, t); b.onclick = fn; return b; }
  pick(label, v, domains, dc, set) {
    const f = mk("div", "f", this.in); mk("span", "", f, label); const st = this.hass.states[v], b = mk("button", `pk ${v ? "" : "no"}`, f); mk("span", "", b, v ? st?.attributes.friendly_name || v : tr("none")); icon("mdi:menu-down", b); b.setAttribute("aria-label", label);
    b.onclick = async () => { const r = await this.pickEntity(label, domains, dc, v); if (r !== undefined) this.edit(() => set(r || undefined)); };
  }
  areaOf(id) { const e = this.hass.entities?.[id]; return e?.area_id || (e?.device_id && this.hass.devices?.[e.device_id]?.area_id) || null; }

  _room(r) {
    this.title(r.name || tr("newRoom"), "mdi:floor-plan");
    const n = this.text(tr("name"), r.name, (v) => (r.name = v)); if (/^(Pièce|Room) \d+$/.test(r.name) && !this.sm) setTimeout(() => n.select?.(), 60);
    this.choice(tr("floor"), r.floor || "wood", ["wood", "tiles", "carpet", "concrete", "deck", "grass"].map((k) => [k, tr(k)]), (v) => (r.floor = v));
    this.check(tr("outdoor"), r.outdoor, (v) => (r.outdoor = v)); if (r.outdoor) this.check(tr("covered"), r.covered, (v) => (r.covered = v));
    if (!r.outdoor && !r.void) this.check(tr("tall"), r.tall, (v) => { r.tall = v || undefined; this.inspect(true); }); if (r.tall && !r.outdoor && !r.void) this.check(tr("beams"), r.beams !== false, (v) => (r.beams = v ? undefined : false)); if (!r.outdoor && !r.tall && this.levelIx) this.check(tr("voidRoom"), r.void, (v) => (r.void = v || undefined)); if (r.void) mk("p", "mu", this.in, tr("voidHelp"));
    if (this.level.rooms.length > 1) { this.check(tr("freeRoom"), r.free, (v) => (r.free = v || undefined)); if (r.free) mk("p", "mu", this.in, tr("freeHelp")); }
    if (!r.outdoor && !r.void) { this.check(tr("ufh"), r.ufh, (v) => { r.ufh = v || undefined; if (v) r.heater ||= this._heaterOf(r.area); this.inspect(true); }); if (r.ufh) { this.pick(tr("heater"), r.heater, HEATERS, null, (v) => (r.heater = v)); mk("p", "mu", this.in, tr("ufhHelp")); } }
    const A = Object.values(this.hass.areas || {}).sort((a, b) => a.name.localeCompare(b.name));
    if (A.length) { this.choice(tr("area"), r.area || "", [["", tr("none")], ...A.map((a) => [a.area_id, a.name])], (v) => { r.area = v || undefined; if (v) this._linkArea(r, A.find((a) => a.area_id === v)); }); if (r.area) this.button(tr("addArea"), () => this._fillArea(r), "p", "mdi:auto-fix"); }
    this.pick(tr("tempEntity"), r.temp, ["sensor"], "temperature", (v) => (r.temp = v)); this.pick(tr("humEntity"), r.hum, ["sensor"], "humidity", (v) => (r.hum = v)); this.pick(tr("motionEntity"), r.motion, ["binary_sensor"], "motion", (v) => (r.motion = v));
    this.button(tr("delete"), () => this.remove(), "d", "mdi:delete-outline");
  }
  /** The thermostat of an area, the one of the floor first. */
  _heaterOf(area) { if (!area) return; const S = this.hass.states, ids = Object.keys(S).filter((i) => i.startsWith("climate.") && this.areaOf(i) === area); return ids.find((i) => isFloorHeat(i, S[i].attributes.friendly_name)) || (ids.length === 1 && guessType(ids[0], S[ids[0]]) === "radiator" ? ids[0] : undefined); }
  _linkArea(r, a) {
    if (/^(Pièce|Room) \d+$/.test(r.name)) r.name = a.name; const S = this.hass.states, ids = Object.keys(S).filter((i) => this.areaOf(i) === a.area_id);
    r.temp ||= a.temperature_entity_id || ids.find((i) => S[i].attributes.device_class === "temperature" && !/cpu|gpu|proc|disk|target|consigne|chip|device_temp/i.test(i)); r.hum ||= a.humidity_entity_id || ids.find((i) => S[i].attributes.device_class === "humidity"); r.motion ||= ids.find((i) => ["motion", "occupancy", "presence"].includes(S[i].attributes.device_class));
  }
  _fillArea(r) {
    const S = this.hass.states, floor = !r.outdoor && !r.void && !r.ufh && Object.keys(S).find((i) => i.startsWith("climate.") && this.areaOf(i) === r.area && isFloorHeat(i, S[i].attributes.friendly_name)), used = new Set(this.plan.levels.flatMap((l) => l.items.map((i) => i.entity)).concat(r.motion, this.plan.levels.flatMap((l) => l.rooms.map((q) => q.ufh && q.heater)), floor)), seen = new Set(), add = [];
    for (const id of Object.keys(S)) { const e = this.hass.entities?.[id]; if (this.areaOf(id) !== r.area || used.has(id) || e?.hidden || e?.entity_category) continue; const t = guessType(id, S[id]); if (!t) continue; const k = `${e?.device_id || id}:${t}`; if (e?.device_id && t !== "ceiling" && seen.has(k)) continue; seen.add(k); add.push([t, id]); }
    if (!add.length && !floor) return this.toast(tr("nothingToAdd")); const b = bounds(r.poly), spots = []; for (let y = b.y0 + 450; y < b.y1 - 250; y += 600) for (let x = b.x0 + 450; x < b.x1 - 250; x += 600) if (inside([x, y], r.poly) && !this.level.items.some((i) => dist([i.x, i.y], [x, y]) < 420)) spots.push([x, y]);
    this.edit(() => { if (floor) { r.ufh = true; r.heater = floor; } add.forEach(([t, id], n) => { const q = t === "ceiling" && n === 0 ? centroid(r.poly) : spots[Math.floor(((n + 0.5) * spots.length) / add.length)] || centroid(r.poly), i = { id: uid(), type: t, x: Math.round(q[0]), y: Math.round(q[1]), entity: id }; if (t === "vacuum") i.map = this._mapFor(); if (spots.length) this._stick(i, true); this.level.items.push(i); }); }); this.toast(`${add.length + (floor ? 1 : 0)} ${tr("added")}`); if (floor) this.inspect(true);
  }
  _opening(o) {
    this.title(tr(o.type), { door: "mdi:door", garage: "mdi:garage-variant", passage: "mdi:wall" }[o.type] || "mdi:window-closed-variant"); const l = dist(o.a, o.b), glass = o.type === "window" || o.type === "french";
    if (o.type !== "passage") {
      this.choice(tr("type"), o.type, ["window", "french", "door", "garage"].map((k) => [k, tr(k)]), (v) => (o.type = v)); this.text(tr("name"), o.name, (v) => (o.name = v || undefined));
      this.pick(tr("sensor"), o.sensor, ["binary_sensor", "sensor", "cover"], glass ? "window" : "door", (v) => (o.sensor = v)); if (glass) this.pick(tr("tiltSensor"), o.tilt, ["binary_sensor"], null, (v) => (o.tilt = v));
      if (glass || o.type === "garage") this.pick(tr("cover"), o.cover, ["cover"], null, (v) => (o.cover = v)); if (o.type === "door") this.pick(tr("lock"), o.lock, ["lock"], null, (v) => (o.lock = v));
    }
    this.text(tr("width"), Math.round(l / 10), (v) => { this._onWall(o, [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], clamp(v * 10, 250, 12000)); }, { type: "number" });
    if (o.type === "door" || glass) { const n = o.leaves || (glass ? (l > 1500 ? 2 : 1) : l > 1300 ? 2 : 1), w = mk("div", "two", this.in); this.choice(tr("leaves"), String(n), [1, 2, 3, 4].map((k) => [String(k), String(k)]), (v) => { o.leaves = +v; o.opens = Math.min(o.opens || 1, +v); }, w); if (glass && n > 1) this.choice(tr("opens"), String(o.opens || 1), Array.from({ length: n }, (_, i) => [String(i + 1), String(i + 1)]), (v) => (o.opens = +v), w); this.button(tr("hinge"), () => this.edit(() => (o.hinge = o.hinge === "b" ? "a" : "b")), "", "mdi:swap-horizontal"); this.button(tr("flip"), () => this.edit(() => (o.flip = !o.flip)), "", "mdi:flip-vertical"); }
    if (o.type === "door" && !o.sensor) this.check(tr("rest"), o.rest !== false, (v) => (o.rest = v));
    this.button(tr("delete"), () => this.remove(), "d", "mdi:delete-outline");
  }
  _item(i) {
    const def = CATALOG[i.type], [w, d] = this._dims(i); this.title(i.name || nm(def.n), def.i);
    if (def.dom.length || def.any) this.pick(tr("entity"), i.entity, def.any ? null : def.dom, null, (v) => (i.entity = v));
    for (const x of def.x || []) this.pick(tr(`x_${x.k}`), i[x.k], x.dom, x.dc, (v) => (i[x.k] = v)); if (i.power) this.text(tr("threshold"), i.threshold ?? 8, (v) => (i.threshold = v), { type: "number" });
    if (i.type === "vacuum" && i.map) { const p = this.robotPos(i.map); if (!this.level.robot || !p) mk("p", "mu", this.in, p ? tr("livePos") : tr("noPos")); if (p) this.button(tr("calib"), () => { this.cal = { id: i.map, pts: [] }; const s = this.sel; this.setTool("calib"); this.sel = s; this.help(tr("calib1")); }, this.level.robot ? "" : "p", "mdi:crosshairs-gps"); }
    this.choice(tr("type"), i.type, Object.entries(CATALOG).filter(([, c]) => c.g === def.g).map(([k, c]) => [k, nm(c.n)]).sort((a, b) => a[1].localeCompare(b[1])), (v) => { const n = def.row && CATALOG[v].row ? i.n || def.row : 0; i.type = v; for (const k of ["w", "d", "h", "n", "rep", "layout", "shade", "shape", "up", "open", "mat", "mat2", "color2", "rail", "rails", "color3", "style", "seat", "ret", "ret2", "len2", "tier", "on", "flip", "arms", "img", "far"]) delete i[k]; if (n) i.n = v === "pendant" ? Math.min(n, 3) : n; });
    const set = (k) => (v) => { i[k] = typeof v === "number" ? clamp(Math.round(v), 1, 12) : v; if (i.type === "pendant") delete i.w, delete i.d; }, opts = (o) => Object.entries(o).map(([k, n]) => [k, nm(n.n || n)]);
    if (i.type === "stairs") { this.choice(tr("type"), i.shape || "straight", opts(STAIRS), (v) => { i.shape = v; delete i.w; delete i.d; }); if (i.shape !== "spiral") this.check(tr("stairOpen"), i.open, (v) => (i.open = v || undefined)); { const t = mk("div", "two", this.in); this.choice(tr("stepMat"), i.mat || "plain", opts(MATERIALS), (v) => { i.mat = v === "plain" ? undefined : v; delete i.color; }, t); this.choice(tr("frameMat"), i.mat2 || "", [["", tr("reset")], ...opts(MATERIALS)], (v) => { i.mat2 = v || undefined; delete i.color2; }, t); } { const t = mk("div", "two", this.in), spiral = i.shape === "spiral"; this.choice(tr("rail"), i.rail ? (spiral ? "left" : i.rail) : "", [["", tr("railNone")], ...(spiral ? [["left", tr("railOuter")]] : opts(RAIL_SIDES))], (v) => (i.rail = v || undefined), t); if (i.rail) this.choice(tr("railStyle"), i.rails || "wall", opts(RAIL_STYLES), (v) => { i.rails = v === "wall" ? undefined : v; delete i.color3; }, t); } if (this.plan.levels[this.levelIx + 1]) { this.check(tr("stairUp"), i.up !== false, (v) => (i.up = v)); if (i.up !== false) mk("p", "mu", this.in, tr("stairHelp")); } }
    else if (i.type === "pendant") { const t = mk("div", "two", this.in); this.choice(tr("layout"), i.layout || "line", opts(PENDANT.layouts), set("layout"), t); this.choice(tr("shade"), i.shade || "cone", opts(PENDANT.shades), (v) => (i.shade = v), t); this.text(tr("lampEach"), i.n || 1, set("n"), { type: "number", keep: false, parent: t }); this.text(tr("fixtures"), i.rep || 1, set("rep"), { type: "number", keep: false, parent: t }); }
    else if (def.styles) { const first = Object.keys(def.styles)[0]; this.choice(tr("style"), i.style || first, opts(def.styles), (v) => { i.style = v === first ? undefined : v; for (const k of ["w", "d", "h", "seat", "ret", "ret2", "len2"]) delete i[k]; }); if (i.type === "desk" && i.style === "up") { if (!i.entity) this.choice(tr("deskAt"), i.h >= 900 ? "1" : "0", [["0", tr("deskSit")], ["1", tr("deskStand")]], (v) => (i.h = +v ? 1100 : undefined)); mk("p", "mu", this.in, tr("deskHelp")); } }
    else if (def.levels) this.text(tr("shelves"), i.n || def.levels, (v) => (i.n = clamp(Math.round(v), 2, 8)), { type: "number", keep: false });
    else if (def.row) this.text(tr("lampCount"), i.n || def.row, set("n"), { type: "number", keep: false });
    this._onTop(i);
    this.text(tr("name"), i.name, (v) => (i.name = v || undefined), { ph: nm(def.n) });
    const t = mk("div", "two", this.in); this.text(tr(i.type === "sofa_corner" ? "sofaW" : "width"), Math.round(w / 10), (v) => (i.w = clamp(v * 10, 50, 20000)), { type: "number", parent: t }); this.text(tr(i.type === "sofa_corner" ? "sofaD" : "depth"), Math.round(d / 10), (v) => (i.d = clamp(v * 10, 30, 20000)), { type: "number", parent: t }); this.text(tr("rotation"), i.rot || 0, (v) => (i.rot = ((v % 360) + 360) % 360), { type: "number", parent: t }); this.text(tr("height"), i.h ? Math.round(i.h / 10) : "", (v) => (i.h = v ? clamp(v * 10, 10, 3000) : undefined), { type: "number", empty: 1, parent: t });
    if (i.type === "sofa_corner") { const q = sofaDims({ ...i, w, d }), p = mk("div", "two", this.in), one = (k, name) => this.text(tr(name), Math.round(q[k] / 10), (v) => (i[k] = clamp(v * 10, 450, 20000)), { type: "number", keep: false, parent: p }); one("seat", "sofaSeat"); one("ret", "sofaRet"); if (q.two) { one("ret2", "sofaRet2"); one("len2", "sofaLen2"); } this.check(tr("sofaArms"), i.arms !== false, (v) => (i.arms = v ? undefined : false)); mk("p", "mu", this.in, tr("sofaHelp")); }
    if (i.type === "projector") { const s = pictureOf(i, compile(this.level)), p = mk("div", "two", this.in), num = (k, lo, hi) => (v) => (i[k] = v ? clamp(v * 10, lo, hi) : undefined); this.text(tr("pictureWidth"), i.img ? Math.round(i.img / 10) : "", num("img", 300, 8000), { type: "number", empty: 1, parent: p, ph: Math.round(s.w / 10) }); this.text(tr("pictureFar"), i.far ? Math.round(i.far / 10) : "", num("far", 200, 15000), { type: "number", empty: 1, parent: p, ph: Math.round(s.d / 10) }); mk("p", "mu", this.in, tr("pictureHelp")); }
    if (["furniture", "kitchen", "bath", "machine", "sport", "music"].includes(def.g) || def.col || i.type === "pendant") this.color(tr(i.type === "stairs" ? "stepColor" : "color"), i, "color", i.type === "stairs" ? toHex(stairLook(i).step.c) : "#c4baaa");
    if (i.type === "stairs") this.color(tr("frameColor"), i, "color2", toHex(stairLook({ ...i, rgb: rgbOf(i.color) }).frame.c));
    if (i.type === "stairs" && i.rail) this.color(tr("railColor"), i, "color3", toHex(railColor({ ...i, rgb: rgbOf(i.color), rgb2: rgbOf(i.color2) })));
    if (i.type === "sofa_corner" || (i.type === "stairs" && i.shape && i.shape !== "straight")) this.button(tr("mirror"), () => this.edit(() => (i.flip = !i.flip)), "", "mdi:flip-horizontal");
    this.pick(tr("showIf"), i.show, ["input_boolean", "binary_sensor", "switch", "person"], null, (v) => (i.show = v)); if (i.entity && !def.lamp) this.text(tr("onStates"), i.on_states, (v) => (i.on_states = v || undefined), { ph: "running, washing" });
    this.button(tr("rotPic"), () => this.edit(() => { const was = JSON.parse(JSON.stringify(this.level.items)), on = carried(was, i.id); i.rot = ((i.rot || 0) + 90) % 360; this._bring(was, i, on); }), "", "mdi:rotate-right");
    this.button(tr("duplicate"), () => { const n = { ...i, id: uid(), x: i.x + 300, y: i.y + 300 }; this.edit(() => { this.level.items.push(n); this.sel = { kind: "item", id: n.id }; }, true); this.inspect(true); }, "", "mdi:content-copy"); this.button(tr("delete"), () => this.remove(), "d", "mdi:delete-outline");
  }
  /** What it stands on, and what stands on it. */
  _onTop(i) {
    const L = this.level.items, label = (q) => q.name || nm(CATALOG[q.type].n), go = (q, k) => this.button(tr(k) + label(q), () => { this.sel = { kind: "item", id: q.id }; this.render(); this.inspect(true); }, "", CATALOG[q.type].i);
    const now = supports(L), s = now.get(i.id) || (canStand(i) && supports(L, i.id).get(i.id)) || (i.on === false && supports(L.map((q) => (q === i ? { ...q, on: true } : q))).get(i.id));
    if (s) {
      this.check(tr("standsOn") + label(s), now.has(i.id), (v) => { i.on = v; if (!v) delete i.tier; });
      if (now.has(i.id)) { const t = tiersOf(s); if (t.length > 1) this.choice(tr("tier"), String(Math.min(i.tier ?? t.length - 1, t.length - 1)), t.map((_, n) => [String(n), n === t.length - 1 ? tr("tierTop") : `${n + 1}`]).reverse(), (v) => (i.tier = +v)); go(s, "pickIt"); }
    }
    for (const q of L) if (now.get(q.id)?.id === i.id) go(q, "above");
  }
  _catalog() {
    this.title(tr("object"), "mdi:sofa-outline"); const s = mk("input", "", this.field(tr("search"))); s.type = "search"; s.placeholder = tr("searchPh"); s.parentElement.classList.add("sr"); s.onkeydown = (e) => { if (e.key === "Enter" && s.value.trim()) box.querySelector("button")?.click(); }; if (!this.sm) setTimeout(() => s.isConnected && s.focus({ preventScroll: true })); const box = mk("div", "", this.in), words = (d) => norm(`${d.n.fr} ${d.n.en} ${d.k || ""} ${nm(GROUPS[d.g])} ${Object.values(d.styles || {}).map((n) => `${n.fr} ${n.en}`).join(" ")}`), norm = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const list = () => { box.textContent = ""; const q = norm(s.value.trim()); let any = 0; for (const g in GROUPS) { const m = Object.entries(CATALOG).filter(([, d]) => d.g === g && (!q || q.split(/\s+/).every((w) => words(d).includes(w)))); if (!m.length) continue; any = 1; mk("h3", "", box, nm(GROUPS[g])); const r = mk("div", "gr", box); for (const [k, d] of m) { const b = mk("button", "", r); icon(d.i, b); mk("span", "", b, nm(d.n)); b.onclick = () => { this.setTool("place"); this.ghost = { id: "g", type: k, x: this.v.x - 9999, y: this.v.y - 9999 }; this.help(tr("helpPlace") + nm(d.n)); }; } } if (!any) mk("p", "mu", box, tr(/planch|chauffa|under ?floor|floor h/.test(q) ? "ufhWhere" : "noResult")); }; s.oninput = list; list();
  }

  // --------------------------------------------------------------- picture
  _picture() {
    this.title(tr("picture"), "mdi:image-outline"); const L = this.level, im = this.images[L.id], up = () => { const f = mk("input"); f.type = "file"; f.accept = "image/*"; f.onchange = () => f.files[0] && this.setPicture(f.files[0]); f.click(); };
    if (!im || !L.bg) { mk("p", "mu", this.in, tr("startImageT")); this.button(tr("importPic"), up, "p", "mdi:upload"); return; }
    if (!L.bg.ok) mk("p", "mu", this.in, tr("picFirst")); this.button(tr("setScale"), () => this.setTool("scale"), L.bg.ok ? "" : "p", "mdi:ruler"); this.button(tr("movePic"), () => { this.setTool("picmove"); this.help(tr("movePic")); }, "", "mdi:cursor-move"); this.button(tr("rotPic"), () => this._rotatePic(), "", "mdi:rotate-right");
    const r = mk("input", "", this.field(tr("opacity"))); r.type = "range"; r.min = 0; r.max = 1; r.step = 0.05; r.value = L.bg.op ?? 0.6; r.oninput = () => { L.bg.op = +r.value; this.render(); }; r.onchange = () => this.onChange();
    this.button(tr("importPic"), up, "", "mdi:upload"); this.button(tr("removePic"), () => { this.edit(() => delete L.bg); delete this.images[L.id]; this.onImage(L.id, null); this.commit(); }, "d", "mdi:delete-outline");
  }
  async setPicture(file) {
    try {
      const url = URL.createObjectURL(file), im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = url; }); const f = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), c = mk("canvas"); c.width = Math.round(im.naturalWidth * f); c.height = Math.round(im.naturalHeight * f); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = 0.85, d = c.toDataURL("image/jpeg", q); while (d.length > 2e6 && q > 0.3) d = c.toDataURL("image/jpeg", (q -= 0.15)); if (d.length > 2.4e6) return this.toast(tr("big")); const L = this.level, w = 10000; this.images[L.id] = d; this.onImage(L.id, d); this.edit(() => { L.bg = { x: 0, y: 0, w, h: (w * c.height) / c.width, op: 0.7 }; }); this.fit(); this.setTool("scale");
    } catch { this.toast(tr("badPic")); }
  }
  async _rotatePic() { const L = this.level, im = new Image(); im.src = this.images[L.id]; await im.decode(); const c = mk("canvas"); c.width = im.height; c.height = im.width; const g = c.getContext("2d"); g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0); const d = c.toDataURL("image/jpeg", 0.85); this.images[L.id] = d; this.onImage(L.id, d); this.edit(() => { const b = L.bg; [b.w, b.h] = [b.h, b.w]; }); }
  async _scale(p) { const l = dist(p[0], p[1]), v = await this.ask(tr("scaleAsk"), ""); this.draft = null; const cm = parseFloat(String(v ?? "").replace(",", ".")); if (cm > 0 && l > 1) { const f = (cm * 10) / l; this.edit(() => { const b = this.level.bg; b.x = p[0][0] + (b.x - p[0][0]) * f; b.y = p[0][1] + (b.y - p[0][1]) * f; b.w *= f; b.h *= f; b.ok = 1; }); this.setTool(this.level.rooms.length ? "picture" : "rect"); this.fit(); } else this.setTool("picture"); }

  // ------------------------------------------------------------------ roof
  /** Rooms the roof stands on: those of the highest floor that has any. */
  get under() { const L = this.plan.levels.filter((l) => l.rooms.length); return L.length ? L[L.length - 1].rooms : []; }
  _openRoof() { if (!this.under.some((r) => !r.outdoor)) return this.toast(tr("roofNeedsRoom")); this.set3d(true); this.sel = null; this.setTool("roof"); }
  _roof() {
    this.title(tr("roofSolar"), "mdi:solar-power-variant"); const P = this.plan, f = P.roof;
    if (!f) { mk("p", "mu", this.in, tr("roofHelp")); this.button(tr("addRoof"), () => this.edit(() => (P.roof = { tilt: 33, solar: [{ side: this._sunny(), cols: 6, rows: 2 }] })), "p", "mdi:home-roof"); return; }
    const R = roofOf(f, this.under); if (!R) return;
    const num = (label, v, set, parent) => this.text(label, v, set, { type: "number", keep: false, parent }), t = mk("div", "two", this.in);
    num(tr("roofTilt"), f.tilt ?? 33, (v) => (f.tilt = clamp(Math.round(v), 5, 60)), t); num(tr("roofOver"), Math.round((f.over ?? 450) / 10), (v) => (f.over = clamp(Math.round(v) * 10, 0, 1500)), t);
    this.choice(tr("ridge"), R.alongX ? "x" : "y", [["x", tr("ridgeX")], ["y", tr("ridgeY")]], (v) => (f.ridge = v));
    const cf = this.field(tr("color")), c = mk("input", "", cf); c.type = "color"; c.value = f.rgb ? `#${f.rgb.map((n) => n.toString(16).padStart(2, "0")).join("")}` : TILES; c.onchange = () => this.edit(() => (f.rgb = [1, 3, 5].map((i) => parseInt(c.value.slice(i, i + 2), 16))));
    const sides = [1, -1].map((s) => [String(s), this._facing(R, s)]);
    this.choice(tr("glazed"), String(f.glazed || 0), [["0", tr("none")], ...[-1, 1].map((m) => [String(m), `${tr("compass").split(",")[Math.round(((P.north || 0) + (Math.atan2(R.u[0] * m, -R.u[1] * m) * 180) / Math.PI + 720) / 45) % 8]}`])], (v) => { if (+v) f.glazed = +v; else delete f.glazed; });
    this.check(tr("chimney"), f.chimney, (v) => { if (v) f.chimney = { at: Math.round(-R.L * 0.6), side: -1 }; else delete f.chimney; });
    if (f.chimney) { const q = mk("div", "two", this.in); this.choice(tr("roofSide"), String(f.chimney.side), sides, (v) => (f.chimney.side = +v), q); num(tr("shift"), Math.round(f.chimney.at / 10), (v) => (f.chimney.at = clamp(Math.round(v) * 10, -Math.round(R.L), Math.round(R.L))), q); }
    (f.solar ||= []).forEach((s, i) => {
      const a = R.arrays[i]; mk("h3", "", this.in, f.solar.length > 1 ? `${tr("solar")} ${i + 1}` : tr("solar")); this.choice(tr("roofSide"), String(a.side), sides, (v) => (s.side = +v)); const q = mk("div", "two", this.in);
      num(tr("perRow"), a.cols, (v) => (s.cols = clamp(Math.round(v), 1, R.maxC)), q); num(tr("rows"), a.rows, (v) => (s.rows = clamp(Math.round(v), 1, R.maxR)), q); num(tr("shift"), Math.round((s.at || 0) / 10), (v) => (s.at = Math.round(v) * 10), q); this.text(tr("fromRidge"), s.from == null ? "" : Math.round(s.from / 10), (v) => { if (v == null) delete s.from; else s.from = Math.max(0, Math.round(v) * 10); }, { type: "number", empty: 1, keep: false, ph: Math.round(a.d0 / 10), parent: q });
      this.pick(tr("pvPower"), s.power, ["sensor"], "power", (v) => (s.power = v)); this.pick(tr("pvToday"), s.today, ["sensor"], "energy", (v) => (s.today = v));
      this.text(tr("pvPeak"), s.peak, (v) => { if (v > 0) s.peak = v; else delete s.peak; }, { type: "number", empty: 1, keep: false, ph: a.cols * a.rows * 425 });
      this.button(tr("delPanels"), () => this.edit(() => f.solar.splice(i, 1)), "d", "mdi:delete-outline");
    });
    this.button(tr("addPanels"), () => this.edit(() => { const used = f.solar.map((s) => s.side); f.solar.push({ side: used.includes(this._sunny()) ? -this._sunny() : this._sunny(), cols: 6, rows: 2 }); }), "p", "mdi:solar-panel-large");
    mk("p", "mu", this.in, tr("batteryHelp")); this.button(tr("delRoof"), () => this.edit(() => delete P.roof), "d", "mdi:delete-outline");
  }
  /** Compass bearing a side of the roof looks at. */
  _bearing(R, side) { const a = (Math.atan2(R.v[0] * side, -R.v[1] * side) * 180) / Math.PI + (this.plan.north || 0); return ((Math.round(a) % 360) + 360) % 360; }
  _facing(R, side) { const b = this._bearing(R, side); return `${tr("compass").split(",")[Math.round(b / 45) % 8]} (${b}°)`; }
  _sunny() { const R = roofOf(this.plan.roof || {}, this.under), off = (s) => Math.abs(this._bearing(R, s) - 180); return off(1) <= off(-1) ? 1 : -1; }

  // -------------------------------------------------------------- settings
  _settings() {
    this.title(tr("settings"), "mdi:cog-outline"); const P = this.plan; this.text(tr("planName"), P.name, (v) => (P.name = v)); this.text(tr("north"), P.north ?? 0, (v) => (P.north = ((v % 360) + 360) % 360), { type: "number" }); mk("p", "mu", this.in, tr("northHelp"));
    this.pick(tr("weather"), P.weather, ["weather"], null, (v) => (P.weather = v)); this.check(tr("satellite"), P.satellite, (v) => { if (v) P.satellite = true; else delete P.satellite; }); mk("p", "mu", this.in, tr("satelliteHelp")); mk("h3", "", this.in, tr("people")); for (const id of Object.keys(this.hass.states).filter((i) => i.startsWith("person."))) this.check(this.hass.states[id].attributes.friendly_name || id, (P.people || []).includes(id), (v) => { P.people = (P.people || []).filter((q) => q !== id); if (v) P.people.push(id); });
    const r = mk("input", "", this.field(tr("wallHeight"))); r.type = "range"; r.min = 300; r.max = 2400; r.step = 50; r.value = P.wall || 1050; r.onchange = () => this.edit(() => (P.wall = +r.value), true);
    mk("h3", "", this.in, tr("roof")); this.button(tr("roofSolar"), () => this._openRoof(), "", "mdi:solar-power-variant");
    mk("h3", "", this.in, tr("levels")); [...P.levels.keys()].reverse().forEach((i) => { const l = P.levels[i], b = this.button(l.name, () => this.goLevel(i), i === this.levelIx ? "p" : ""); b.style.justifyContent = "flex-start"; }); this.text(tr("name"), this.level.name, (v) => (this.level.name = v || tr("level")), { keep: false });
    const fresh = (name) => ({ id: uid(), name, rooms: [], openings: [], items: [] }), G = this.guide;
    if (G && !this.level.rooms.length) this.button(tr("copyWalls"), () => { this.edit(() => { this.level.rooms = G.rooms.filter((r) => !r.outdoor).map((r, n) => ({ id: uid(), name: `${tr("newRoom")} ${n + 1}`, floor: r.floor || "wood", poly: r.poly.map((q) => [...q]), ...(r.tall && this.guide === this.plan.levels[this.levelIx - 1] ? { void: true } : {}) })); }); this.fit(); }, "p", "mdi:content-copy");
    if (G && this.level.rooms.length) this.button(tr("moveLevel"), () => { this.setTool("floormove"); this.help(tr("helpMoveLevel")); }, "", "mdi:cursor-move");
    this.button(tr("addLevel"), () => { this.edit(() => { P.levels.splice(this.levelIx + 1, 0, fresh(`${tr("level")} ${this.levelIx + 1}`)); this.levelIx++; }); this.fit(); }, "", "mdi:layers-plus");
    this.button(tr("addBelow"), () => { this.edit(() => { P.levels.splice(this.levelIx, 0, fresh(this.levelIx ? tr("level") : tr("basement"))); }); this.fit(); }, "", "mdi:layers-plus"); if (P.levels.length > 1) this.button(tr("delLevel"), async () => { if (await this.confirm(`${tr("delLevel")} (${this.level.name})`)) { this.edit(() => { P.levels.splice(this.levelIx, 1); this.levelIx = Math.max(0, this.levelIx - 1); }); this.fit(); } }, "d");
    mk("h3", "", this.in, "Home in Motion"); this.button(tr("startRobot"), () => this.importRobot(), "", "mdi:robot-vacuum"); this.button(tr("exportPlan"), () => { const a = mk("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...P, app: "home-in-motion" }, null, 1)], { type: "application/json" })); a.download = "home-in-motion.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, "", "mdi:download"); this.button(tr("importPlan"), () => this.importFile(), "", "mdi:upload");
    this.button(tr("resetPlan"), async () => { if (await this.confirm(tr("resetSure"))) { P.levels.forEach((l) => { if (this.images[l.id]) { delete this.images[l.id]; this.onImage(l.id, null); } }); this.edit(() => { P.levels = [{ id: uid(), name: tr("ground"), rooms: [], openings: [], items: [] }]; this.levelIx = 0; }); this.fit(); } }, "d", "mdi:delete-outline");
  }
  importFile() { const f = mk("input"); f.type = "file"; f.accept = ".json,application/json"; f.onchange = async () => { try { const p = cleanPlan(JSON.parse(await f.files[0].text())); this.edit(() => { Object.keys(this.plan).forEach((k) => delete this.plan[k]); Object.assign(this.plan, p); this.levelIx = 0; this.sel = null; }); this.fit(); } catch { this.toast(tr("badFile")); } }; f.click(); }

  // ----------------------------------------------------------------- robot
  robotPos(id) { const a = this.hass.states[id]?.attributes, p = a?.vacuum_position || a?.robot_position; return p && isFinite(p.x) && isFinite(p.y) ? [p.x, p.y] : null; }
  _mapFor() { return Object.keys(this.hass.states).find((i) => /^(camera|image)\./.test(i) && this.robotPos(i)); }
  async importRobot() {
    const maps = robotMaps(this.hass); if (!maps.length) return this.toast(tr("noRobot")); let m = maps[0]; if (maps.length > 1) { const id = await this.list(tr("pickRobot"), maps.map((q) => ({ id: q.id, name: this.hass.states[q.id].attributes.friendly_name || q.id, sub: `${q.rooms.length} ${tr("roomsFound")}` }))); if (!id) return; m = maps.find((q) => q.id === id); }
    const b = bounds(m.rooms.flatMap((r) => r.poly)), tx = -b.x0, ty = b.y1; this.edit(() => { const L = this.level; L.rooms = m.rooms.map((r) => ({ id: uid(), name: r.name, floor: "wood", poly: r.poly.map(([x, y]) => [Math.round((x + tx) / 10) * 10, Math.round((ty - y) / 10) * 10]) })); L.robot = [1, 0, 0, -1, tx, ty]; const v = Object.keys(this.hass.states).find((i) => i.startsWith("vacuum.")), c = this.hass.states[m.id].attributes.charger_position; if (v && !L.items.some((i) => i.type === "vacuum")) L.items.push({ id: uid(), type: "vacuum", entity: v, map: m.id, x: c ? c.x + tx : 500, y: c ? ty - c.y : 500 }); }); this.setTool("select"); this.fit();
  }
  _calib(p) {
    const C = this.cal, r = this.robotPos(C.id); if (!r) return this.toast(tr("noPos")); C.pts.push({ r, p }); if (C.pts.length === 1) { this.help(tr("calib2")); return; }
    const [a, b] = C.pts, dr = [b.r[0] - a.r[0], -(b.r[1] - a.r[1])], dp = [b.p[0] - a.p[0], b.p[1] - a.p[1]], lr = Math.hypot(...dr), lp = Math.hypot(...dp); if (lp < 1000 || lr < 1e-6) { C.pts.pop(); return this.toast(tr("calibNear")); }
    let f = Math.atan2(dp[1], dp[0]) - Math.atan2(dr[1], dr[0]); const q = Math.round(f / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(f - q) < 0.22) f = q; let s = lp / lr; if (Math.abs(s - 1) < 0.25) s = 1; const c = Math.cos(f) * s, n = Math.sin(f) * s, M = [c, n, n, -c]; const mid = (k) => (a[k][0] + b[k][0]) / 2, mid1 = (k) => (a[k][1] + b[k][1]) / 2; this.edit(() => (this.level.robot = [...M, mid("p") - M[0] * mid("r") - M[2] * mid1("r"), mid1("p") - M[1] * mid("r") - M[3] * mid1("r")])); this.setTool("select"); this.toast(tr("calibOk"));
  }

  // ---------------------------------------------------------------- dialogs
  modal(title) { const o = mk("div", "md", this.el), b = mk("div", "", o); b.setAttribute("role", "dialog"); b.setAttribute("aria-label", title); mk("h2", "", b, title); return { o, b }; }
  ask(t, v) { return new Promise((res) => { const { o, b } = this.modal(t), f = mk("label", "f", b), i = mk("input", "", f); i.inputMode = "decimal"; i.value = v; const end = (r) => { o.remove(); res(r); }, r = mk("div", "rw", b), c = mk("button", "bt", r, tr("cancel")), k = mk("button", "bt p", r, tr("ok")); c.onclick = () => end(null); k.onclick = () => end(i.value); i.onkeydown = (e) => { if (e.key === "Enter") end(i.value); if (e.key === "Escape") end(null); }; i.focus(); }); }
  confirm(t) { return new Promise((res) => { const { o, b } = this.modal(t), r = mk("div", "rw", b), c = mk("button", "bt", r, tr("cancel")), k = mk("button", "bt p", r, tr("ok")); c.onclick = () => { o.remove(); res(false); }; k.onclick = () => { o.remove(); res(true); }; k.focus(); }); }
  list(title, rows, clear) {
    return new Promise((res) => { const { o, b } = this.modal(title), f = mk("label", "f", b), i = mk("input", "", f), ls = mk("div", "ls", b); f.style.margin = 0; i.type = "search"; i.placeholder = tr("search"); const end = (r) => { o.remove(); res(r); }, norm = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const draw = () => { ls.textContent = ""; const q = norm(i.value).split(/\s+/).filter(Boolean), m = rows.filter((r) => q.every((w) => norm(`${r.name} ${r.sub || ""} ${r.id}`).includes(w))); for (const r of m.slice(0, 120)) { const e = mk("button", "", ls), s = mk("span", "", e, r.name); mk("small", "", s, r.sub || r.id); if (r.state) mk("em", "", e, r.state); e.onclick = () => end(r.id); } if (!m.length) mk("p", "mu", ls, tr("noResult")); }; i.oninput = draw; i.onkeydown = (e) => e.key === "Escape" && end(undefined);
      const r = mk("div", "rw", b); if (clear) mk("button", "bt", r, tr("clear")).onclick = () => end(""); mk("button", "bt", r, tr("cancel")).onclick = () => end(undefined); o.onclick = (e) => e.target === o && end(undefined); draw(); if (!this.sm) i.focus(); });
  }
  pickEntity(title, domains, dc, cur) {
    const S = this.hass.states, room = this.sel?.kind === "item" ? compile(this.level).items.find((i) => i.id === this.sel.id)?.room : this.get(this.sel), ar = room?.area, A = this.hass.areas || {};
    const rows = Object.keys(S).filter((i) => !domains || domains.includes(i.split(".")[0])).map((id) => { const a = S[id].attributes, x = this.areaOf(id); return { id, name: a.friendly_name || id, sub: `${x && A[x] ? A[x].name + " · " : ""}${id}`, state: this.hass.formatEntityState?.(S[id]) ?? S[id].state, k: (dc && a.device_class === dc ? 0 : 4) + (domains ? domains.indexOf(id.split(".")[0]) * 3 : 0) + (ar && x === ar ? 0 : 1) + (this.hass.entities?.[id]?.entity_category ? 2 : 0) }; }).sort((a, b) => a.k - b.k || a.name.localeCompare(b.name)); return this.list(title, rows, !!cur);
  }
}

/** Robot maps that describe their rooms (Dreame, Xiaomi, Roborock add-ons...). */
export function robotMaps(hass) {
  const out = []; for (const id of Object.keys(hass.states)) { if (!/^(camera|image|sensor)\./.test(id)) continue; const R = hass.states[id].attributes.rooms; if (!R || typeof R !== "object") continue; const rooms = [];
    for (const [k, r] of Object.entries(R)) { if (!r || typeof r !== "object") continue; const n = [r.x0, r.y0, r.x1, r.y1].map(Number); let poly = null; if (Array.isArray(r.outline) && r.outline.length > 2) poly = r.outline.map((p) => (Array.isArray(p) ? p.map(Number) : [+p.x, +p.y])); else if (n.every(isFinite) && n[0] !== n[2] && n[1] !== n[3]) poly = [[n[0], n[1]], [n[2], n[1]], [n[2], n[3]], [n[0], n[3]]]; if (poly && poly.flat().every(isFinite)) rooms.push({ name: String(r.name || r.custom_name || `${tr("newRoom")} ${k}`), poly }); }
    if (rooms.length) out.push({ id, rooms }); } return out;
}

/** Accept only well-formed plans, whatever the file contains. */
export function cleanPlan(p) {
  if (!p || !Array.isArray(p.levels) || !p.levels.length) throw new Error("plan"); const num = (v) => typeof v === "number" && isFinite(v), pt = (q) => Array.isArray(q) && num(q[0]) && num(q[1]);
  const out = { version: 1, name: String(p.name || ""), north: num(p.north) ? p.north : 0, wall: num(p.wall) ? clamp(p.wall, 300, 2400) : 1050, weather: p.weather, ...(p.satellite === true ? { satellite: true } : {}), people: Array.isArray(p.people) ? p.people.map(String) : [] };
  if (p.roof && typeof p.roof === "object") { const f = p.roof, k = {}; for (const n of ["tilt", "over", "yaw"]) if (num(f[n])) k[n] = f[n]; if (["x", "y"].includes(f.ridge)) k.ridge = f.ridge; if (Array.isArray(f.rgb) && f.rgb.length === 3 && f.rgb.every(num)) k.rgb = f.rgb; if (num(f.chimney?.at)) k.chimney = { at: f.chimney.at, side: f.chimney.side === 1 ? 1 : -1 }; if (f.glazed === 1 || f.glazed === -1) k.glazed = f.glazed;
    k.solar = (Array.isArray(f.solar) ? f.solar : []).filter((s) => s && typeof s === "object").map((s) => { const o = { side: s.side === -1 ? -1 : 1 }; for (const n of ["cols", "rows", "at", "from", "peak"]) if (num(s[n])) o[n] = s[n]; for (const n of ["power", "today"]) if (s[n]) o[n] = String(s[n]); return o; }); out.roof = k; }
  out.levels = p.levels.map((l) => ({ id: String(l.id || uid()), name: String(l.name || tr("level")), ...(l.bg && num(l.bg.w) ? { bg: l.bg } : {}), ...(Array.isArray(l.robot) && l.robot.length === 6 && l.robot.every(num) ? { robot: l.robot } : {}), rooms: (l.rooms || []).filter((r) => Array.isArray(r.poly) && r.poly.length > 2 && r.poly.every(pt)).map((r) => ({ ...r, id: String(r.id || uid()) })), openings: (l.openings || []).filter((o) => pt(o.a) && pt(o.b)).map((o) => ({ ...o, id: String(o.id || uid()) })), items: (l.items || []).filter((i) => CATALOG[i.type] && num(i.x) && num(i.y)).map((i) => ({ ...i, id: String(i.id || uid()) })) })); return out;
}
