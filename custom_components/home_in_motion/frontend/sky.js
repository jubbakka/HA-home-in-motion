// The sky as the satellite sees it, to correct a forecast that is wrong.
const KEEP = 5 * 60e3, waiting = new Set();
let clear = null, at = 0, job = null;

/** Ask again at the next update, for example after a save. */
export const forgetSky = () => { at = 0; };

/** Clearness of the sky from 0 to 1, or null. Calls `done` when a new measure arrives. */
export function realSky(hass, done) {
  if (Date.now() - at > KEEP && hass.connection?.sendMessagePromise) {
    waiting.add(done);
    if (!job) { at = Date.now(); job = hass.connection.sendMessagePromise({ type: "home_in_motion/sky" }).then((r) => r.clear, () => null).then((v) => { clear = v; job = null; const w = [...waiting]; waiting.clear(); w.forEach((f) => f()); }); }
  }
  return clear;
}

/** The forecast, corrected by the measure. Rain, snow, fog and storms are left alone: the satellite cannot tell them. */
export function correct(cond, v) {
  if (v == null) return cond;
  if (cond === "windy" || cond === "windy-variant") return v < 0.4 ? "windy-variant" : "windy";
  if (!["sunny", "partlycloudy", "cloudy"].includes(cond)) return cond;
  return v >= 0.7 ? "sunny" : v >= 0.4 ? "partlycloudy" : "cloudy";
}
