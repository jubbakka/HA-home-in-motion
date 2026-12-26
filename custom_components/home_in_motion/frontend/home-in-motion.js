// Entry point: the sidebar panel and the dashboard card.
import { Scene } from "./engine.js";
import { Editor, cleanPlan, robotMaps } from "./editor.js";
import { demoPlan, demoHass } from "./demo.js";
import { uid } from "./geometry.js";
import { setLang, tr } from "./i18n.js";
import { forgetSky } from "./sky.js";

const mk = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.append(e); return e; };
const icon = (n, parent) => { const i = mk("ha-icon", "", parent); i.setAttribute("icon", n); return i; };
const blank = () => ({ version: 1, name: "", north: 0, wall: 1050, people: [], levels: [{ id: uid(), name: tr("ground"), rooms: [], openings: [], items: [] }] });
const lang = (hass) => hass?.locale?.language || hass?.language;

/** One shared copy of the plan for every card and panel of the page. */
const store = {
  plan: undefined, subs: new Set(), conn: null,
  async load(hass) {
    if (this.conn !== hass.connection) { this.conn = hass.connection; this.plan = undefined; hass.connection.subscribeMessage(() => this.fetch(hass), { type: "home_in_motion/subscribe" }).catch(() => {}); this.job = this.fetch(hass); }
    return this.job;
  },
  async fetch(hass) { const r = await hass.connection.sendMessagePromise({ type: "home_in_motion/get" }); this.plan = r.plan; forgetSky(); this.subs.forEach((f) => f()); return this.plan; },
};

const PANEL = `
:host{display:block;height:100%;color:var(--primary-text-color);background:var(--primary-background-color);font-family:var(--ha-font-family-body,Roboto,sans-serif)}
.pg{display:flex;flex-direction:column;height:calc(100dvh - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}
.br{display:flex;align-items:center;gap:6px;height:var(--header-height,56px);flex:none;box-sizing:border-box;padding:0 10px;background:var(--app-header-background-color,#03a9f4);color:var(--app-header-text-color,#fff);border-bottom:var(--app-header-border-bottom,none)}
.br h1{font-size:19px;font-weight:400;margin:0 auto 0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.br button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;min-height:42px;min-width:42px;border-radius:21px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 10px}.br button:disabled{opacity:.35;cursor:default}
.br button.p{background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff);padding:0 18px;font-weight:500}.br small{opacity:.75;white-space:nowrap}
.br ha-icon{--mdc-icon-size:22px;display:inline-flex}
.bo{position:relative;flex:1;min-height:0;overflow:hidden}
.st{position:absolute;inset:0;overflow:auto;padding:32px 20px;box-sizing:border-box}.st>div{max-width:820px;margin:0 auto}
.st h2{font-size:28px;font-weight:600;margin:0 0 6px;letter-spacing:-.01em}.st p{margin:0 0 24px;color:var(--secondary-text-color)}
.st .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.st .g button{font:inherit;color:inherit;text-align:left;border:1px solid var(--divider-color);background:var(--card-background-color,#fff);border-radius:20px;padding:20px;cursor:pointer;display:flex;flex-direction:column;gap:6px}
.st .g button:hover{border-color:var(--primary-color)}.st .g ha-icon{--mdc-icon-size:34px;color:var(--primary-color);margin-bottom:6px}.st .g b{font-size:16px;font-weight:600}.st .g span{color:var(--secondary-text-color);font-size:14px;line-height:1.4}
.st .l{margin-top:20px;font:inherit;background:none;border:0;color:var(--primary-color);cursor:pointer;padding:10px 0}
.er{padding:24px;color:var(--error-color,#db4437)}
@media(max-width:600px){.br.eb button.p span,.br.eb h1{display:none}.br.eb button.p{padding:0 14px}.br.eb small{display:block!important;margin-left:auto;font-size:0}.br small{display:none}}`;

