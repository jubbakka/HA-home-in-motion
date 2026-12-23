// node build.mjs <folder with @mdi/js and esbuild> <output.html>: one page that works on its own.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), [lib, out] = process.argv.slice(2), req = createRequire(path.resolve(lib, "x.js")), mdi = req("@mdi/js"), esbuild = req("esbuild");
const front = path.join(here, "../custom_components/home_in_motion/frontend"), text = fs.readdirSync(front).map((f) => fs.readFileSync(path.join(front, f), "utf8")).join("\n"), icons = {};
for (const [, a, b] of text.matchAll(/"(?:mdi:([a-z0-9-]+)|(weather-[a-z-]+|alert-circle-outline))"/g)) { const n = "mdi" + (a || b).split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join(""); if (mdi[n]) icons[n] = mdi[n]; else console.error("no icon", n); }
const main = fs.readFileSync(path.join(here, "main.js"), "utf8").replace(/import \* as MDI.*\n/, `const ICONS = ${JSON.stringify(icons)};\n`);
const js = (await esbuild.build({ stdin: { contents: main, resolveDir: here }, bundle: true, format: "esm", write: false, charset: "utf8" })).outputFiles[0].text;
fs.writeFileSync(out, fs.readFileSync(path.join(here, "index.src.html"), "utf8").replace("/*APP*/", () => js.replace(/<\/script/g, "<\\/script")));
