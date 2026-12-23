import { Scene } from "../custom_components/home_in_motion/frontend/engine.js";
import { setLang } from "../custom_components/home_in_motion/frontend/i18n.js";
import { housePlan, houseHass } from "./house.js";
import * as MDI from "@mdi/js";

customElements.define("ha-icon", class extends HTMLElement {
  static observedAttributes = ["icon"];
  attributeChangedCallback() {
    const n = "mdi" + (this.getAttribute("icon") || "").slice(4).split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("");
    if (!ICONS[n]) console.error("icon " + n);
    this.innerHTML = `<svg viewBox="0 0 24 24" style="width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)"><path fill="currentColor" d="${ICONS[n] || ""}"/></svg>`;
  }
});
const $ = (i) => document.getElementById(i);
setLang("fr");
const scene = new Scene($("scene").attachShadow({ mode: "open" }));
let hour = 14, cond = "sunny", play = 0; const over = {};
const show = () => {
  scene.setHass(houseHass(hour, cond, over, (id, s) => { over[id] = s; show(); }));
  $("hour").value = hour; $("clock").textContent = `${Math.floor(hour)} h ${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;
  document.querySelectorAll("#sky button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.c === cond));
};
scene.setPlan(housePlan()); scene.setLevel("house"); show();
$("hour").oninput = (e) => { stop(); hour = +e.target.value; Object.keys(over).forEach((k) => delete over[k]); show(); };
$("sky").onclick = (e) => { const c = e.target.closest("button")?.dataset.c; if (c) { cond = c; show(); } };
const stop = () => { clearInterval(play); play = 0; $("play").textContent = "Voir la journée"; };
$("play").onclick = () => { if (play) return stop(); $("play").textContent = "Arrêter"; if (hour > 21) hour = 6; play = setInterval(() => { hour = hour + 0.05; if (hour >= 23.5) { hour = 23.5; stop(); } show(); }, 60); };
window.demo = { scene, set: (h, c) => { hour = h; cond = c; show(); } };
