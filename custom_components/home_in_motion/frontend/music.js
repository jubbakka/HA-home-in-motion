// Musical instruments. Same rules as items.js, which adds them to the catalogue.
import { B, C, N, E, WOOD, WHITE, DARK, METAL, notes, ring, rgba, shape, clampU, TAU } from "./kit.js";

const BRASS = [212, 172, 84], SPRUCE = [206, 152, 88], VARNISH = [150, 74, 34], BLACK = [34, 36, 42], EBONY = [44, 34, 30], IVORY = [244, 242, 236];
const PLUGGED = ["switch", "binary_sensor", "sensor", "input_boolean", "media_player"], POWER = E("power", ["sensor"], "power");
const sized = (s, first) => (o) => s[o.style] || s[first];
const line = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };
const stroke = (x, c, w, color, pts) => { x.lineCap = x.lineJoin = "round"; x.strokeStyle = color; x.lineWidth = Math.max(0.7, w * c.k); line(x, pts); };
/** A tube bent through points of the local frame, lit like the solids. */
const tube = (x, c, w, color, pts) => { const q = pts.map((p) => c.pt(...p)), lit = (m) => rgba(color.map((n) => Math.round(Math.min(255, n * m * c.v))), 1); stroke(x, c, w * 1.25, lit(0.6), q); stroke(x, c, w * 0.8, lit(1.1), q); };
/** A closed outline (u, z), rounded through its points. */
const smooth = (p, m = 4) => p.flatMap((b, i) => { const a = p[(i - 1 + p.length) % p.length], c = p[(i + 1) % p.length], d = p[(i + 2) % p.length]; return Array.from({ length: m }, (_, j) => { const t = j / m; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); }); });
const mirrored = (p) => [...p, ...p.slice(1).reverse().map(([u, z]) => [-u, z])];
/** An upright board cut along an outline, `v0` to `v1` thick: its edge first, then the side one sees. */
function board(x, c, out, v0, v1, color) {
  const front = c.faces([0, 1]), far = front ? v0 : v1, near = front ? v1 : v0, lit = (m) => rgba(color.map((n) => Math.round(Math.min(255, n * m * c.v))), 1);
  let turn = 0; out.forEach((p, i) => { const q = out[(i + 1) % out.length]; turn += p[0] * q[1] - q[0] * p[1]; });
  out.forEach((p, i) => { const q = out[(i + 1) % out.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, up = ((p[0] - q[0]) / l) * Math.sign(turn); shape(x, [c.pt(p[0], far, p[1]), c.pt(q[0], far, q[1]), c.pt(q[0], near, q[1]), c.pt(p[0], near, p[1])]); x.fillStyle = x.strokeStyle = lit(0.72 + 0.3 * up); x.lineWidth = 0.6; x.fill(); x.stroke(); });
  shape(x, out.map(([u, z]) => c.pt(u, near, z))); x.fillStyle = lit(0.9); x.fill();
}
/** A bar that climbs from height za at u0 to zb at u1. */
const bar = (u0, u1, v0, v1, za, zb, t, c) => ({ ...B(u0, v0, u1, v1, Math.min(za, zb), Math.max(za, zb) + t, c), lows: [za, zb, zb, za], tops: [za + t, zb + t, zb + t, za + t] });
/** Three thin legs around a pole. */
const tripod = (r, h, u = 0, v = 0) => [...[0.5, 2.6, 4.7].map((a) => { const e = [Math.cos(a), Math.sin(a)], at = (d, w) => [u + e[0] * d - e[1] * w, v + e[1] * d + e[0] * w], up = Math.min(150, h * 0.4); return { q: [at(8, -9), at(r, -9), at(r, 9), at(8, 9)], z0: 0, z1: up + 18, lows: [up, 0, 0, up], tops: [up + 18, 18, 18, up + 18], c: DARK }; }), C(u, v, 12, 40, h, DARK, { n: 5 })];
/** Black keys, in groups of two and three, and the gaps between the white ones. */
function keys(x, c, u0, u1, v0, v1, z) {
  if (!c.faces([0, 1])) return;
  const n = Math.max(14, Math.round((u1 - u0) / 30)), s = (u1 - u0) / n, ink = `rgba(24,24,28,${0.5 + 0.5 * clampU(c.v)})`;
  for (let i = 1; i < n; i++) {
    if (s * c.k > 2) stroke(x, c, 3, "rgba(90,90,96,.5)", [c.pt(u0 + i * s, v0, z), c.pt(u0 + i * s, v1, z)]);
    if ([0, 3].includes(i % 7)) continue; const u = u0 + i * s, h = s * 0.3;
    shape(x, [c.pt(u - h, v0, z), c.pt(u + h, v0, z), c.pt(u + h, v0 + (v1 - v0) * 0.6, z), c.pt(u - h, v0 + (v1 - v0) * 0.6, z)]); x.fillStyle = ink; x.fill();
  }
}
const oval = (x, c, u, v, z, r, color, up = true, squash = 1) => { shape(x, Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU, p = Math.cos(a) * r, q = Math.sin(a) * r * squash; return up ? c.pt(u + p, v, z + q) : c.pt(u + p, v + q, z); })); x.fillStyle = color; x.fill(); };

