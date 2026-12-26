// More objects: sport, music, storage, connected things. Same rules as items.js, which adds them to the catalogue.
import { B, C, N, E, WOOD, WHITE, DARK, METAL, GREEN, GREY, POT, blob, ring, waves, screen, shape, notes, rgba, TAU } from "./kit.js";

const STEEL = [70, 74, 84], RED = [176, 52, 46], BRASS = [212, 172, 84], BOARD = [164, 118, 74];
const SWITCH = ["switch", "binary_sensor", "sensor", "input_boolean"], POWER = E("power", ["sensor"], "power");
/** An upright disc made of slabs. `along` is the way its axis points: "u" or "v". */
const disc = (along, u, v, z, r, t, c, n = 8) => Array.from({ length: n }, (_, i) => {
  const z0 = -r + (2 * r * i) / n, z1 = z0 + (2 * r) / n, m = Math.min(Math.abs(z0), Math.abs(z1)), h = Math.sqrt(Math.max(0, r * r - (z0 * z1 < 0 ? 0 : m * m))) * 0.96;
  return along === "v" ? B(u - h, v - t / 2, u + h, v + t / 2, z + z0, z + z1, c) : B(u - t / 2, v - h, u + t / 2, v + h, z + z0, z + z1, c);
});
/** A box that slopes from z0 at the back to z1 at the front. */
const slope = (u0, v0, u1, v1, za, zb, t, c) => ({ ...B(u0, v0, u1, v1, Math.min(za, zb) - t, Math.max(za, zb), c), lows: [za - t, za - t, zb - t, zb - t], tops: [za, za, zb, zb] });
/** A leaf from radius r0 to r1 in the direction a. */
const leaf = (a, r0, r1, w0, w1, za, zb, c) => {
  const p = (r, s) => [Math.cos(a) * r - Math.sin(a) * s, Math.sin(a) * r + Math.cos(a) * s];
  return { q: [p(r0, -w0), p(r1, -w1), p(r1, w1), p(r0, w0)], z0: Math.min(za, zb) - 12, z1: Math.max(za, zb), lows: [za - 12, zb - 12, zb - 12, za - 12], tops: [za, zb, zb, za], c };
};
const sized = (s, first) => (o) => s[o.style] || s[first];
const barbell = (w, v, z, r = 210) => [B(-w / 2, v - 14, w / 2, v + 14, z - 14, z + 14, METAL), ...[-1, 1].flatMap((s) => [...disc("u", s * (w / 2 - 150), v, z, r, 55, DARK), ...disc("u", s * (w / 2 - 85), v, z, r * 0.7, 40, RED, 6)])];
const shade = (c, k) => c.map((n) => Math.min(255, Math.round(n * k)));
const line = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };

/** Railings that stand alone. */
export const railing = (o) => {
  const w = o.w / 2, d = o.d / 2, h = o.h || 600, k = o.style || "wall", c = o.rgb || (k === "wall" ? [226, 221, 212] : DARK);
  if (k === "wall") return [B(-w, -d, w, d, 0, h, c)];
  const e = Math.min(d, 28), cap = B(-w, -e, w, e, h - 40, h, c), post = (u, r = 14) => B(u - r, -r, u + r, r, 0, h - 40, c);
  if (k === "glass") { const n = Math.max(1, Math.round(o.w / 1100)); return [cap, ...Array.from({ length: n + 1 }, (_, i) => post(-w + 14 + ((o.w - 28) * i) / n)), ...Array.from({ length: n }, (_, i) => ({ ...B(-w + (o.w * i) / n + 30, -6, -w + (o.w * (i + 1)) / n - 30, 6, 60, h - 45, [176, 218, 228]), mat: "glass" }))]; }
  const n = Math.max(1, Math.round(o.w / 140)); return [cap, B(-w, -10, w, 10, 60, 85, c), ...Array.from({ length: n + 1 }, (_, i) => post(-w + 14 + ((o.w - 28) * i) / n, i % n ? 8 : 16))];
};

