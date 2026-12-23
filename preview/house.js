// A made-up house with solar panels, to look at the roof without Home Assistant.
const R = (id, name, x, y, w, h, o = {}) => ({ id, name, poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...o });
let n = 0;
const I = (type, x, y, o = {}) => ({ id: `${type}_${n++}`, type, x, y, ...o });
const out = { outdoor: true, fence: false };

export const PEAK = 16 * 425;
export const housePlan = () => ({
  version: 1, name: "Maison solaire", north: 0, weather: "weather.home", people: ["person.lea", "person.tom"],
  roof: { ridge: "x", tilt: 32, yaw: -0.62, chimney: { at: -3300, side: -1 }, solar: [{ side: 1, cols: 8, rows: 2, at: 0, from: 520, power: "sensor.pv", today: "sensor.pv_day" }] },
  levels: [{
    id: "rdc", name: "Rez-de-chaussée",
    rooms: [
      R("jar", "Jardin", -1600, 7400, 5000, 4600, { ...out, floor: "grass" }), R("jag", "", -1600, -1000, 1600, 8400, { ...out, floor: "grass" }), R("jan", "", 0, -1000, 14600, 1000, { ...out, floor: "grass" }),
      R("ter", "Terrasse", 3400, 7400, 6600, 2700, { ...out, floor: "deck" }), R("jas", "", 3400, 10100, 6600, 1900, { ...out, floor: "grass" }), R("all", "Allée", 10000, 0, 4600, 12000, { ...out, floor: "concrete" }),
      R("sal", "Salon", 0, 3000, 6200, 4400, { floor: "wood", temp: "sensor.sal" }), R("cui", "Cuisine", 6200, 3000, 3800, 4400, { floor: "tiles" }),
      R("bur", "Bureau", 0, 0, 3400, 3000, { floor: "carpet", temp: "sensor.bur" }), R("bua", "Buanderie", 3400, 0, 2600, 3000, { floor: "tiles" }), R("ent", "Entrée", 6000, 0, 4000, 3000, { floor: "tiles" }),
    ],
    openings: [
      { id: "a1", type: "passage", a: [6200, 3300], b: [6200, 7100] }, { id: "a2", type: "passage", a: [6500, 3000], b: [7700, 3000] },
      { id: "a3", type: "french", a: [3700, 7400], b: [6000, 7400] }, { id: "a4", type: "window", a: [900, 7400], b: [2500, 7400] }, { id: "a5", type: "french", a: [6700, 7400], b: [8500, 7400] },
      { id: "a6", type: "window", a: [10000, 4300], b: [10000, 5700] }, { id: "a7", type: "door", a: [10000, 1000], b: [10000, 1950], lock: "lock.door", rest: false, sensor: "binary_sensor.door" },
      { id: "a8", type: "window", a: [0, 900], b: [0, 2100] }, { id: "a9", type: "window", a: [0, 4500], b: [0, 6000] },
      { id: "b1", type: "door", a: [2300, 3000], b: [3150, 3000] }, { id: "b2", type: "door", a: [6000, 1700], b: [6000, 2550] }, { id: "b3", type: "window", a: [4200, 0], b: [5200, 0] },
    ],
    items: [
      I("rug", 2600, 5300, { w: 2700, d: 1900 }), I("sofa", 2600, 6500, { rot: 180, w: 2300 }), I("coffee_table", 2600, 5300), I("sideboard", 2300, 3260, { w: 1900 }), I("tv", 2300, 3290, { entity: "media_player.tv" }), I("floor_lamp", 480, 6900, { entity: "light.salon" }), I("plant", 480, 3500), I("ceiling", 4200, 5000, { entity: "light.salon2" }), I("tree", 5300, 3800, { w: 1050, d: 1050, entity: "light.sapin" }),
      I("counter", 8700, 3340, { w: 1500 }), I("sink", 9660, 3900, { rot: 90, w: 900 }), I("fridge", 7900 + 1700, 6900, { rot: 90 }), I("table", 7500, 5700, { w: 1000, d: 1700 }), I("chair", 6800, 5300, { rot: 270 }), I("chair", 6800, 6100, { rot: 270 }), I("chair", 8200, 5300, { rot: 90 }), I("chair", 8200, 6100, { rot: 90 }), I("pendant", 7500, 5700, { n: 3, rot: 90, entity: "light.table" }),
      I("desk", 1400, 500, { w: 1500 }), I("monitor", 1400, 330, { entity: "switch.pc" }), I("office_chair", 1400, 1200, { rot: 180 }), I("shelf", 3200, 1500, { rot: 90 }),
      I("washer", 3800, 400, { entity: "sensor.wash", remaining: "sensor.wash_left" }), I("dryer", 4500, 400), I("water_heater", 5600, 420, { entity: "switch.eau" }), I("stairs", 6600, 1420, { d: 2700 }),
      I("battery", 9300, 7560, { rot: 0, power: "sensor.batt_w", progress: "sensor.batt" }), I("car", 12300, 5200, { rot: 90, color: "#3f7fae", entity: "binary_sensor.car", progress: "sensor.car" }),
      I("table_round", 5000, 8800, { w: 1000, d: 1000 }), I("chair", 4250, 8800, { rot: 270 }), I("chair", 5750, 8800, { rot: 90 }), I("plant", 3650, 9750), I("plant", 9700, 9800),
      I("plant", -900, 11300, { w: 1500, d: 1500 }), I("plant", -900, 800, { w: 1300, d: 1300 }), I("plant", 9300, 11400, { w: 1100, d: 1100 }), I("mower", 1200, 9800, { entity: "lawn_mower.robot" }),
    ],
  }, {
    id: "eta", name: "Étage",
    rooms: [
      R("ch1", "Chambre", 0, 3000, 4000, 4400, { floor: "wood", temp: "sensor.ch1" }), R("ch2", "Chambre de Zoé", 4000, 3000, 3300, 4400, { floor: "carpet", temp: "sensor.ch2" }), R("sdb", "Salle de bain", 7300, 3000, 2700, 4400, { floor: "tiles" }),
      R("bu2", "Atelier", 0, 0, 4000, 3000, { floor: "wood" }), R("pal", "Palier", 4000, 0, 6000, 3000, { floor: "wood" }),
    ],
    openings: [
      { id: "c1", type: "window", a: [1200, 7400], b: [2800, 7400] }, { id: "c2", type: "window", a: [4950, 7400], b: [6350, 7400], cover: "cover.zoe" }, { id: "c3", type: "window", a: [8200, 7400], b: [9100, 7400] }, { id: "c4", type: "window", a: [10000, 4500], b: [10000, 5600] }, { id: "c5", type: "window", a: [10000, 900], b: [10000, 2100] }, { id: "c6", type: "window", a: [0, 900], b: [0, 2100] },
      { id: "d1", type: "door", a: [4000, 1700], b: [4000, 2550] }, { id: "d2", type: "door", a: [4300, 3000], b: [5150, 3000] }, { id: "d3", type: "door", a: [8000, 3000], b: [8850, 3000] }, { id: "d4", type: "door", a: [2800, 3000], b: [3650, 3000] },
    ],
    items: [
      I("bed", 1100, 5200, { rot: 270, w: 1700 }), I("nightstand", 350, 6500), I("table_lamp", 350, 6500, { entity: "light.chevet" }), I("cabinet", 3680, 5400, { rot: 90, w: 2200 }),
      I("bed_single", 6700, 4200), I("desk", 5600, 6950, { rot: 180, w: 1200 }), I("rug", 5400, 5200, { w: 1500, d: 1300, color: "#8fb8d8" }), I("ceiling", 5500, 5200, { entity: "light.zoe" }),
      I("bathtub", 9560, 6300, { rot: 90 }), I("washbasin", 7620, 5200, { rot: 270 }), I("toilet", 9600, 3700, { rot: 90 }), I("ceiling", 8600, 5200, { entity: "light.sdb" }),
      I("desk", 1500, 450, { w: 1700 }), I("office_chair", 1500, 1150, { rot: 180 }), I("plant", 9500, 500), I("spots", 6800, 2300, { entity: "light.palier" }),
    ],
  }],
});