// Guitars: outline of the body, thickness, and where the neck ends.
const FOLK = smooth(mirrored([[0, 0], [110, 6], [178, 60], [198, 140], [184, 215], [148, 268], [132, 310], [142, 365], [150, 415], [122, 468], [55, 490]]));
const ROCK = smooth([[0, 0], [90, 6], [150, 48], [166, 120], [150, 185], [124, 235], [127, 290], [150, 345], [160, 398], [140, 418], [104, 376], [62, 345], [0, 342], [-62, 352], [-104, 412], [-146, 455], [-172, 432], [-162, 360], [-132, 290], [-124, 235], [-150, 185], [-166, 120], [-150, 48], [-90, 6]]);
const GUITAR = { acoustic: { t: 105, z: [150, 640], out: FOLK, neck: 1080, c: SPRUCE }, electric: { t: 46, z: [170, 590], out: ROCK, neck: 1050, c: [178, 44, 40] }, bass: { t: 46, z: [170, 600], out: ROCK, neck: 1260, c: [58, 98, 142] } };
const guitar = (o) => {
  const g = GUITAR[o.style] || GUITAR.acoustic, a = g.z[0], f = g.t / 2, head = g === GUITAR.acoustic ? WOOD : o.rgb || g.c;
  return [...tripod(o.w * 0.34, 700, 0, -f - 26), B(-95, -f - 36, -75, f + 20, a - 24, a, DARK), B(75, -f - 36, 95, f + 20, a - 24, a, DARK), B(-95, -f - 36, 95, -f - 16, a - 24, a, DARK), B(-27, f - 28, 27, f + 6, a + 300, g.neck, EBONY), B(-40, f - 32, 40, f - 6, g.neck, g.neck + 165, head)];
};
const guitarFx = (x, c) => {
  const o = c.item, g = GUITAR[o.style] || GUITAR.acoustic, [a, b] = g.z, k = o.w / 420, f = g.t / 2;
  board(x, c, g.out.map(([u, z]) => [u * k, z + a]), -f, f, o.rgb || g.c);
  if (!c.faces([0, 1])) { board(x, c, [[-12, 60], [12, 60], [12, 700], [-12, 700]], -f - 38, -f - 14, DARK); return; }
  board(x, c, [[-27, a + (b - a) * 0.72], [27, a + (b - a) * 0.72], [27, g.neck], [-27, g.neck]], f, f + 8, EBONY); board(x, c, [[-40, g.neck], [40, g.neck], [34, g.neck + 165], [-34, g.neck + 165]], f - 30, f - 6, g === GUITAR.acoustic ? WOOD : o.rgb || g.c);
   const v = g.t / 2 + 2, ac = g === GUITAR.acoustic, h = b - a, n = g === GUITAR.bass ? 4 : 6;
  if (ac) { oval(x, c, 0, v, a + h * 0.63, 56, "rgba(120,74,36,.9)"); oval(x, c, 0, v, a + h * 0.63, 46, "rgba(30,20,14,.95)"); } else for (const f of [0.38, 0.55]) stroke(x, c, 30, "rgba(28,28,32,.95)", [c.pt(-38, v, a + h * f), c.pt(38, v, a + h * f)]);
  stroke(x, c, 16, ac ? "rgba(50,32,22,.95)" : "rgba(214,218,224,.95)", [c.pt(-50, v, a + h * 0.24), c.pt(50, v, a + h * 0.24)]);
  for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 38; stroke(x, c, 2.5, "rgba(236,232,220,.55)", [c.pt(u, v + 5, a + h * 0.24), c.pt(u * 0.8, v + 9, g.neck)]); }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) oval(x, c, s * 46, g.t / 2 - 12, g.neck + 40 + i * 44, 9, "rgba(220,222,228,.95)");
};

