import {defineConfig} from "vite";
import vue from "@vitejs/plugin-vue";
import {readFileSync, writeFileSync} from "node:fs";
import {resolve} from "node:path";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

/* Der Baustand kommt aus package.json und nicht aus der Uhr des
   Bauenden. Zwei Gründe: derselbe Quellstand ergibt damit immer dasselbe
   Ergebnis — nur so kann die CI prüfen, ob das gebaute Ergebnis im Repo
   zum Quellcode passt. Und die Angabe sagt, wann zuletzt etwas geändert
   wurde, nicht wann zufällig jemand gebaut hat. */
const BUILD = pkg.buildStamp || "";

/* Der Service Worker führt eine feste Liste der Dateien, die er vorhält.
   Die von Hand zu pflegen ging bisher gut, weil es eine Datei war — mit
   gebauten Bündeln wäre es eine Fehlerquelle. Darum wird er erzeugt. */
function serviceWorkerPlugin() {
  return {
    name: "checklists-sw",
    apply: "build",
    closeBundle() {
      const dateien = ["./", "./index.html", "./manifest.json", "./icon.svg",
        "./assets/app.js", "./assets/index.css"];
      const sw = `/* Erzeugt beim Bauen — nicht von Hand ändern.
   Netz zuerst, Zwischenspeicher als Rückfall: so sieht man immer die
   neueste Fassung, hat aber bei Verbindungsabbruch noch etwas. */
const VERSION = ${JSON.stringify(pkg.version)};
const CACHE = "checklists-by-bejhan-v" + VERSION;
const FILES = ${JSON.stringify(dateien)};
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("fetch", e => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
`;
      writeFileSync(resolve(import.meta.dirname, "sw.js"), sw);

      // Das Manifest trägt dieselbe Version wie package.json
      const mPfad = resolve(import.meta.dirname, "manifest.json");
      const m = JSON.parse(readFileSync(mPfad, "utf8"));
      m.version = pkg.version;
      writeFileSync(mPfad, JSON.stringify(m, null, 2) + "\n");
    }
  };
}

/* Das Ergebnis landet bewusst im Wurzelverzeichnis des Repos und nicht in
   dist/: GitHub Pages liefert diese Seite vom Branch aus, nicht über eine
   Action. Würde hier nach dist/ gebaut, stünde die Seite still, bis in den
   Repo-Einstellungen auf "GitHub Actions" umgestellt wird. So bleibt die
   bestehende Auslieferung gültig und der Wechsel ist später ein Klick.

   Die Dateinamen tragen bewusst keinen Hash, weil der Service Worker sie
   namentlich auflistet. Fürs Zwischenspeichern sorgt die Version im
   Cache-Namen. */
export default defineConfig({
  plugins: [vue(), serviceWorkerPlugin()],
  root: "src",
  base: "./",
  publicDir: false,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_BUILD__: JSON.stringify(BUILD)
  },
  build: {
    outDir: "..",
    emptyOutDir: false,
    target: "es2020",
    rollupOptions: {
      output: {
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]"
      }
    }
  },
  test: {environment: "jsdom", include: ["../tests/unit/**/*.test.js"], globals: true}
});