class HomeInMotionPanel extends HTMLElement {
  constructor() { super(); this.root = this.attachShadow({ mode: "open" }); this.images = {}; this._up = () => { if (!this.ed && (this.mode === "view" || this.mode === "start")) this._show(); }; }
  set hass(h) { this._hass = h; setLang(lang(h)); if (!this.ready && this.isConnected) this._start(); if (this.mode === "view") this.scene?.setHass(h); if (this.ed) this.ed.hass = h; if (this.menu) { this.menu.hass = h; this.menu.narrow = this.narrow; } }
  get hass() { return this._hass; }
  set narrow(n) { this._n = n; if (this.menu) this.menu.narrow = n; } get narrow() { return this._n; }
  set panel(p) { this._p = p; }
  connectedCallback() { store.subs.add(this._up); if (this._hass && !this.ready) this._start(); else if (this.ready) this._show(); }
  disconnectedCallback() { store.subs.delete(this._up); if (this.mode !== "edit") this._clear(); }
  async _start() {
    this.ready = true; this.root.innerHTML = `<style>${PANEL}</style><div class="pg"><div class="br"></div><div class="bo"></div></div>`; this.bar = this.root.querySelector(".br"); this.body = this.root.querySelector(".bo");
    try { await store.load(this._hass); this._show(); } catch (e) { mk("p", "er", this.body, e.message || String(e)); }
  }
  _clear() { this.scene?.destroy(); this.scene = null; this.ed?.destroy(); this.ed = null; this.demo?.stop(); this.demo = null; if (this.body) this.body.textContent = ""; }
  _bar(title, ...btns) { this.bar.textContent = ""; this.bar.classList.remove("eb"); if (customElements.get("ha-menu-button")) { this.menu = mk("ha-menu-button", "", this.bar); this.menu.hass = this._hass; this.menu.narrow = this.narrow; } mk("h1", "", this.bar, title); return btns.map(([ic, t, fn, c]) => { const b = mk("button", c || "", this.bar); if (ic) icon(ic, b); if (t && c) mk("span", "", b, t); b.title = t; b.setAttribute("aria-label", t); b.onclick = fn; return b; }); }
  get admin() { return !!this._hass.user?.is_admin; }
  _show() { this._clear(); const p = store.plan; if (!p || !p.levels?.some((l) => l.rooms?.length)) return this._startPage(); this.mode = "view"; this._bar(p.name || "Home in Motion", ...(this.admin ? [["mdi:pencil", tr("edit"), () => this._editHere()]] : [])); this.scene = new Scene(this.body); if (this.admin) this.scene.onHold = (id) => this._editHere(id); this.scene.setPlan(cleanPlan(p)); this.scene.setHass(this._hass);
    // A long press on the dashboard card lands here with the object to edit.
    const q = new URLSearchParams(location.search), id = q.get("edit"); if (id && this.admin && location.pathname.startsWith("/home-in-motion")) { history.replaceState(history.state, "", location.pathname); this.scene.setLevel(Math.max(0, p.levels.findIndex((l) => l.items?.some((i) => i.id === id)))); this._editHere(id); } }
  /** Edit in 3D, from the same point of view. */
  _editHere(id) { const { yaw, pitch, zoom, pan, levelNow, stacked, focus } = this.scene, at = store.plan.levels.findIndex((l) => l.items?.some((i) => i.id === id)), levelIx = at < 0 ? levelNow : at, same = !focus && !stacked && levelIx === levelNow, ed = this._edit(structuredClone(store.plan)); ed.levelIx = levelIx; if (id) ed.sel = { kind: "item", id }; if (id && !ed.get(ed.sel)) ed.sel = null; ed.set3d(true, { yaw, pitch, zoom, ...(same ? { pan } : {}) }); ed.inspect(true); }
  _startPage() {
    this._clear(); this.mode = "start"; this._bar("Home in Motion"); const s = mk("div", "", mk("div", "st", this.body)); if (!this.admin) { mk("p", "", s, tr("empty")); return; }
    mk("h2", "", s, tr("startTitle")); mk("p", "", s, tr("startText")); const g = mk("div", "g", s), add = (i, k, f) => { const b = mk("button", "", g); icon(i, b); mk("b", "", b, tr(k)); mk("span", "", b, tr(k + "T")); b.onclick = f; };
    add("mdi:image-search-outline", "startImage", () => this._edit(this._fresh(), "picture")); add("mdi:pencil-ruler", "startHand", () => this._edit(this._fresh(), "rect"));
    add("mdi:robot-vacuum", "startRobot", () => { if (!robotMaps(this._hass).length) { this.note?.remove(); this.note = mk("p", "", s, tr("noRobot")); this.note.style.cssText = "margin-top:18px;color:var(--error-color)"; return; } this._edit(this._fresh()).importRobot(); }); add("mdi:home-search-outline", "startDemo", () => this._demo());
    const l = mk("button", "l", s, tr("startFile")); l.onclick = () => this._edit(this._fresh()).importFile();
  }
  _fresh() { const p = blank(), S = this._hass.states; p.name = this._hass.config?.location_name || ""; p.weather = Object.keys(S).find((i) => i.startsWith("weather.")); p.people = Object.keys(S).filter((i) => i.startsWith("person.")); return p; }
  _demo() { this._clear(); this.mode = "demo"; this._bar(tr("startDemo"), ["mdi:arrow-left", tr("close"), () => this._show(), "p"]); this.scene = new Scene(this.body); this.scene.setPlan(demoPlan()); this.demo = demoHass(this._hass, (h) => this.scene?.setHass(h)); this.scene.setHass(this.demo.hass); }
  _edit(plan, tool) {
    this._clear(); this.mode = "edit"; this.dirty = false; this.work = plan; const refresh = () => { u.disabled = !this.ed?.past.length; r.disabled = !this.ed?.future.length; this.sm.textContent = this.dirty ? tr("unsaved") : ""; };
    const [u, r, v, c] = this._bar(tr("edit"), ["mdi:undo", tr("undo"), () => this.ed.undo()], ["mdi:redo", tr("redo"), () => this.ed.redo()], ["mdi:cube-scan", tr("view"), () => this.ed.set3d(!this.ed.scene)], ["mdi:close", tr("close"), async () => { if (!this.dirty || (await this.ed.confirm(tr("discard")))) this._show(); }], ["mdi:check", tr("save"), () => this._save(), "p"]); void c; const onMode = (d3) => { v.firstChild.setAttribute("icon", d3 ? "mdi:floor-plan" : "mdi:cube-scan"); v.title = tr(d3 ? "flatView" : "view"); v.setAttribute("aria-label", v.title); }; this.sm = mk("small", ""); this.bar.insertBefore(this.sm, u); this.bar.classList.add("eb");
    const ed = (this.ed = new Editor(this.body, { plan, images: this.images, hass: this._hass, onMode, onChange: () => { this.dirty = true; refresh(); }, onImage: (level, image) => { this._hass.connection.sendMessagePromise({ type: "home_in_motion/image/save", level, image }).catch((e) => ed.toast(tr("saveFail") + (e.message || e.code))); } })); refresh();
    for (const l of plan.levels) if (l.bg && !this.images[l.id]) this._hass.connection.sendMessagePromise({ type: "home_in_motion/image/get", level: l.id }).then((q) => { if (q.image) { this.images[l.id] = q.image; ed.fit(); } }).catch(() => {});
    if (tool) ed.setTool(tool); return ed;
  }
  async _save() { try { const plan = cleanPlan(this.work); await this._hass.connection.sendMessagePromise({ type: "home_in_motion/save", plan }); store.plan = plan; forgetSky(); this.dirty = false; this._show(); store.subs.forEach((f) => f !== this._up && f()); } catch (e) { this.ed.toast(tr("saveFail") + (e.message || e.code || e)); } }
}