// The violin family shares one outline; only the sizes change.
const VIOLIN = { violin: { z: [420, 780], top: 1010, w: 105, t: 55 }, cello: { z: [170, 930], top: 1330, w: 220, t: 130 }, bass: { z: [170, 1290], top: 1900, w: 330, t: 200 } };
const WAIST = smooth(mirrored([[0, 0], [0.55, 0.01], [0.92, 0.1], [1, 0.22], [0.88, 0.34], [0.64, 0.41], [0.56, 0.5], [0.62, 0.59], [0.8, 0.66], [0.82, 0.8], [0.64, 0.94], [0.25, 1]]));
const strings = (o) => {
  const g = VIOLIN[o.style] || VIOLIN.violin, small = g === VIOLIN.violin, [a, b] = g.z, c = o.rgb || VARNISH, f = g.t / 2, n = g.w * 0.13;
  return [...(small ? [...tripod(150, 470, 0, -f - 20), B(-60, -f - 25, 60, f + 15, a - 18, a, DARK)] : [C(0, 0, 9, 0, a, METAL, { n: 5 }), ...tripod(g.w * 0.75, a + 260, 0, -f - 26)]),
    B(-n, f - 6, n, f + g.t * 0.22, a + (b - a) * 0.62, b, EBONY), B(-n, f - g.t * 0.3, n, f + g.t * 0.16, b, g.top, EBONY), C(0, f - 4, n * 1.7, g.top, g.top + g.w * 0.45, c, { n: 8, r2: n })];
};
const stringsFx = (x, c) => {
  const g = VIOLIN[c.item.style] || VIOLIN.violin, [a, b] = g.z, h = b - a, f = g.t / 2, v = f + 2, w = g.w, n = w * 0.13;
  board(x, c, WAIST.map(([u, z]) => [u * w, a + z * h]), -f, f, c.item.rgb || VARNISH); if (!c.faces([0, 1])) return;
  board(x, c, [[-n, a + h * 0.62], [n, a + h * 0.62], [n * 0.8, g.top], [-n * 0.8, g.top]], f, f + g.t * 0.2, EBONY);
  for (const s of [-1, 1]) stroke(x, c, w * 0.06, "rgba(34,18,10,.9)", [[0.36, 0.56], [0.42, 0.53], [0.4, 0.44], [0.46, 0.36], [0.52, 0.33]].map(([u, z]) => c.pt(s * u * w, v, a + h * z)));
  stroke(x, c, w * 0.22, "rgba(40,30,26,.95)", [c.pt(0, v, a + h * 0.07), c.pt(0, v, a + h * 0.26)]); stroke(x, c, w * 0.07, "rgba(226,196,150,.95)", [c.pt(-w * 0.22, v, a + h * 0.42), c.pt(w * 0.22, v, a + h * 0.42)]);
  for (const s of [-1.5, -0.5, 0.5, 1.5]) stroke(x, c, 2.5, "rgba(238,234,224,.6)", [c.pt(s * w * 0.07, v + 4, a + h * 0.24), c.pt(s * w * 0.05, v + g.t * 0.22, g.top)]);
};

