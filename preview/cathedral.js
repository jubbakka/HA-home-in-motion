// A made-up house whose living room is open up to the roof.
import { houseHass } from "./house.js";
export { houseHass };
const R = (id, name, x, y, w, h, o = {}) => ({ id, name, poly: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...o });
let n = 0;
const I = (type, x, y, o = {}) => ({ id: `c_${type}_${n++}`, type, x, y, ...o }), out = { outdoor: true, fence: false };

export const housePlan = () => ({
  version: 1, name: "Maison au salon cathédrale", north: 0, weather: "weather.home", people: ["person.lea", "person.tom"],
  roof: { ridge: "x", tilt: 36, yaw: -0.62, glazed: 1, rgb: [92, 98, 110], chimney: { at: 1900, side: -1 } },
  levels: [{
    id: "rdc", name: "Rez-de-chaussée",
    rooms: [
      R("jar", "Jardin", 10000, -900, 4600, 11300, { ...out, floor: "grass" }), R("jan", "", 0, -900, 10000, 900, { ...out, floor: "grass" }), R("jas", "", 0, 7400, 3600, 3000, { ...out, floor: "grass" }), R("ter", "Terrasse", 3600, 7400, 6400, 3000, { ...out, floor: "deck" }),
      R("sal", "Salon cathédrale", 4200, 0, 5800, 7400, { floor: "wood", tall: true, temp: "sensor.sal" }), R("cui", "Cuisine", 0, 4000, 4200, 3400, { floor: "tiles" }), R("ent", "Entrée", 1700, 0, 2500, 4000, { floor: "tiles" }), R("bua", "Buanderie", 0, 0, 1700, 4000, { floor: "tiles" }),
    ],
    openings: [
      { id: "a1", type: "passage", a: [4200, 4200], b: [4200, 7200] }, { id: "a2", type: "passage", a: [4200, 500], b: [4200, 2700] }, { id: "a3", type: "passage", a: [2850, 4000], b: [4000, 4000] },
      { id: "a4", type: "french", a: [5000, 7400], b: [9200, 7400], leaves: 4, opens: 2 }, { id: "a5", type: "french", a: [10000, 1500], b: [10000, 5900], leaves: 4 }, { id: "a6", type: "window", a: [1100, 7400], b: [2900, 7400] },
      { id: "a7", type: "door", a: [3000, 0], b: [3950, 0], lock: "lock.door", rest: false, sensor: "binary_sensor.door" }, { id: "a8", type: "door", a: [1700, 2900], b: [1700, 3700], hinge: "b", flip: true }, { id: "a9", type: "window", a: [0, 5000], b: [0, 6400] }, { id: "a10", type: "window", a: [5000, 0], b: [6400, 0] },
    ],
    items: [
      I("rug", 7200, 4300, { w: 3000, d: 2300 }), I("sofa", 7200, 5600, { rot: 180, w: 2500 }), I("armchair", 5350, 4200, { rot: 270 }), I("coffee_table", 7200, 4350), I("fireplace", 7900, 330, { w: 1300, entity: "switch.fire" }), I("tree", 9150, 850, { w: 1250, d: 1250, entity: "light.sapin" }), I("shelf", 5300, 240, { w: 1100 }), I("floor_lamp", 4700, 6850, { entity: "light.salon" }), I("plant", 9500, 6850, { w: 600, d: 600 }), I("speaker", 6750, 260, { entity: "media_player.sono" }), I("ceiling", 7200, 3700, { entity: "light.salon2" }),
      I("counter", 1500, 4370, { w: 2000 }), I("fridge", 390, 7000, { rot: 270 }), I("oven", 370, 5900, { rot: 270 }), I("table", 2600, 6000, { w: 1700, d: 950 }), I("chair", 2150, 5300, { rot: 0 }), I("chair", 3050, 5300, { rot: 0 }), I("chair", 2150, 6700, { rot: 180 }), I("chair", 3050, 6700, { rot: 180 }), I("pendant", 2600, 6000, { n: 3, entity: "light.table" }),
      I("stairs", 2215, 2450, { w: 900, d: 2700 }), I("washer", 400, 400, { entity: "sensor.wash", remaining: "sensor.wash_left" }), I("dryer", 1080, 400), I("water_heater", 380, 1500, { entity: "switch.eau" }),
      I("pool", 12500, 3900, { rot: 90, w: 5200, d: 2500 }), I("table_round", 5300, 8900, { w: 1000, d: 1000 }), I("chair", 4550, 8900, { rot: 270 }), I("chair", 6050, 8900, { rot: 90 }), I("plant", 9600, 10000, { w: 700, d: 700 }), I("plant", 13900, 9600, { w: 1400, d: 1400 }), I("plant", 700, 9800, { w: 1200, d: 1200 }), I("mower", 12000, 8600, { entity: "lawn_mower.robot" }),
    ],
  }, {
    id: "eta", name: "Étage",
    rooms: [
      R("vid", "Vide sur salon", 4200, 0, 5800, 7400, { void: true }), R("mez", "Mezzanine", 1700, 0, 2500, 4000, { floor: "wood", label: [3400, 1900] }), R("ch1", "Chambre", 0, 4000, 4200, 3400, { floor: "wood", temp: "sensor.ch1" }), R("sdb", "Salle de bain", 0, 0, 1700, 4000, { floor: "tiles" }),
    ],
    openings: [
      { id: "c1", type: "passage", a: [4200, 150], b: [4200, 3850] }, { id: "c2", type: "door", a: [3000, 4000], b: [3850, 4000], flip: true }, { id: "c3", type: "door", a: [1700, 150], b: [1700, 950], flip: true },
      { id: "c4", type: "window", a: [1100, 7400], b: [2900, 7400] }, { id: "c5", type: "french", a: [5000, 7400], b: [9200, 7400], leaves: 4 }, { id: "c6", type: "french", a: [10000, 1500], b: [10000, 5900], leaves: 4 },
    ],
    items: [
      I("armchair", 3650, 3400, { rot: 90 }), I("plant", 3900, 350), I("spots", 3400, 700, { entity: "light.palier", w: 1000 }), I("bed", 1100, 5750, { rot: 270, w: 1700 }), I("nightstand", 330, 7050), I("table_lamp", 330, 7050, { entity: "light.chevet" }), I("cabinet", 3860, 6200, { rot: 90, w: 2000 }),
      I("bathtub", 850, 3560, { w: 1500, d: 700, rot: 180 }), I("washbasin", 300, 2200, { rot: 270 }), I("toilet", 1000, 380), I("ceiling", 850, 1800, { entity: "light.sdb" }),
    ],
  }],
});