class HomeInMotionCard extends HTMLElement {
  setConfig(c) { this.c = c || {}; if (this.scene) this.scene.setLevel(this._lv()); this._size(); }
  set hass(h) { this._h = h; setLang(lang(h)); if (this.scene) this.scene.setHass(h); else if (this.isConnected) this._go(); }
  set isPanel(v) { this._pn = v; this._size(); } set layout(v) { this._ly = v; this._size(); }
  connectedCallback() { this._f ||= () => this._draw(); store.subs.add(this._f); if (this._h) this._go(); }
  disconnectedCallback() { store.subs.delete(this._f); this.scene?.destroy(); this.scene = null; this.busy = 0; if (this.box) this.box.textContent = ""; }
  _size() { if (!this.box) return; const p = this._pn || this._ly === "panel"; this.box.style.height = this.c.height ? (isNaN(this.c.height) ? this.c.height : `${this.c.height}px`) : p ? "calc(100dvh - var(--header-height,56px) - var(--safe-area-inset-top,env(safe-area-inset-top,0px)) - var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)) - 2px)" : this._ly === "grid" ? "100%" : "480px"; this.box.style.borderRadius = p ? "0" : ""; this.box.style.border = p ? "0" : ""; this.style.height = this._ly === "grid" ? "100%" : ""; }
  _lv() { if (this.c.level == null || this.c.level === "all") return "all"; const l = store.plan?.levels || [], i = typeof this.c.level === "number" ? this.c.level : l.findIndex((q) => q.name === this.c.level || q.id === this.c.level); return Math.max(0, i); }
  async _go() { if (this.busy) return; this.busy = 1; if (!this.box) { const r = this.attachShadow({ mode: "open" }); r.innerHTML = "<style>:host{display:block}ha-card{display:block;overflow:hidden;position:relative;min-height:240px;box-sizing:border-box}.e{padding:24px;display:grid;gap:12px;justify-items:start}a{color:var(--primary-color)}</style>"; this.box = mk("ha-card", "", r); this._size(); } try { await store.load(this._h); this._draw(); } catch (e) { this.box.textContent = e.message || String(e); } }
  _draw() { if (!this.box || !this.isConnected || store.plan === undefined) return; this.scene?.destroy(); this.scene = null; this.box.textContent = ""; const p = store.plan; if (!p?.levels?.some((l) => l.rooms?.length)) { const e = mk("div", "e", this.box); mk("div", "", e, tr("empty")); const a = mk("a", "", e, tr("openEditor")); a.href = "/home-in-motion"; return; } this.scene = new Scene(this.box); this.scene.setPlan(cleanPlan(p)); if (this.c.level != null) this.scene.setLevel(this._lv()); if (this._h) this.scene.setHass(this._h); if (this._h?.user?.is_admin) this.scene.onHold = (id) => { history.pushState(null, "", `/home-in-motion?edit=${encodeURIComponent(id)}`); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); }; }
  getCardSize() { return 9; }
  getGridOptions() { return { columns: "full", rows: 9, min_columns: 6, min_rows: 5 }; }
  static getStubConfig() { return {}; }
}
if (!customElements.get("home-in-motion-panel")) customElements.define("home-in-motion-panel", HomeInMotionPanel);
if (!customElements.get("home-in-motion-card")) { customElements.define("home-in-motion-card", HomeInMotionCard); (window.customCards ||= []).push({ type: "home-in-motion-card", name: "Home in Motion", description: "3D home / Maison en 3D", preview: false, documentationURL: "https://github.com/jubbakka/HA-home-in-motion" }); }