const WIND = {
  sax: { parts: () => [...tripod(190, 430), C(125, 0, 46, 560, 690, BRASS, { n: 12, r2: 92 })], fx: (x, c) => { tube(x, c, 26, BRASS, [[-62, 0, 1010], [-40, 0, 1055], [0, 0, 1040], [8, 0, 960]]); tube(x, c, 52, BRASS, [[8, 0, 960], [14, 0, 520]]); tube(x, c, 74, BRASS, [[14, 0, 520], [30, 0, 440], [70, 0, 415], [110, 0, 450], [124, 0, 570]]); if (c.faces([0, 1])) for (let i = 0; i < 6; i++) oval(x, c, 10, 30, 560 + i * 62, 15, "rgba(255,240,196,.95)"); oval(x, c, 125, 0, 691, 78, "rgba(116,82,30,.95)", false); } },
  trumpet: { parts: () => [...tripod(150, 330), C(0, 0, 66, 330, 400, BRASS, { n: 12, r2: 22 })], fx: (x, c) => { tube(x, c, 20, BRASS, [[0, 0, 400], [0, 0, 760], [28, 0, 800], [62, 0, 780], [66, 0, 560], [40, 0, 520], [30, 0, 560], [30, 0, 860]]); for (let i = 0; i < 3; i++) tube(x, c, 24, METAL, [[4, 0, 590 + i * 42], [64, 0, 590 + i * 42]]); tube(x, c, 26, METAL, [[30, 0, 860], [30, 0, 885]]); } },
  clarinet: { parts: () => [...tripod(130, 160), C(0, 0, 38, 160, 240, BLACK, { n: 12, r2: 20 }), C(0, 0, 17, 240, 700, BLACK, { n: 9 }), C(0, 0, 17, 700, 800, BLACK, { n: 9, r2: 8 })], fx: (x, c) => { for (const z of [245, 440, 560, 695]) ring(x, c, 19, z, [220, 224, 232], 0.95, 10); for (let i = 0; i < 7; i++) if (c.faces([0, 1])) oval(x, c, 0, 18, 290 + i * 55, 8, "rgba(222,226,234,.95)"); } },
};

const HAND = {
  djembe: (o) => { const c = o.rgb || [142, 88, 48], r = o.w / 2; return [C(0, 0, r * 0.62, 0, 260, c, { r2: r * 0.42 }), C(0, 0, r * 0.42, 260, 540, c, { r2: r * 0.98 }), C(0, 0, r * 0.99, 540, 580, DARK), C(0, 0, r * 0.93, 580, 592, IVORY)]; },
  congas: (o) => { const c = o.rgb || [168, 62, 36], r = o.w * 0.235; return [-1, 1].flatMap((s) => { const u = s * o.w * 0.26, k = s > 0 ? 1 : 0.9; return [C(u, 0, r * 0.7, 0, 300, c, { r2: r * k }), C(u, 0, r * k, 300, 720, c, { r2: r * k * 0.9 }), C(u, 0, r * k * 0.96, 720, 750, METAL), C(u, 0, r * k * 0.88, 750, 762, IVORY)]; }); },
  cajon: (o) => [B(-o.w / 2, -o.d / 2, o.w / 2, o.d / 2, 0, 480, o.rgb || SPRUCE)],
  marimba: (o) => {
    const w = o.w / 2, d = o.d / 2, n = Math.max(8, Math.round(o.w / 95)), s = (o.w - 100) / n, reach = (i) => d * (0.96 - 0.5 * (i / n));
    return [...[-1, 1].flatMap((a) => [B(a * (w - 60) - 25, -d * 0.7, a * (w - 60) + 25, d * 0.7, 0, 50, DARK), B(a * (w - 60) - 22, -22, a * (w - 60) + 22, 22, 50, 800, DARK)]), B(-w + 40, -28, w - 40, 28, 760, 800, DARK),
      ...Array.from({ length: n }, (_, i) => { const u = -w + 50 + i * s; return B(u + 5, -reach(i), u + s - 5, reach(i), 820, 846, o.rgb || [128, 58, 34]); })];
  },
};