const PLANTS = {
  bush: (o, r, pot) => [C(0, 0, r * 0.55, 0, 280, pot, { r2: r * 0.7 }), C(0, 0, r * 0.45, 280, 520, GREEN, { r2: r, n: 9 }), C(0, 0, r, 520, 860, shade(GREEN, 1.12), { r2: r * 0.35, n: 9 })],
  palm: (o, r, pot) => [C(0, 0, r * 0.36, 0, 260, pot, { r2: r * 0.46 }), C(0, 0, 38, 260, 1000, WOOD, { r2: 26, n: 7 }), ...Array.from({ length: 9 }, (_, i) => (i / 9) * TAU).flatMap((a, i) => { const z = 1000 + (i % 3) * 60, c = shade(GREEN, 1 + (i % 3) * 0.12); return [leaf(a, 10, r * 0.55, 18, 52, z, z + 150, c), leaf(a, r * 0.55, r, 52, 6, z + 150, z - 40, c)]; })],
  monstera: (o, r, pot) => [C(0, 0, r * 0.45, 0, 260, pot, { r2: r * 0.56 }), ...Array.from({ length: 10 }, (_, i) => i).flatMap((i) => { const a = i * 2.4, k = 0.55 + (i % 4) * 0.13, z = 420 + ((i * 7) % 10) * 55, c = shade(GREEN, 0.95 + (i % 3) * 0.13); return [leaf(a, 8, r * k * 0.5, 7, 7, 270, z, shade(GREEN, 0.8)), leaf(a, r * k * 0.5, r * k * 0.8, 20, r * 0.36, z, z + 40, c), leaf(a, r * k * 0.8, r * k * 1.25, r * 0.36, 12, z + 40, z - 60, c)]; })],
  cactus: (o, r, pot) => { const g = [72, 128, 84]; return [C(0, 0, r * 0.62, 0, 240, pot, { r2: r * 0.78 }), C(0, 0, r * 0.34, 240, 860, g, { n: 10 }), C(0, 0, r * 0.34, 860, 930, g, { n: 10, r2: r * 0.16 }), B(r * 0.3, -28, r * 0.75, 28, 440, 500, g), C(r * 0.72, 0, r * 0.17, 440, 700, g, { n: 8 }), B(-r * 0.7, -28, -r * 0.3, 28, 560, 620, g), C(-r * 0.68, 0, r * 0.16, 560, 780, g, { n: 8 })]; },
  tree: (o, r, pot) => { const g = [104, 132, 92]; return [C(0, 0, r * 0.48, 0, 320, pot, { r2: r * 0.6 }), C(0, 0, 24, 320, 900, WOOD, { n: 6 }), C(0, 0, r * 0.5, 820, 1010, g, { r2: r, n: 10 }), C(0, 0, r, 1010, 1220, shade(g, 1.08), { r2: r * 0.85, n: 10 }), C(0, 0, r * 0.85, 1220, 1420, shade(g, 1.16), { r2: r * 0.3, n: 10 })]; },
  snake: (o, r, pot) => [C(0, 0, r * 0.62, 0, 260, pot, { r2: r * 0.72 }), ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, k = r * 0.42 * Math.sqrt(i / 11), h = 860 - ((i * 53) % 260); return C(Math.cos(a) * k, Math.sin(a) * k, 34, 250, h, shade([66, 118, 72], 0.9 + (i % 3) * 0.16), { n: 4, r2: 5 }); })],
  flowers: (o, r, pot) => { const f = o.rgb ? [o.rgb, shade(o.rgb, 1.15)] : [[226, 96, 128], [246, 190, 84], [240, 236, 232]]; return [C(0, 0, r * 0.34, 0, 210, o.rgb ? WHITE : pot, { r2: r * 0.46 }), C(0, 0, r * 0.4, 210, 330, GREEN, { r2: r * 0.75, n: 9 }), ...Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, k = r * 0.85 * Math.sqrt((i + 0.4) / 12), z = 420 + ((i * 37) % 90) - k * 0.35; return C(Math.cos(a) * k, Math.sin(a) * k, r * 0.16, z - 34, z + 30, f[i % f.length], { n: 7, r2: r * 0.2 }); })]; },
  succulent: (o, r, pot) => [C(0, 0, r * 0.62, 0, 110, pot, { r2: r * 0.8 }), ...[0, 1, 2].flatMap((k) => Array.from({ length: 7 - k }, (_, i) => leaf((i / (7 - k)) * TAU + k * 0.5, 4, r * (1 - k * 0.28), 14, 6, 112 + k * 22, 142 + k * 38, shade([112, 164, 128], 0.9 + k * 0.14))))],
};
const plant = (o) => (PLANTS[o.style] || PLANTS.bush)(o, o.w / 2, o.rgb || POT);

const SHOES = [[52, 56, 66], [178, 92, 60], [226, 224, 218], [62, 92, 140], [168, 60, 58]];
const pair = (u, v, z, i) => [-1, 1].flatMap((s) => { const c = SHOES[i % 5]; return [B(u + s * 42 - 32, v - 110, u + s * 42 + 32, v + 110, z, z + 55, c), B(u + s * 42 - 32, v - 110, u + s * 42 + 32, v - 20, z + 55, z + 105, c)]; });
const coats = (us, v, top, long = 520) => us.flatMap((u, i) => [B(u - 105, v - 45, u + 105, v + 45, top - long + (i % 2) * 90, top - 60, SHOES[(i * 2 + 1) % 5]), B(u - 45, v - 35, u + 45, v + 35, top - 60, top, SHOES[(i * 2 + 1) % 5])]);
const rackZ = (o) => { const n = Math.max(2, Math.min(8, Math.round(o.n || 4))), h = o.h || 1400; return Array.from({ length: n }, (_, i) => Math.round(130 + ((h - 130) * i) / (n - 1))); };