const TXT = { cleaning: "Nettoyage", mowing: "Tonte en cours", docked: "À la station", on: "Activé", off: "Désactivé", locked: "Verrouillée", in_use: "En marche", playing: "Lecture" };
/** Everything the house does at a given hour of a spring day; cloud from 0 to 1. */
export function houseHass(hour, cond, over = {}, call = () => {}) {
  const st = {}, set = (id, s, a = {}) => { st[id] = { entity_id: id, state: String(over[id] ?? s), attributes: { friendly_name: a.name || id, ...a }, last_changed: new Date().toISOString() }; };
  const D = Math.PI / 180, lat = 46 * D, dec = 14 * D, H = (hour - 13.5) * 15 * D, el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI;
  const t = 32 * D, nl = Math.max(0, Math.sin(el) * Math.cos(t) - Math.cos(el) * Math.sin(t) * Math.cos(az)), veil = { sunny: 1, partlycloudy: 0.78, cloudy: 0.24, rainy: 0.13, snowy: 0 }[cond] ?? 1;
  const w = el > 0 ? Math.round(PEAK * 0.86 * nl * Math.min(1, 0.35 + Math.sin(el) * 1.6) * veil) : 0, late = hour < 7 || hour > 19.5;
  let day = 0; for (let h = 5; h < hour; h += 0.25) { const q = (h - 13.5) * 15 * D, e = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(q); if (e > 0) day += PEAK * 0.86 * e * veil * 0.25 * 1.02; }
  const batt = Math.round(Math.min(100, Math.max(18, late && hour > 12 ? 96 - (hour - 19.5) * 7 : hour < 7 ? 52 - hour * 4 : 24 + (day / 1000) * 3)));
  set("sensor.pv", w, { unit_of_measurement: "W", device_class: "power" }); set("sensor.pv_day", (day / 1000).toFixed(1), { unit_of_measurement: "kWh" }); set("sensor.batt", batt, { unit_of_measurement: "%" }); set("sensor.batt_w", w > 300 && batt < 100 ? w * 0.5 : 0, { unit_of_measurement: "W" });
  set("binary_sensor.car", w > 2500 ? "on" : "off"); set("sensor.car", Math.min(80, 45 + Math.round(day / 900)), { unit_of_measurement: "%" }); set("lawn_mower.robot", hour > 10 && hour < 17 && !/rain|snow/.test(cond) ? "mowing" : "docked");
  for (const [id, name, on, c] of [["salon", "Lampadaire", late, [255, 190, 110]], ["salon2", "Plafonnier salon", 0], ["sapin", "Sapin", late], ["table", "Suspension", hour > 19.5 && hour < 23, [255, 205, 140]], ["chevet", "Chevet", hour > 21 || hour < 1, [255, 180, 100]], ["zoe", "Chambre de Zoé", hour > 19.5 && hour < 22, [255, 214, 160]], ["sdb", "Salle de bain", hour > 21 && hour < 22], ["palier", "Palier", late && hour > 12]]) set(`light.${id}`, on ? "on" : "off", { name, brightness: 225, rgb_color: c });
  set("media_player.tv", hour > 20 ? "playing" : "off"); set("switch.fire", hour > 17.5 || hour < 1 ? "on" : "off", { name: "Cheminée" }); set("media_player.sono", "off", { name: "Enceinte" }); set("switch.pc", hour > 9 && hour < 18 ? "on" : "off"); set("switch.eau", w > 3000 ? "on" : "off", { name: "Chauffe-eau" }); set("sensor.wash", w > 1500 ? "in_use" : "off"); set("sensor.wash_left", 48, { unit_of_measurement: "min" });
  set("lock.door", "locked"); set("binary_sensor.door", "off"); set("cover.zoe", "open", { current_position: late ? 25 : 100 });
  for (const [k, v] of [["sal", 21.2], ["bur", 20.4], ["ch1", 19.3], ["ch2", 20.6]]) set(`sensor.${k}`, v, { unit_of_measurement: "°C" });
  set("person.lea", "home", { name: "Léa" }); set("person.tom", "home", { name: "Tom" }); st["person.lea"].attributes.friendly_name = "Léa"; st["person.tom"].attributes.friendly_name = "Tom";
  set("weather.home", el < -0.02 && cond === "sunny" ? "clear-night" : cond, { wind_speed: 8 }); set("sun.sun", el > 0 ? "above_horizon" : "below_horizon", { elevation: el / D, azimuth: az / D });
  return { states: st, formatEntityState: (s) => (s.attributes.unit_of_measurement ? `${s.state} ${s.attributes.unit_of_measurement}` : TXT[s.state] || s.state), callService: async (d, a, { entity_id: id }) => call(id, st[id]?.state === "off" ? "on" : "off") };
}