/** The curved side of a grand piano: how far it reaches to the right, from the keyboard (0) to the tail (1). */
const CURVE = [[0, 1], [0.3, 1], [0.48, 0.86], [0.62, 0.52], [0.8, 0.3], [0.94, 0.18], [1, 0.02]];
const grand = (o) => {
  const w = o.w / 2, d = o.d / 2, c = o.rgb || BLACK, front = d - 170, long = front + d, at = ([f, r]) => [-w + 2 * w * (0.32 + 0.68 * clampU(r)), front - f * long], out = [];
  for (let i = 0; i + 1 < CURVE.length; i++) {
    const [r0, v0] = at(CURVE[i]), [r1, v1] = at(CURVE[i + 1]), q = [[-w, v1], [r1, v1], [r0, v0], [-w, v0]], lid = (u) => 965 + (u + w) * 0.5;
    out.push({ q, z0: 620, z1: 930, c }, { q, z0: 930, z1: 936, c: [186, 134, 72] });
    if (i) out.push({ q, z0: 940, z1: lid(Math.max(r0, r1)), c, lows: [945, lid(r1) - 20, lid(r0) - 20, 945], tops: [965, lid(r1), lid(r0), 965] });
  }
  for (const [u, v] of [[-w + 110, front - 90], [w - 110, front - 90], [-w + 260, -d + 230]]) out.push(C(u, v, 48, 0, 620, c, { n: 8, r2: 62 }));
  return [...out, B(-w, front, -w + 70, d, 620, 790, c), B(w - 70, front, w, d, 620, 790, c), B(-w + 70, front, w - 70, d - 10, 620, 715, IVORY), B(-45, front - 80, 45, front - 55, 70, 620, c), B(-70, front - 90, 70, front - 20, 50, 70, BRASS)];
};

const deck = (o, u, z) => [C(u, 0, Math.min(o.d * 0.4, 155), z, z + 14, METAL, { n: 20 }), C(u, 0, Math.min(o.d * 0.38, 148), z + 14, z + 20, BLACK, { n: 20 })];
const decksOf = (o) => (o.style === "dj" ? [-o.w / 2 + 225, o.w / 2 - 225] : [-o.w * 0.09]);
const AMP = { combo: 500, stack: 1250 };

