// Underfloor heating: a loop of pipe under a room, warm (or cool) while its thermostat calls.
import { bounds, dist } from "./geometry.js";

const GAP = 320, EDGE = 230, coils = new WeakMap();
export const HEATERS = ["climate", "switch", "valve", "binary_sensor", "input_boolean", "sensor", "number"];
export const isFloorHeat = (id, name = "") => /plancher|chauffage.{0,4}(au.)?sol\b|under.?floor|floor.?heat|fu(ß|ss)boden/i.test(`${id} ${name}`);

/** What the floor does: 1 heats, -1 cools, 0 rests; a valve opened by half gives 0.5. */
export function floorHeat(st) {
  if (!st) return 0;
  const v = String(st.state).toLowerCase(), a = st.attributes || {}, d = String(st.entity_id || "").split(".")[0];
  if (v === "unavailable" || v === "unknown" || v === "off") return 0;
  if (a.hvac_action) return /heating$/.test(a.hvac_action) ? 1 : a.hvac_action === "cooling" ? -1 : 0;
  if (d === "climate" || a.hvac_modes) {
    // Without an action, the temperatures tell whether it is calling.
    const now = a.current_temperature, to = a.temperature, both = typeof now === "number" && typeof to === "number";
    if (v === "cool") return both && now <= to ? 0 : -1;
    return !["heat", "auto", "heat_cool"].includes(v) || (both && now >= to) ? 0 : 1;
  }
  const n = parseFloat(v);
  if (!isNaN(n)) { const u = a.unit_of_measurement; return u === "%" ? Math.max(0, Math.min(1, n / 100)) : u === "kW" ? +(n > 0.008) : u === "W" ? +(n > 8) : 0; }
  return /^(on|open|opening|heat|heating)$/.test(v) ? 1 : 0;
}

/** Stretches of the line `y` inside the polygon. */
function across(poly, y) {
  const x = [];
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (a[1] > y !== b[1] > y) x.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); });
  x.sort((p, q) => p - q);
  return Array.from({ length: x.length >> 1 }, (_, i) => [x[2 * i], x[2 * i + 1]]);
}
const both = (A, B) => A.flatMap((a) => B.map((b) => [Math.max(a[0], b[0]), Math.min(a[1], b[1])])).filter(([p, q]) => q > p);

/** The pipe, back and forth along the longer side; a room with several arms gets several loops. */
export function coilOf(poly) {
  const b0 = bounds(poly), turn = b0.y1 - b0.y0 > b0.x1 - b0.x0, sw = (p) => (turn ? [p[1], p[0]] : p), q = poly.map(sw), b = bounds(q);
  const high = b.y1 - b.y0 - 2 * EDGE, n = Math.max(1, Math.round(high / GAP)), loops = [];
  if (high < 0) return [];
  for (let i = 0; i <= n; i++) {
    const y = b.y0 + EDGE + (high * i) / n, free = [-EDGE + 1, 0, EDGE - 1].map((d) => across(q, y + d)).reduce(both).map(([x0, x1]) => [x0 + EDGE, x1 - EDGE]).filter(([x0, x1]) => x1 - x0 > 150);
    for (const s of free) {
      const l = loops.find((c) => c.at === i - 1 && Math.min(c.rows.at(-1).x1, s[1]) - Math.max(c.rows.at(-1).x0, s[0]) > 150), row = { y, x0: s[0], x1: s[1] };
      if (l) { l.rows.push(row); l.at = i; } else loops.push({ at: i, rows: [row] });
    }
  }
  return loops.filter((l) => l.rows.length > 1).map(({ rows }) => {
    // Two rows meet where both can reach, so that the bend stays inside the room.
    const pts = [[rows[0].x0, rows[0].y]];
    rows.forEach((r, i) => {
      const t = rows[i + 1], right = i % 2 === 0;
      if (!t) return pts.push([right ? r.x1 : r.x0, r.y]);
      const x = right ? Math.min(r.x1, t.x1) : Math.max(r.x0, t.x0); pts.push([x, r.y], [x, t.y]);
    });
    return pts.map(sw);
  });
}

/** Draws the loop on the floor, already laid flat and clipped to the room. `v` goes from -1 (cools) to 1 (heats), `idle` shows where it is. */
export function drawCoil(g, r, v, t, idle) {
  const on = Math.abs(v); if (on < 0.01 && !idle) return;
  let coil = coils.get(r.poly);
  if (!coil) {
    coils.set(r.poly, (coil = new Path2D()));
    for (const p of coilOf(r.poly)) { coil.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) coil.arcTo(...p[i], ...p[i + 1], Math.min(GAP / 2, dist(p[i - 1], p[i]) / 2, dist(p[i], p[i + 1]) / 2)); coil.lineTo(...p[p.length - 1]); }
  }
  const [far, near, core] = v < 0 ? ["50,130,255", "70,160,255", "205,235,255"] : ["255,90,30", "255,112,40", "255,214,150"], line = (w, c) => { g.lineWidth = w; g.strokeStyle = c; g.stroke(coil); };
  g.save(); g.lineJoin = g.lineCap = "round";
  if (idle && on < 0.99) line(40, `rgba(255,255,255,${0.45 * (1 - on)})`);
  if (on >= 0.01) {
    const { x0, y0, x1, y1 } = r.b, k = 0.45 + 0.55 * on, a = Math.min(1, on * 4) * k, pulse = 0.85 + 0.15 * Math.sin(t * 1.4);
    g.fillStyle = `rgba(${far},${0.13 * a * pulse})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    line(190, `rgba(${near},${0.2 * a * pulse})`); line(62, `rgba(${near},${0.85 * a})`);
    // Water on its way
    g.setLineDash([260, 640]); g.lineDashOffset = -t * 420; line(30, `rgba(${core},${0.95 * a})`);
  }
  g.restore();
}
