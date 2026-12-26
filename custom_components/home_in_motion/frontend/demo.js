// A made-up flat with simulated devices, shown from "See an example".
import { isFr } from "./i18n.js";

const R = (id, fr, en, x, y, w, h, o = {}) => ({ id, name: isFr() ? fr : en, poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...o });
const I = (type, x, y, o = {}) => ({ id: `${type}_${x}_${y}`, type, x, y, ...o });

export function demoPlan() {
  return {
    version: 1, name: isFr() ? "Duplex d'exemple" : "Example duplex", north: 200, weather: "weather.demo", people: ["person.alex", "person.sam"],
    levels: [{
      id: "demo", name: isFr() ? "Rez-de-chaussée" : "Ground floor",
      rooms: [
        R("ter", "Terrasse", "Terrace", 0, 7600, 7600, 1900, { outdoor: true, floor: "deck", covered: false, temp: "sensor.out_t", hum: "sensor.out_h" }),
        R("sal", "Salon", "Living room", 0, 3400, 5000, 4200, { floor: "wood", temp: "sensor.liv_t", hum: "sensor.liv_h", motion: "binary_sensor.liv_m" }),
        R("cui", "Cuisine", "Kitchen", 5000, 3400, 2600, 4200, { floor: "tiles", ufh: true, heater: "climate.floor" }),
        R("cou", "Couloir", "Hallway", 0, 2200, 7600, 1200, { floor: "wood" }),
        R("ent", "Entrée", "Entrance", 7600, 2200, 2200, 5400, { floor: "tiles", ufh: true, heater: "climate.floor" }),
        R("ch1", "Chambre", "Bedroom", 0, -1600, 3600, 3800, { floor: "wood", temp: "sensor.bed_t", hum: "sensor.bed_h" }),
        R("bur", "Bureau", "Office", 3600, -1600, 2400, 3800, { floor: "carpet", temp: "sensor.off_t", hum: "sensor.off_h" }),
        R("sdb", "Salle de bain", "Bathroom", 6000, -1600, 2600, 3800, { floor: "tiles", temp: "sensor.bat_t", hum: "sensor.bat_h" }),
      ],
      openings: [
        { id: "p1", type: "passage", a: [5000, 3600], b: [5000, 7400] },
        { id: "p2", type: "passage", a: [1700, 3400], b: [3400, 3400] },
        { id: "w1", type: "french", a: [800, 7600], b: [3900, 7600], leaves: 3, opens: 2, sensor: "binary_sensor.w1" },
        { id: "w2", type: "window", a: [5600, 7600], b: [7000, 7600], sensor: "binary_sensor.w2" },
        { id: "w3", type: "window", a: [1000, -1600], b: [2600, -1600], sensor: "sensor.w3" },
        { id: "w4", type: "window", a: [4200, -1600], b: [5400, -1600], cover: "cover.off" },
        { id: "w5", type: "window", a: [8600, -500], b: [8600, 400] },
        { id: "p3", type: "passage", a: [7600, 2270], b: [7600, 3330] },
        { id: "d0", type: "door", a: [7850, 7600], b: [8750, 7600], sensor: "binary_sensor.d0", lock: "lock.d0" },
        { id: "d1", type: "door", a: [2500, 2200], b: [3350, 2200], hinge: "b" },
        { id: "d2", type: "door", a: [3850, 2200], b: [4700, 2200] },
        { id: "d3", type: "door", a: [6300, 2200], b: [7150, 2200] },
      ],
      items: [
        I("rug", 2100, 5500, { w: 2600, d: 1900 }), I("sofa", 2100, 6450, { rot: 180, w: 2300 }), I("coffee_table", 2100, 5500), I("sideboard", 2100, 3650, { w: 1900 }),
        I("tv", 2100, 3690, { entity: "media_player.tv" }), I("led_strip", 2100, 3600, { w: 1700, h: 460, entity: "light.led" }), I("floor_lamp", 420, 6700, { entity: "light.floor" }), I("plant", 4550, 7150), I("tree", 4300, 4200, { w: 1100, d: 1100, entity: "light.tree" }),
        I("humidifier", 450, 3800, { entity: "humidifier.liv" }), I("speaker", 3350, 3700, { entity: "media_player.spk" }), I("ceiling", 2300, 5200, { entity: "light.liv" }),
        I("table", 6200, 6500, { w: 1000, d: 1500 }), I("chair", 5450, 6150, { rot: 270 }), I("chair", 5450, 6900, { rot: 270 }), I("chair", 6950, 6150, { rot: 90 }), I("chair", 6950, 6900, { rot: 90 }), I("pendant", 6200, 6500, { entity: "light.table" }),
        I("counter", 6300, 3750, { w: 1100 }), I("oven", 5430, 3750, { entity: "sensor.oven" }), I("fridge", 7220, 3790), I("sink", 7270, 4600, { rot: 90, w: 900 }), I("dishwasher", 7270, 5400, { rot: 90, entity: "sensor.dish", remaining: "sensor.dish_left" }), I("feeder", 5200, 4900, { entity: "binary_sensor.feed" }),
        I("bed", 1500, -480, { w: 1700 }), I("nightstand", 380, -1300), I("table_lamp", 380, -1300, { entity: "light.bed" }), I("cabinet", 3260, 700, { rot: 90, w: 2200 }), I("camera", 180, 1950, { rot: 215, entity: "camera.bed" }),
        I("desk", 4800, -1050, { w: 1600 }), I("monitor", 4800, -1250, { rot: 0, entity: "switch.pc" }), I("office_chair", 4800, -350, { rot: 180 }), I("printer3d", 5650, 300, { rot: 90, h: 500, entity: "sensor.print", progress: "sensor.print_p", remaining: "sensor.print_left" }), I("aquarium", 3870, 500, { rot: 270, entity: "light.fish" }), I("ceiling", 4800, 300, { entity: "light.off" }),
        I("washer", 6350, -1250, { entity: "sensor.wash", phase: "sensor.wash_phase", remaining: "sensor.wash_left" }), I("shower", 8100, -1100), I("washbasin", 8320, 1200, { rot: 90 }), I("toilet", 6400, 1500, { rot: 270 }), I("litter", 6350, 200, { rot: 270, entity: "sensor.litter", occupied: "binary_sensor.litter" }), I("radiator", 7300, -1500, { entity: "climate.bath" }),
        I("vacuum", 5800, 2900, { entity: "vacuum.robot", map: "camera.map" }), I("stairs", 9260, 4300), I("smoke", 4400, 2800, { entity: "binary_sensor.smoke" }), I("spots", 2500, 2800, { entity: "light.hall" }),
        I("table_round", 5800, 8600, { w: 900, d: 900 }), I("chair", 5150, 8600, { rot: 270 }), I("chair", 6450, 8600, { rot: 90 }), I("plant", 400, 9100),
      ],
      robot: [1, 0, 0, 1, 0, 0],
    }, {
      id: "demo2", name: isFr() ? "Étage" : "Upstairs",
      rooms: [
        R("toi", "Toit-terrasse", "Roof terrace", 0, -1600, 8600, 3800, { outdoor: true, floor: "deck" }),
        { ...R("pal", "Palier", "Landing", 0, 0, 1, 1, { floor: "wood" }), poly: [[3800, 2200], [9800, 2200], [9800, 5900], [7600, 5900], [7600, 3500], [3800, 3500]], label: [6000, 2850] },
        R("sui", "Suite", "Main bedroom", 0, 2200, 3800, 5400, { floor: "wood", temp: "sensor.sui_t", hum: "sensor.sui_h" }),
        R("enf", "Chambre d'enfant", "Kid's room", 3800, 3500, 3800, 4100, { floor: "carpet", temp: "sensor.enf_t", hum: "sensor.enf_h" }),
        R("sde", "Salle d'eau", "Shower room", 7600, 5900, 2200, 1700, { floor: "tiles" }),
      ],
      openings: [
        { id: "u1", type: "french", a: [4500, 2200], b: [6300, 2200] },
        { id: "u2", type: "window", a: [1000, 7600], b: [2800, 7600], cover: "cover.sui" },
        { id: "u3", type: "window", a: [5000, 7600], b: [6400, 7600], sensor: "binary_sensor.u3" },
        { id: "u4", type: "window", a: [9800, 3400], b: [9800, 4600] },
        { id: "u5", type: "door", a: [3800, 2400], b: [3800, 3250] },
        { id: "u6", type: "door", a: [5200, 3500], b: [6050, 3500], flip: true },
        { id: "u7", type: "door", a: [7750, 5900], b: [8550, 5900] },
      ],
      items: [
        I("bed", 1900, 4100, { w: 1800, rot: 0, id: "ub1" }), I("nightstand", 700, 3300, { id: "ub2" }), I("table_lamp", 700, 3300, { id: "ub3", entity: "light.sui" }), I("cabinet", 370, 6200, { rot: 270, w: 2200, id: "ub4" }), I("rug", 2100, 6200, { w: 1800, d: 1300, id: "ub5" }),
        I("bed_single", 4400, 4700, { id: "ue1" }), I("desk", 6300, 7200, { rot: 180, id: "ue2" }), I("shelf", 7400, 5000, { rot: 90, id: "ue3" }), I("rug", 5900, 5500, { w: 1700, d: 1300, color: "#8fb8d8", id: "ue4" }), I("ceiling", 5700, 5500, { entity: "light.enf", id: "ue5" }),
        I("shower", 9300, 7100, { id: "us1" }), I("washbasin", 7850, 6900, { rot: 270, id: "us2" }), I("plant", 7950, 5500, { id: "up1" }), I("spots", 6000, 2850, { entity: "light.pal", id: "up2" }), I("smoke", 7900, 2700, { entity: "binary_sensor.smoke2", id: "up3" }),
        I("sofa", 2200, 300, { id: "ut1", color: "#8c9aa3" }), I("coffee_table", 2200, 1400, { id: "ut2" }), I("plant", 400, -1200, { id: "ut3" }), I("plant", 8200, -1200, { id: "ut4" }), I("table_round", 6300, 0, { id: "ut5" }), I("chair", 5550, 0, { rot: 270, id: "ut6" }), I("chair", 7050, 0, { rot: 90, id: "ut7" }),
      ],
    }],
  };
}