/** Front of a wine fridge: glass, light and bottles. */
const cellar = (x, c) => {
  const o = c.item, k = o.style || "column"; if (k === "rack" || !c.faces([0, 1])) return;
  const h = o.h || CELLAR[k][2], v = o.d / 2 + 2, doors = k === "double" ? 2 : 1, s = o.w / doors;
  for (let j = 0; j < doors; j++) {
    const u0 = -o.w / 2 + j * s + 45, u1 = u0 + s - 90, z0 = 90, z1 = h - 60, q = [c.pt(u0, v, z0), c.pt(u1, v, z0), c.pt(u1, v, z1), c.pt(u0, v, z1)], g = x.createLinearGradient(...q[3], ...q[0]), on = 0.35 + 0.65 * c.on;
    g.addColorStop(0, rgba([Math.round(60 + 150 * on), Math.round(48 + 92 * on), Math.round(44 + 20 * on)], 1)); g.addColorStop(1, "rgb(38,28,30)"); shape(x, q); x.fillStyle = g; x.fill();
    const rows = Math.max(2, Math.round((z1 - z0) / 170)), n = Math.max(2, Math.round((u1 - u0) / 120));
    for (let r = 0; r < rows; r++) {
      const z = z0 + ((r + 0.42) * (z1 - z0)) / rows; x.strokeStyle = "rgba(196,150,100,.8)"; x.lineWidth = Math.max(1, 16 * c.k); line(x, [c.pt(u0, v, z - 52), c.pt(u1, v, z - 52)]);
      for (let i = 0; i < n; i++) { const p = c.pt(u0 + ((i + 0.5) * (u1 - u0)) / n, v, z); x.fillStyle = (i + r) % 3 ? "rgb(40,58,44)" : "rgb(96,34,44)"; x.beginPath(); x.arc(p[0], p[1], Math.max(1.2, 40 * c.k), 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.arc(p[0] - 11 * c.k, p[1] - 11 * c.k, Math.max(0.5, 10 * c.k), 0, TAU); x.fill(); }
    }
    x.strokeStyle = "rgba(190,196,206,.9)"; x.lineWidth = Math.max(1, 20 * c.k); const u = j ? u0 - 5 : u1 + 5; line(x, [c.pt(u, v + 20, h * 0.35), c.pt(u, v + 20, h * 0.65)]);
  }
};
const CELLAR = { column: [600, 600, 1500], double: [1200, 600, 1500], under: [600, 570, 820], small: [430, 480, 480], rack: [900, 330, 1100] };
const wine = (o) => {
  const k = o.style || "column", h = o.h || (CELLAR[k] || CELLAR.column)[2], w = o.w / 2, d = o.d / 2;
  if (k !== "rack") return [B(-w, -d, w, d, 0, h, o.rgb || DARK)];
  const c = o.rgb || BOARD, rows = Math.max(2, Math.round(h / 190)), n = Math.max(2, Math.round(o.w / 170)), out = [B(-w, -d, -w + 30, d, 0, h, c), B(w - 30, -d, w, d, 0, h, c)];
  for (let r = 0; r <= rows; r++) out.push(B(-w + 30, -d, w - 30, d, (r * (h - 25)) / rows, (r * (h - 25)) / rows + 25, c));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) if ((i * 5 + r * 3) % 7) { const u = -w + 30 + ((i + 0.5) * (o.w - 60)) / n, z = (r * (h - 25)) / rows + 30, b = (i + r) % 3 ? [44, 66, 48] : [104, 36, 46]; out.push(B(u - 38, -d + 20, u + 38, d - 70, z, z + 76, b), B(u - 14, d - 70, u + 14, d + 25, z + 24, z + 52, b)); }
  return out;
};

const MON = { one: [620, 180], two: [1240, 220], wide: [900, 220] };
const monitors = (o) => (o.style === "two" ? [-1, 1].map((s) => [s * o.w * 0.253, o.w * 0.48]) : [[0, o.w]]).map(([u, w]) => ({ u, w, h: w * (o.style === "wide" ? 0.44 : 0.6) }));
const swing = (c) => (c.on > 0.02 ? Math.sin(c.t * 2.4) * c.on : 0);

export const STYLES = {
  plant: { bush: N("Ronde", "Bushy"), palm: N("Palmier", "Palm"), monstera: N("Grandes feuilles", "Large leaves"), tree: N("Petit arbre, olivier", "Small tree, olive"), snake: N("Feuilles droites", "Snake plant"), cactus: N("Cactus", "Cactus"), flowers: N("Fleurs", "Flowers"), succulent: N("Succulente", "Succulent") },
  monitor: { one: N("Un écran", "One screen"), two: N("Deux écrans", "Two screens"), wide: N("Ultra-large", "Ultrawide") },
};