export const MUSIC = {
  guitar: { g: "music", i: "mdi:guitar-acoustic", s: [420, 420], styles: { acoustic: N("Acoustique", "Acoustic"), electric: N("Électrique", "Electric"), bass: N("Basse", "Bass") }, n: N("Guitare", "Guitar"), dom: [], parts: guitar, fx: guitarFx },
  grand_piano: { g: "music", i: "mdi:piano", s: [1500, 1800], n: N("Piano à queue", "Grand piano"), dom: [], parts: grand, fx: (x, c) => { const w = c.item.w / 2, d = c.item.d / 2; keys(x, c, -w + 70, w - 70, d - 168, d - 10, 716); } },
  synth: { g: "music", i: "mdi:piano", s: [1250, 340], styles: { stand: N("Sur son pied", "On its stand"), desk: N("Posé sur un meuble", "On furniture") }, put: (i) => i.style === "desk", n: N("Synthé, piano numérique", "Synth, digital piano"), dom: PLUGGED, x: [POWER],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, z = o.style === "desk" ? 0 : 760, c = o.rgb || BLACK; return [...(z ? [bar(-w * 0.55, w * 0.55, -40, -8, 0, 690, 60, METAL), bar(-w * 0.55, w * 0.55, 8, 40, 690, 0, 60, METAL), B(-w * 0.6, -d + 20, -w * 0.6 + 45, d - 20, 0, 40, METAL), B(w * 0.6 - 45, -d + 20, w * 0.6, d - 20, 0, 40, METAL), B(-w * 0.6, -d + 20, w * 0.6, d - 20, 745, z, METAL)] : []), B(-w, -d, w, d, z, z + 75, c), B(-w + 45, -10, w - 45, d - 12, z + 75, z + 90, IVORY)]; },
    fx: (x, c) => { const w = c.item.w / 2, d = c.item.d / 2, z = c.item.style === "desk" ? 0 : 760; keys(x, c, -w + 45, w - 45, -10, d - 12, z + 91); for (let i = 0; i < 9; i++) oval(x, c, -w * 0.8 + i * w * 0.12, -d * 0.55, z + 77, 14, "rgba(150,156,168,.95)", false); shape(x, [[w * 0.4, -d * 0.78], [w * 0.75, -d * 0.78], [w * 0.75, -d * 0.35], [w * 0.4, -d * 0.35]].map(([u, v]) => c.pt(u, v, z + 77))); x.fillStyle = c.on > 0.02 ? rgba([90, 200, 255], 0.35 + 0.65 * c.on) : "rgba(60,70,84,.95)"; x.fill(); if (c.on > 0.02) notes(x, c, z + 100); } },
  strings: { g: "music", i: "mdi:violin", s: [380, 340], styles: { violin: N("Violon", "Violin"), cello: N("Violoncelle", "Cello"), bass: N("Contrebasse", "Double bass") }, size: sized({ violin: [380, 340], cello: [500, 480], bass: [700, 640] }, "violin"), n: N("Violon, violoncelle, contrebasse", "Violin, cello, double bass"), dom: [], parts: strings, fx: stringsFx },
  harp: { g: "music", i: "mdi:music-clef-treble", s: [950, 480], n: N("Harpe", "Harp"), dom: [],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, c = o.rgb || BRASS; return [B(w - 420, -d * 0.7, w, d * 0.7, 0, 90, c), C(w - 60, 0, 32, 90, 1720, c, { n: 9 }), C(w - 60, 0, 62, 1720, 1790, c, { n: 9, r2: 38 }), { ...bar(-w, w - 130, -d * 0.36, d * 0.36, 1270, 90, 150, SPRUCE), q: [[-w, -d * 0.16], [w - 130, -d * 0.5], [w - 130, d * 0.5], [-w, d * 0.16]] }, bar(-w, -w * 0.35, -24, 24, 1400, 1440, 90, c), bar(-w * 0.35, w * 0.3, -24, 24, 1440, 1560, 90, c), bar(w * 0.3, w - 60, -24, 24, 1560, 1700, 90, c)]; },
    fx: (x, c) => { const w = c.item.w / 2, top = (u) => (u < -w * 0.35 ? 1400 + (40 * (u + w)) / (w * 0.65) : u < w * 0.3 ? 1440 + (120 * (u + w * 0.35)) / (w * 0.65) : 1560 + (140 * (u - w * 0.3)) / (w * 0.7 - 60)); for (let i = 1; i < 20; i++) { const u = -w + (i / 20) * (2 * w - 130); stroke(x, c, 3, i % 7 === 1 ? "rgba(214,70,60,.85)" : "rgba(246,242,230,.75)", [c.pt(u, 0, 1420 - (1180 * (u + w)) / (2 * w - 130)), c.pt(u, 0, top(u))]); } } },
  wind: { g: "music", i: "mdi:saxophone", s: [420, 380], styles: { sax: N("Saxophone", "Saxophone"), trumpet: N("Trompette", "Trumpet"), clarinet: N("Clarinette", "Clarinet") }, size: sized({ sax: [420, 380], trumpet: [300, 300], clarinet: [260, 260] }, "sax"), n: N("Saxophone, trompette, clarinette", "Saxophone, trumpet, clarinet"), dom: [], parts: (o) => (WIND[o.style] || WIND.sax).parts(o), fx: (x, c) => (WIND[c.item.style] || WIND.sax).fx(x, c) },
  percussion: { g: "music", i: "mdi:music-circle", s: [360, 360], styles: { djembe: N("Djembé", "Djembe"), congas: N("Congas", "Congas"), cajon: N("Cajón", "Cajon"), marimba: N("Marimba, xylophone", "Marimba, xylophone") }, size: sized({ djembe: [360, 360], congas: [760, 380], cajon: [300, 300], marimba: [1500, 700] }, "djembe"), n: N("Percussions", "Percussion"), dom: [], parts: (o) => (HAND[o.style] || HAND.djembe)(o),
    fx: (x, c) => { if (c.item.style === "cajon" && c.faces([0, -1])) oval(x, c, 0, -c.item.d / 2 - 2, 300, 58, "rgba(36,24,16,.92)"); } },
  amp: { g: "music", i: "mdi:amplifier", s: [620, 290], styles: { combo: N("Combo", "Combo"), stack: N("Tête et baffle", "Head and cabinet") }, size: sized({ combo: [620, 290], stack: [760, 360] }, "combo"), sup: 1, n: N("Ampli guitare", "Guitar amp"), dom: PLUGGED, x: [POWER],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, c = o.rgb || BLACK; return o.style === "stack" ? [B(-w, -d, w, d, 0, 960, c), B(-w + 25, -d + 30, w - 25, d - 40, 960, AMP.stack, c)] : [B(-w, -d, w, d, 0, AMP.combo, c), B(-110, -22, 110, 22, AMP.combo, AMP.combo + 22, DARK)]; },
    fx: (x, c) => {
      if (!c.faces([0, 1])) return; const o = c.item, w = o.w / 2, d = o.d / 2, big = o.style === "stack", box = (u, z0, z1, v, col) => { shape(x, [c.pt(-u, v, z0), c.pt(u, v, z0), c.pt(u, v, z1), c.pt(-u, v, z1)]); x.fillStyle = col; x.fill(); }, vol = clampU(c.v);
      box(w - 35, 40, big ? 920 : 380, d + 2, rgba([92, 88, 82].map((n) => Math.round(n * vol)), 1)); for (const [u, z, r] of big ? [[-w * 0.44, 270, 145], [w * 0.44, 270, 145], [-w * 0.44, 680, 145], [w * 0.44, 680, 145]] : [[0, 210, 145]]) { const p = 1 + 0.05 * c.on * Math.sin(c.t * 22); oval(x, c, u, d + 3, z, r * p, "rgba(40,40,44,.75)"); oval(x, c, u, d + 4, z, r * 0.36 * p, "rgba(20,20,24,.9)"); }
      const v = big ? d - 38 : d + 2, z = big ? 1130 : 440; box(w - 50, z - 32, z + 32, v, rgba([206, 170, 96].map((n) => Math.round(n * vol)), 1)); for (let i = 0; i < 6; i++) oval(x, c, -w * 0.62 + i * w * 0.21, v + 3, z, 15, "rgba(26,26,30,.95)"); oval(x, c, w * 0.7, v + 3, z, 13, c.on > 0.02 ? "#ff5040" : "rgba(90,30,26,.95)"); if (c.on > 0.02) notes(x, c, big ? AMP.stack : AMP.combo);
    } },
  turntable: { g: "music", i: "mdi:album", s: [450, 360], styles: { vinyl: N("Platine vinyle", "Record player"), dj: N("Platines DJ", "DJ decks") }, size: sized({ vinyl: [450, 360], dj: [1250, 420] }, "vinyl"), put: 1, n: N("Platine vinyle, DJ", "Record player, DJ decks"), dom: PLUGGED, x: [POWER],
    parts: (o) => { const w = o.w / 2, d = o.d / 2, dj = o.style === "dj", c = o.rgb || (dj ? DARK : WOOD); return [...(dj ? [B(-w, -d, -w + 450, d, 0, 95, c), B(-w + 455, -d, w - 455, d, 0, 105, BLACK), B(w - 450, -d, w, d, 0, 95, c)] : [B(-w, -d, w, d, 0, 95, c)]), ...decksOf(o).flatMap((u) => deck(o, u, 95))]; },
    fx: (x, c) => { const o = c.item, r = Math.min(o.d * 0.38, 148), dj = o.style === "dj"; for (const u of decksOf(o)) { ring(x, c, 0.1, 116, [0, 0, 0], 0); oval(x, c, u, 0, 116, r * 0.34, "rgba(214,84,60,.95)", false); const a = c.t * 3.5 * c.on; stroke(x, c, 5, "rgba(255,255,255,.4)", [c.pt(u + Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 116), c.pt(u + Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 116)]); tube(x, c, 12, METAL, [[u + r * 1.12, -r * 0.85, 135], [u + r * 1.12, r * 0.3, 135], [u + r * 0.72, r * 0.62, 122]]); }
      if (dj) for (let i = 0; i < 3; i++) { stroke(x, c, 9, "rgba(190,196,208,.9)", [c.pt((i - 1) * 75, 30, 107), c.pt((i - 1) * 75, 150, 107)]); for (const v of [-150, -95, -40]) oval(x, c, (i - 1) * 75, v, 107, 15, "rgba(120,190,255,.9)", false); } if (c.on > 0.02) notes(x, c, 130); } },
  mic: { g: "music", i: "mdi:microphone-variant", s: [450, 450], n: N("Micro sur pied", "Microphone stand"), dom: [], parts: (o) => [...tripod(o.w * 0.48, 1450), C(0, 0, 20, 1450, 1580, BLACK, { n: 8, r2: 30 }), C(0, 0, 40, 1580, 1650, METAL, { n: 10, r2: 24 })] },
  music_stand: { g: "music", i: "mdi:music-note", s: [500, 420], n: N("Pupitre", "Music stand"), dom: [], parts: (o) => { const w = o.w / 2, tilt = (u0, u1, v0, v1, za, zb, c) => ({ ...B(u0, v0, u1, v1, zb - 14, za, c), lows: [za - 14, za - 14, zb - 14, zb - 14], tops: [za, za, zb, zb] }); return [...tripod(190, 1010, 0, -10), tilt(-w, w, -90, 60, 1280, 990, o.rgb || DARK), B(-w, 58, w, 85, 985, 1005, DARK)]; },
    fx: (x, c) => { if (!c.faces([0, 1])) return; const w = c.item.w / 2, p = (u, f) => c.pt(u, -90 + 150 * f, 1283 - 290 * f), v = clampU(c.v); for (const [a, b] of [[-w + 50, -3], [3, w - 50]]) { shape(x, [p(a, 0.05), p(b, 0.05), p(b, 0.95), p(a, 0.95)]); x.fillStyle = rgba(IVORY.map((n) => Math.round(n * v)), 1); x.fill(); for (let i = 1; i < 7; i++) stroke(x, c, 5, "rgba(60,60,70,.6)", [p(a + 20, 0.05 + i * 0.125), p(b - 20, 0.05 + i * 0.125)]); } } },
};
/** Keys of the upright piano. */
export const pianoFx = (x, c) => keys(x, c, -c.item.w / 2 + 20, c.item.w / 2 - 20, 10, c.item.d / 2 - 8, 701);