const NAMES = { "climate.floor": "Plancher chauffant", "light.liv": "Plafonnier salon", "light.floor": "Lampadaire", "light.led": "LED TV", "light.tree": "Sapin", "light.table": "Suspension", "light.off": "Bureau", "light.bed": "Chevet", "light.hall": "Spots couloir", "light.fish": "Aquarium", "person.alex": "Alex", "person.sam": "Sam", "media_player.tv": "TV", "cover.off": "Volet bureau", "light.sui": "Chevet suite", "light.enf": "Chambre d'enfant", "light.pal": "Spots palier", "cover.sui": "Volet suite" };

/** A stand-in for hass whose devices live on their own for a while. */
export function demoHass(real, onChange) {
  const st = {}, set = (id, state, attributes = {}) => { st[id] = { entity_id: id, state: String(state), attributes: { friendly_name: NAMES[id] || id, ...(st[id]?.attributes || {}), ...attributes }, last_changed: new Date().toISOString() }; };
  const t = (id, v, u, dc) => set(id, v, { unit_of_measurement: u, device_class: dc });
  t("sensor.out_t", 12.4, "°C", "temperature"); t("sensor.out_h", 71, "%", "humidity"); t("sensor.liv_t", 21.4, "°C", "temperature"); t("sensor.liv_h", 47, "%", "humidity"); t("sensor.bed_t", 19.2, "°C", "temperature"); t("sensor.bed_h", 52, "%", "humidity"); t("sensor.off_t", 23.6, "°C", "temperature"); t("sensor.off_h", 41, "%", "humidity"); t("sensor.bat_t", 22.8, "°C", "temperature"); t("sensor.bat_h", 63, "%", "humidity");
  t("sensor.sui_t", 20.1, "°C", "temperature"); t("sensor.sui_h", 49, "%", "humidity"); t("sensor.enf_t", 21.8, "°C", "temperature"); t("sensor.enf_h", 51, "%", "humidity");
  for (const [id, on, c] of [["liv", 0], ["floor", 1, [255, 190, 110]], ["led", 1, [170, 90, 255]], ["tree", 1], ["table", 1], ["off", 0], ["bed", 1, [255, 170, 90]], ["hall", 0], ["fish", 1], ["sui", 1, [255, 180, 100]], ["enf", 0], ["pal", 1]]) set(`light.${id}`, on ? "on" : "off", { brightness: 220, rgb_color: c });
  const fr = isFr();
  set("media_player.tv", "playing"); set("media_player.spk", "playing"); set("humidifier.liv", "on"); set("switch.pc", "on"); set("cover.off", "open", { current_position: 60 }); set("lock.d0", "locked"); set("camera.bed", "recording"); set("climate.bath", "heat", { hvac_action: "heating" }); set("climate.floor", "heat", { hvac_action: "heating", temperature: 21 });
  set("sensor.wash", "in_use"); set("sensor.wash_phase", "main_wash"); t("sensor.wash_left", 48, "min"); set("sensor.dish", "in_use"); t("sensor.dish_left", 72, "min"); set("sensor.oven", "off"); set("sensor.print", "running"); t("sensor.print_p", 34, "%"); t("sensor.print_left", 95, "min");
  set("sensor.litter", "idle"); set("binary_sensor.litter", "off"); set("binary_sensor.feed", "off"); set("binary_sensor.smoke", "off"); set("binary_sensor.liv_m", "off"); set("binary_sensor.w1", "off"); set("binary_sensor.u3", "off"); set("binary_sensor.smoke2", "off"); set("cover.sui", "open", { current_position: 40 }); set("binary_sensor.w2", "off"); set("sensor.w3", "tilt"); set("binary_sensor.d0", "off"); set("vacuum.robot", "cleaning"); set("camera.map", "idle", { vacuum_position: { x: 5800, y: 2900 } }); set("person.alex", "home"); set("person.sam", "home"); set("weather.demo", "partlycloudy", { wind_speed: 12, wind_speed_unit: "km/h" }); set("sun.sun", "above_horizon", { elevation: 24, azimuth: 205 });
  const words = { in_use: fr ? "En marche" : "Running", main_wash: fr ? "Lavage" : "Washing", spinning: fr ? "Essorage" : "Spinning", cleaning: fr ? "Nettoyage" : "Cleaning", docked: fr ? "À la station" : "Docked", on: fr ? "Activé" : "On", off: fr ? "Désactivé" : "Off", tilt: "Oscillo", idle: fr ? "Inactif" : "Idle" };
  const make = () => ({ ...real, states: { ...st }, formatEntityState: (s) => (s.attributes.unit_of_measurement ? `${s.state} ${s.attributes.unit_of_measurement}` : words[s.state] || s.state), callService: async (d, a, { entity_id: id }) => { const s = st[id]; if (s) { set(id, s.state === "off" ? "on" : "off"); onChange(make()); } } });
  const path = [[5800, 2900], [2500, 2800], [2500, 4700], [900, 4700], [900, 5900], [3900, 4800], [4700, 5900], [5600, 5600], [5700, 4600], [4400, 4800], [2500, 4700], [2500, 2800]];
  let n = 0;
  const timer = setInterval(() => {
    n++;
    const p = path[Math.floor(n / 2) % path.length]; set("camera.map", "idle", { vacuum_position: { x: p[0], y: p[1] } });
    set("binary_sensor.w1", n % 10 > 5 ? "on" : "off"); set("binary_sensor.liv_m", n % 7 < 3 ? "on" : "off"); set("binary_sensor.litter", n % 12 > 8 ? "on" : "off"); set("sensor.litter", n % 12 < 3 ? "cleaning" : "idle"); set("binary_sensor.feed", n % 9 === 4 || n % 9 === 5 ? "on" : "off"); set("sensor.wash_phase", n % 14 > 9 ? "spinning" : "main_wash"); t("sensor.print_p", Math.min(100, 34 + (n % 66)), "%");
    onChange(make());
  }, 2500);
  return { hass: make(), stop: () => clearInterval(timer), set, make };
}