export const MORE = {
  // Screens and sound
  monitor: { g: "media", i: "mdi:monitor", s: MON.one, styles: STYLES.monitor, size: sized(MON, "one"), put: 1, n: N("Écran d'ordinateur", "Monitor"), dom: ["switch", "binary_sensor", "media_player", "device_tracker"], x: [POWER],
    parts: (o) => monitors(o).flatMap(({ u, w, h }) => [B(u - 90, -60, u + 90, 60, 730, 760, DARK), ...(o.style ? [B(u - 18, -45, u + 18, -20, 760, 860, DARK)] : []), B(u - w / 2, -20, u + w / 2, 20, 800, 800 + h, DARK)]),
    fx: (x, c) => { if (c.on > 0.02) for (const { u, w, h } of monitors(c.item)) screen(x, c, u - w / 2 + 15, u + w / 2 - 15, 23, 820, 780 + h, 200); } },
  pc: { g: "media", i: "mdi:desktop-tower", s: [220, 450], put: 1, col: 1, n: N("PC fixe", "Desktop PC"), dom: ["switch", "binary_sensor", "device_tracker", "sensor"], x: [POWER], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, o.h || 450, o.rgb || DARK)],
    fx: (x, c) => {
      const { w, d } = c.item, h = c.item.h || 450, hue = (i) => `hsla(${(c.t * 40 + i * 70) % 360},90%,62%,${0.25 + 0.75 * c.on})`;
      for (const s of [-1, 1]) if (c.faces([s, 0])) { const u = (s * w) / 2 + s * 2, q = [c.pt(u, -d / 2 + 35, 45), c.pt(u, d / 2 - 35, 45), c.pt(u, d / 2 - 35, h - 40), c.pt(u, -d / 2 + 35, h - 40)]; shape(x, q); x.fillStyle = "rgba(20,26,40,.92)"; x.fill(); if (c.on > 0.02) for (const [v, z, r] of [[-d * 0.12, h * 0.64, 62], [d * 0.24, h * 0.7, 48], [d * 0.24, h * 0.34, 48]]) { x.strokeStyle = x.shadowColor = hue(v + z); x.shadowBlur = 10 * c.on; x.lineWidth = Math.max(1.2, 16 * c.k); shape(x, Array.from({ length: 16 }, (_, i) => c.pt(u, v + Math.cos((i / 16) * TAU) * r, z + Math.sin((i / 16) * TAU) * r))); x.stroke(); } x.shadowBlur = 0; }
      if (c.faces([0, 1]) && c.on > 0.02) { x.strokeStyle = x.shadowColor = hue(1); x.shadowBlur = 10; x.lineWidth = Math.max(1.5, 18 * c.k); line(x, [c.pt(0, d / 2 + 2, 60), c.pt(0, d / 2 + 2, h - 60)]); x.shadowBlur = 0; }
    } },
  soundbar: { g: "media", i: "mdi:soundbar", s: [900, 110], put: 1, col: 1, n: N("Barre de son", "Soundbar"), dom: ["media_player", "switch", "binary_sensor"], x: [POWER], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, o.h || 70, o.rgb || DARK)], fx: (x, c) => { if (c.on > 0.02) { waves(x, c, 90, [140, 180, 255], 520, 3, 0.7); notes(x, c, 90); } } },

  // Appliances
  wine: { g: "home", i: "mdi:bottle-wine", s: CELLAR.column.slice(0, 2), styles: { column: N("Colonne", "Column"), double: N("Double colonne", "Double column"), under: N("Bloc sous plan de travail", "Under-counter block"), small: N("Petite, à poser", "Small, on a surface"), rack: N("Casier ouvert en bois", "Open wooden rack") }, size: (o) => (CELLAR[o.style] || CELLAR.column).slice(0, 2), put: (o) => o.style === "small", sup: 1, col: 1, onDefault: 1, n: N("Cave à vin", "Wine cellar"), dom: ["climate", "sensor", "binary_sensor", "switch"], x: [POWER], parts: wine, fx: cellar },

  // Machines
  ev_charger: { g: "machine", i: "mdi:ev-station", s: [320, 180], styles: { wall: N("Murale", "On the wall"), post: N("Sur pied", "On a post") }, fixed: 1, hud: 1, n: N("Borne de recharge", "EV charger"), dom: ["sensor", "binary_sensor", "switch"], x: [POWER, E("progress", ["sensor"], "battery"), E("remaining", ["sensor"])],
    parts: (o) => { const w = o.w / 2, d = o.d / 2; return [...(o.style === "post" ? [B(-w * 0.6, -d * 0.7, w * 0.6, d * 0.5, 0, 700, STEEL)] : []), B(-w, -d, w, d, 700, 1130, o.rgb || WHITE)]; },
    fx: (x, c) => {
      const { w, d } = c.item, f = d / 2 + 3, P = (t) => { const a = Math.sin(t * Math.PI); return c.pt(w * 0.3 + a * 170, f + 40 + t * 140, 760 * (1 - t) + 60 - a * 120 * (1 - t)); }, pts = Array.from({ length: 15 }, (_, i) => P(i / 14));
      x.lineCap = "round"; x.strokeStyle = "rgb(34,38,46)"; x.lineWidth = Math.max(1.6, 34 * c.k); line(x, pts);
      const col = c.on > 0.02 ? [88, 224, 140] : [96, 160, 255];
      if (c.faces([0, 1])) { const r = Math.min(w * 0.28, 95); x.strokeStyle = x.shadowColor = rgba(col, 0.95); x.shadowBlur = 12 * (0.3 + c.on); x.lineWidth = Math.max(1.5, 22 * c.k); const n = c.on > 0.02 && c.progress != null ? c.progress : 1; line(x, Array.from({ length: 25 }, (_, i) => c.pt(Math.sin((i / 24) * TAU * n) * r, f, 940 + Math.cos((i / 24) * TAU * n) * r))); x.shadowBlur = 0; }
      if (c.on > 0.02) for (let i = 0; i < 4; i++) { const p = P((c.t * 0.5 + i / 4) % 1); x.fillStyle = x.shadowColor = rgba(col, c.on); x.shadowBlur = 10; x.beginPath(); x.arc(p[0], p[1], Math.max(1.6, 26 * c.k), 0, TAU); x.fill(); x.shadowBlur = 0; }
    } },

  // Sport and leisure
  rower: { g: "sport", i: "mdi:rowing", s: [2200, 550], n: N("Rameur", "Rowing machine"), dom: SWITCH, x: [POWER],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, c = o.rgb || DARK, s = swing({ on: o.on, t: o.t || 0 }), seat = -w * 0.25 + s * w * 0.3; return [B(-w, -d * 0.8, -w + 70, d * 0.8, 0, 40, c), B(-w + 10, -30, -w + 60, 30, 40, 250, c), B(-w + 10, -35, w - 480, 35, 250, 300, METAL), B(w - 420, -d, w - 350, d, 0, 40, c), B(w - 640, -160, w - 600, -60, 210, 420, c), B(w - 640, 60, w - 600, 160, 210, 420, c), ...disc("v", w - 280, 0, 330, 270, 130, c, 10), B(w - 520, -25, w - 480, 25, 300, 780, c), B(w - 560, -120, w - 530, 120, 760, 930, DARK), B(seat - 130, -150, seat + 130, 150, 305, 355, RED), B(seat + 330, -230, seat + 355, 230, 500, 525, BOARD)]; },
    fx: (x, c) => { if (c.on < 0.02) return; const w = c.item.w / 2; for (let i = 0; i < 6; i++) { const f = (c.t * 0.8 + i / 6) % 1; blob(x, c, w - 120 + f * 420, Math.sin(i * 3) * 120, 330 + Math.sin(i * 5) * 160, 70, [170, 210, 255], 0.5 * c.on * (1 - f)); } } },
  bench: { g: "sport", i: "mdi:weight-lifter", s: [1700, 1350], styles: { bar: N("Banc et barre", "Bench and barbell"), flat: N("Banc plat seul", "Flat bench alone"), incline: N("Banc incliné", "Incline bench") }, size: sized({ bar: [1700, 1350], flat: [380, 1250], incline: [420, 1300] }, "bar"), n: N("Banc de musculation", "Weight bench"), dom: SWITCH,
    parts: (o) => { const d = o.d / 2, c = o.rgb || DARK, k = o.style || "bar", w = Math.min(150, o.w / 2), pad = k === "incline" ? [slope(-w, -d + 60, w, 40, 960, 440, 70, c), B(-w, 60, w, d - 60, 370, 440, c), B(-25, -d * 0.55, 25, -d * 0.45, 0, 640, STEEL)] : [B(-w, -d + 100, w, d - 60, 380, 450, c)]; return [...pad, B(-w - 30, -d + 180, w + 30, -d + 240, 0, 40, STEEL), B(-30, -d + 185, 30, -d + 235, 40, k === "incline" ? 300 : 380, STEEL), B(-w - 30, d - 200, w + 30, d - 140, 0, 40, STEEL), B(-30, d - 195, 30, d - 145, 40, 370, STEEL), ...(k === "bar" ? [...[-1, 1].flatMap((s) => [B(s * 520 - 30, -d + 120, s * 520 + 30, -d + 180, 0, 960, STEEL), B(s * 520 - 30, -d + 40, s * 520 + 30, -d + 420, 0, 45, STEEL)]), ...barbell(o.w, -d + 150, 985)] : [])]; } },
  pull_tower: { g: "sport", i: "mdi:human-handsup", s: [1100, 1050], styles: { full: N("Traction et dips", "Pull-ups and dips"), pull: N("Barre de traction seule", "Pull-up bar alone"), dips: N("Barres à dips seules", "Dip bars alone") }, pieces: 1, n: N("Station traction, dips", "Pull-up and dip station"), dom: SWITCH,
    parts: (o) => {
      const w = o.w / 2, d = o.d / 2, c = o.rgb || STEEL, k = o.style || "full", h = o.h || 1750, v = -d + 130, out = [];
      for (const s of [-1, 1]) { const u = s * (w - 130); out.push(B(u - 35, -d, u + 35, d, 0, 50, c), B(u - 32, v - 32, u + 32, v + 32, 50, k === "dips" ? 900 : h, c)); if (k !== "pull") out.push(B(u - 30, v + 32, u + 30, v + 560, 900, 945, c), B(u - 28, v + 340, u + 28, v + 550, 945, 975, DARK)); if (k === "dips") out.push(B(u - 30, v + 500, u + 30, v + 560, 50, 900, c)); }
      out.push(B(-w + 165, -d + 30, w - 165, -d + 90, 0, 45, c));
      if (k !== "dips") out.push(B(-w, v - 18, w, v + 18, h, h + 36, DARK), B(-w + 160, v - 30, w - 160, v - 5, h * 0.62, h * 0.62 + 50, c));
      if (k === "full") out.push(B(-140, v - 5, 140, v + 60, 980, 1420, DARK));
      return out;
    } },
  roman_chair: { g: "sport", i: "mdi:seat-recline-extra", s: [800, 900], styles: { knee: N("Relevé de jambes (dossier et bras)", "Leg raise (back and arms)"), back: N("Lombaires (banc à 45°)", "Back extension (45° bench)") }, size: sized({ knee: [800, 900], back: [650, 1250] }, "knee"), pieces: 1, n: N("Chaise romaine", "Roman chair"), dom: SWITCH,
    parts: (o) => {
      const w = o.w / 2, d = o.d / 2, c = o.rgb || STEEL;
      if (o.style === "back") return [B(-w, -d, w, -d + 60, 0, 45, c), B(-w, d - 60, w, d, 0, 45, c), B(-30, -d + 60, 30, d - 60, 0, 45, c), B(-28, -d * 0.35 - 28, 28, -d * 0.35 + 28, 45, 720, c), slope(-190, -d * 0.62, -20, d * 0.05, 940, 640, 80, DARK), slope(20, -d * 0.62, 190, d * 0.05, 940, 640, 80, DARK), slope(-28, d * 0.05, 28, d - 60, 600, 130, 50, c), B(-200, d * 0.62, 200, d * 0.62 + 90, 300, 390, DARK), B(-220, d - 160, 220, d - 60, 90, 120, c)];
      const v = -d + 110, out = [B(-150, v + 30, 150, v + 100, 850, 1400, DARK), B(-w + 60, v - 30, w - 60, v + 30, 760, 810, c)];
      for (const s of [-1, 1]) { const u = s * (w - 80); out.push(B(u - 32, -d, u + 32, d, 0, 50, c), B(u - 30, v - 30, u + 30, v + 30, 50, 1250, c), B(u - 28, v + 30, u + 28, v + 520, 860, 900, c), B(u - 55, v + 60, u + 55, v + 440, 900, 950, DARK), B(u - 18, v + 470, u + 18, v + 505, 900, 1060, DARK)); }
      return out;
    } },
  squat_rack: { g: "sport", i: "mdi:weight-lifter", s: [1750, 1400], pieces: 1, n: N("Rack à squat, cage", "Squat rack, power cage"), dom: SWITCH,
    parts: (o) => { const w = 560, d = o.d / 2 - 170, c = o.rgb || STEEL, h = o.h || 1750; return [...[-1, 1].flatMap((a) => [...[-1, 1].map((b) => B(a * w - 35, b * d - 35, a * w + 35, b * d + 35, 0, h, c)), B(a * w - 30, -d + 35, a * w + 30, d - 35, 0, 55, c), B(a * w - 30, -d + 35, a * w + 30, d - 35, h - 60, h, c), B(a * w - 25, -d + 35, a * w + 25, d - 35, 620, 670, RED)]), B(-w + 35, -d - 30, w - 35, -d + 30, 0, 55, c), B(-w + 35, -d - 30, w - 35, -d + 30, h - 60, h, c), B(-w + 35, d - 18, w - 35, d + 18, h - 50, h - 14, DARK), ...barbell(o.w, d + 60, 1130, 200)]; } },
  dumbbells: { g: "sport", i: "mdi:dumbbell", s: [1300, 480], n: N("Haltères sur rack", "Dumbbell rack"), dom: [],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, c = o.rgb || STEEL, n = Math.max(2, Math.round(o.w / 210)), out = [-1, 1].flatMap((s) => [B(s * (w - 25) - 25, -d, s * (w - 25) + 25, d, 0, 45, c), B(s * (w - 25) - 25, -d, s * (w - 25) + 25, -d + 60, 45, 760, c)]); [[330, 40], [690, -70]].forEach(([z, v], r) => { out.push(B(-w + 50, v - 140, w - 50, v + 140, z - 30, z, c)); for (let i = 0; i < n; i++) { const u = -w + 50 + ((i + 0.5) * (o.w - 100)) / n, k = 48 + i * 3 - r * 8; out.push(B(u - 14, v - 60, u + 14, v + 60, z + k - 14, z + k + 14, METAL), C(u, v - 95, k, z, z + k * 2, DARK, { n: 6 }), C(u, v + 95, k, z, z + k * 2, DARK, { n: 6 })); } }); return out; } },
  treadmill: { g: "sport", i: "mdi:run-fast", s: [800, 1800], n: N("Tapis de course", "Treadmill"), dom: SWITCH, x: [POWER],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, c = o.rgb || DARK; return [B(-w, -d + 60, w, d, 40, 150, c), B(-w + 110, -d + 330, w - 110, d - 20, 150, 158, GREY), B(-w, -d, w, -d + 330, 150, 240, c), ...[-1, 1].flatMap((s) => [B(s * (w - 45) - 30, -d + 250, s * (w - 45) + 30, -d + 320, 240, 1000, STEEL), B(s * (w - 45) - 25, -d + 320, s * (w - 45) + 25, -d + 800, 890, 940, STEEL)]), B(-w + 20, -d + 210, w - 20, -d + 300, 1000, 1230, DARK)]; },
    fx: (x, c) => { if (c.on < 0.02) return; const w = c.item.w / 2 - 120, v0 = -c.item.d / 2 + 335, v1 = c.item.d / 2 - 25; x.strokeStyle = `rgba(240,244,250,${0.6 * c.on})`; x.lineWidth = Math.max(1, 18 * c.k); for (let i = 0; i < 6; i++) { const v = v0 + (((c.t * 0.9 + i / 6) % 1) * (v1 - v0)); line(x, [c.pt(-w, v, 160), c.pt(w, v, 160)]); } if (c.faces([0, 1])) screen(x, c, -w * 0.7, w * 0.7, -c.item.d / 2 + 303, 1040, 1190, 160); } },
  bike: { g: "sport", i: "mdi:bike", s: [550, 1150], n: N("Vélo d'appartement", "Exercise bike"), dom: SWITCH, x: [POWER],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, c = o.rgb || DARK; return [B(-w, -d + 40, w, -d + 100, 0, 45, STEEL), B(-w, d - 100, w, d - 40, 0, 45, STEEL), B(-25, -d + 100, 25, d - 100, 45, 90, STEEL), ...disc("u", 0, -d + 330, 350, 240, 60, c, 10), B(-28, 150, 28, 215, 90, 760, STEEL), B(-120, 60, 120, 320, 760, 820, DARK), B(-28, -d + 300, 28, -d + 360, 590, 960, STEEL), B(-230, -d + 260, 230, -d + 300, 950, 985, DARK), B(-120, -d + 220, 120, -d + 250, 985, 1130, DARK)]; },
    fx: (x, c) => { const a = c.t * 5 * c.on; for (const s of [-1, 1]) { const u = s * 90, y = Math.cos(a + (s > 0 ? Math.PI : 0)) * 130, z = Math.sin(a + (s > 0 ? Math.PI : 0)) * 130, o = c.pt(u, 20, 300), p = c.pt(u, 20 + y, 300 + z); x.strokeStyle = "rgb(170,176,188)"; x.lineCap = "round"; x.lineWidth = Math.max(1.2, 28 * c.k); line(x, [o, p]); x.strokeStyle = "rgb(40,44,54)"; x.lineWidth = Math.max(1.6, 40 * c.k); line(x, [c.pt(u - 40, 20 + y, 300 + z), c.pt(u + 40, 20 + y, 300 + z)]); } } },
  punching_bag: { g: "sport", i: "mdi:boxing-glove", s: [380, 380], fixed: 1, n: N("Sac de frappe", "Punching bag"), dom: SWITCH, parts: (o) => { const r = o.w / 2, c = o.rgb || RED; return [C(0, 0, r * 0.94, 500, 560, DARK), C(0, 0, r, 560, 1330, c), C(0, 0, r, 1330, 1390, DARK, { r2: r * 0.6 }), C(0, 0, 14, 1390, 1720, METAL, { n: 5 })]; } },
  yoga_mat: { g: "sport", i: "mdi:yoga", s: [650, 1800], flat: 1, n: N("Tapis de sport", "Exercise mat"), dom: [], floor: (x, c) => { const { w, d } = c.item; x.fillStyle = rgba(c.item.rgb || [104, 88, 160], 0.95); x.fillRect(-w / 2, -d / 2, w, d); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 16; x.strokeRect(-w / 2 + 50, -d / 2 + 50, w - 100, d - 100); x.fillStyle = `rgba(8,12,34,${(1 - c.amb) * 0.8})`; x.fillRect(-w / 2, -d / 2, w, d); } },
  drums: { g: "sport", i: "mdi:music", s: [1700, 1500], n: N("Batterie (musique)", "Drum kit"), dom: SWITCH, x: [POWER],
    parts: (o) => { const k = Math.min(o.w / 1700, o.d / 1500), c = o.rgb || RED, S = (n) => n * k, stand = (u, v, h) => [C(S(u), S(v), S(90), 0, 20, METAL, { n: 3 }), C(S(u), S(v), 11, 20, h, METAL, { n: 4 })], skin = (u, v, r, z0, z1) => [C(S(u), S(v), S(r), z0, z1, c), C(S(u), S(v), S(r) * 0.96, z1, z1 + 12, WHITE)], cym = (u, v, r, h) => [...stand(u, v, h), C(S(u), S(v), S(r), h, h + 14, BRASS, { n: 18, r2: S(r) * 0.5 })];
      return [...disc("v", 0, S(290), S(280), S(270), S(400), c, 10), ...disc("v", 0, S(500), S(280), S(245), S(20), WHITE, 10), ...skin(-190, 130, 150, 660, 830), ...skin(170, 130, 165, 650, 830), ...stand(-380, -190, 500), ...skin(-380, -190, 180, 500, 620), ...skin(490, -120, 210, 190, 590), ...cym(-650, 0, 175, 830), ...cym(-520, 420, 230, 1160), ...cym(560, 380, 260, 1090), C(0, S(-520), S(70), 0, 30, METAL, { n: 3 }), C(0, S(-520), 22, 30, 440, METAL, { n: 5 }), C(0, S(-520), S(165), 440, 510, DARK)]; },
    fx: (x, c) => { if (c.on < 0.02) return; const k = Math.min(c.item.w / 1700, c.item.d / 1500); [[-650, 0, 845], [-520, 420, 1175], [560, 380, 1105], [-380, -190, 634]].forEach(([u, v, z], i) => { const f = (c.t * 1.6 + i * 0.37) % 1; x.strokeStyle = rgba([255, 226, 150], 0.8 * (1 - f) * c.on); x.lineWidth = Math.max(1, 22 * c.k); shape(x, Array.from({ length: 20 }, (_, j) => c.pt(u * k + Math.cos((j / 20) * TAU) * (150 + f * 200), v * k + Math.sin((j / 20) * TAU) * (150 + f * 200), z + f * 60))); x.stroke(); }); notes(x, c, 1150); } },

  // Furniture
  rack: { g: "furniture", i: "mdi:library-shelves", s: [1000, 400], pieces: 1, sup: 1, levels: 4, tiers: rackZ, n: N("Étagère industrielle ouverte", "Open industrial shelving"), dom: [],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, z = rackZ(o), h = z[z.length - 1], c = o.rgb || BOARD; return [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => B(a > 0 ? w - 28 : -w, b > 0 ? d - 28 : -d, a > 0 ? w : -w + 28, b > 0 ? d : -d + 28, 0, h + 60, STEEL)), ...z.flatMap((t) => [{ ...B(-w + 28, -d + 6, w - 28, d - 6, t - 34, t, c), mat: "wood" }, B(-w, -d + 28, -w + 22, d - 28, t - 40, t - 12, STEEL), B(w - 22, -d + 28, w, d - 28, t - 40, t - 12, STEEL)])]; } },
  coat_rack: { g: "furniture", i: "mdi:coat-rack", s: [500, 500], styles: { stand: N("Sur pied", "Stand"), wall: N("Mural", "On the wall"), bench: N("Avec banc d'entrée", "With a hall bench") }, size: sized({ stand: [500, 500], wall: [900, 140], bench: [1100, 420] }, "stand"), n: N("Portemanteau", "Coat rack"), dom: [],
    parts: (o) => {
      const w = o.w / 2, d = o.d / 2, c = o.rgb || WOOD, k = o.style || "stand";
      if (k === "stand") return [C(0, 0, w * 0.8, 0, 35, c), C(0, 0, 24, 35, 1450, c, { n: 7 }), ...Array.from({ length: 4 }, (_, i) => leaf((i / 4) * TAU + 0.4, 15, w * 0.75, 12, 12, 1330, 1420, c)), ...[0.4, 2.0, 3.6].flatMap((a, i) => { const u = Math.cos(a) * w * 0.5, v = Math.sin(a) * w * 0.5, q = SHOES[(i * 2 + 1) % 5]; return [C(u, v, 125, 720 + i * 60, 1180, q, { n: 8, r2: 80 }), C(u, v, 80, 1180, 1330, q, { n: 8, r2: 25 })]; })];
      const n = Math.max(2, Math.round(o.w / 260)), us = Array.from({ length: n }, (_, i) => -w + ((i + 0.5) * o.w) / n), hooks = us.map((u) => B(u - 10, -d + 30, u + 10, -d + 90, 1230, 1255, STEEL));
      const hung = coats(us.filter((_, i) => i % 3 !== 2), -d + 85, 1230, 560);
      if (k === "wall") return [B(-w, -d, w, -d + 30, 1190, 1310, c), ...hooks, ...hung];
      return [B(-w, -d, w, -d + 30, 430, 1310, c), B(-w, -d + 30, w, d, 380, 430, c), B(-w, -d + 30, -w + 35, d, 0, 380, c), B(w - 35, -d + 30, w, d, 0, 380, c), ...hooks, ...hung, ...us.flatMap((u, i) => (i % 2 ? [] : pair(u, 40, 0, i)))];
    } },
  shoe_cabinet: { g: "furniture", i: "mdi:shoe-sneaker", s: [800, 260], styles: { closed: N("Fermé, à abattants", "Closed, tilting doors"), open: N("Ouvert, à étagères", "Open shelves"), bench: N("Banc à chaussures", "Shoe bench") }, size: sized({ closed: [800, 260], open: [800, 320], bench: [900, 360] }, "closed"), sup: 1, n: N("Meuble à chaussures", "Shoe cabinet"), dom: [],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, k = o.style || "closed", c = o.rgb || (k === "closed" ? WHITE : BOARD), h = o.h || (k === "bench" ? 450 : k === "open" ? 760 : 980); if (k === "closed") return [B(-w, -d, w, d, 0, h, c)]; const rows = k === "bench" ? 2 : 3, n = Math.max(2, Math.round(o.w / 220)), out = [B(-w, -d, -w + 28, d, 0, h - 30, c), B(w - 28, -d, w, d, 0, h - 30, c), B(-w, -d, w, d, h - 30, h, k === "bench" ? [120, 112, 104] : c)]; for (let r = 0; r < rows; r++) { const z = 40 + (r * (h - 70)) / rows; out.push(B(-w + 28, -d, w - 28, d, z - 22, z, c)); for (let i = 0; i < n; i++) if ((i + r * 2) % 5 !== 4) out.push(...pair(-w + 28 + ((i + 0.5) * (o.w - 56)) / n, 0, z, i + r)); } return out; },
    fx: (x, c) => { const o = c.item; if ((o.style || "closed") !== "closed" || !c.faces([0, 1])) return; const h = o.h || 980, v = o.d / 2 + 2; for (let i = 0; i < 3; i++) { const z0 = 40 + (i * (h - 60)) / 3, z1 = z0 + (h - 60) / 3 - 18; shape(x, [c.pt(-o.w / 2 + 25, v, z0), c.pt(o.w / 2 - 25, v, z0), c.pt(o.w / 2 - 25, v, z1), c.pt(-o.w / 2 + 25, v, z1)]); x.strokeStyle = "rgba(60,50,40,.4)"; x.lineWidth = Math.max(1, 12 * c.k); x.stroke(); x.strokeStyle = "rgba(60,50,40,.7)"; x.lineWidth = Math.max(1.2, 20 * c.k); line(x, [c.pt(-60, v, z1 - 40), c.pt(60, v, z1 - 40)]); } } },
  railing: { g: "furniture", i: "mdi:fence", s: [1500, 100], styles: { wall: N("Muret", "Low wall"), bars: N("Barreaux", "Bars"), glass: N("Verre", "Glass") }, size: sized({ wall: [1500, 100], bars: [1500, 60], glass: [1500, 60] }, "wall"), fixed: 1, free: 1, n: N("Rambarde, muret", "Railing, low wall"), dom: [], parts: railing },
  plant: { g: "furniture", i: "mdi:flower", s: [450, 450], styles: STYLES.plant, size: sized({ bush: [450, 450], palm: [1000, 1000], monstera: [750, 750], tree: [700, 700], snake: [350, 350], cactus: [360, 360], flowers: [320, 320], succulent: [200, 200] }, "bush"), put: 1, n: N("Plante", "Plant"), dom: ["plant", "sensor", "binary_sensor"], parts: plant },

  // Bathroom
  scale: { g: "bath", i: "mdi:scale-bathroom", s: [320, 320], fixed: 1, fresh: 1, n: N("Pèse-personne connecté", "Connected scale"), dom: ["sensor"], parts: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 32, o.rgb || [44, 50, 62])],
    fx: (x, c) => { const w = c.item.w * 0.26, v = -c.item.d * 0.3, q = [c.pt(-w, v - 34, 34), c.pt(w, v - 34, 34), c.pt(w, v + 34, 34), c.pt(-w, v + 34, 34)]; shape(x, q); x.fillStyle = c.on > 0.02 ? `rgba(120,220,255,${0.35 + 0.65 * c.on})` : "rgba(150,160,176,.45)"; x.fill(); if (c.on > 0.02) { ring(x, c, 210 + 60 * ((c.t * 0.6) % 1), 34, [120, 220, 255], 0.7 * (1 - ((c.t * 0.6) % 1)) * c.on, 20); if (c.value) { const p = c.pt(0, 0, 700), s = Math.max(12, 150 * c.k); x.globalAlpha = c.on; x.font = `700 ${s}px sans-serif`; x.textAlign = "center"; x.lineWidth = s * 0.25; x.strokeStyle = "rgba(12,18,32,.85)"; x.strokeText(c.value, ...p); x.fillStyle = "#fff"; x.fillText(c.value, ...p); x.globalAlpha = 1; } } } },
};
