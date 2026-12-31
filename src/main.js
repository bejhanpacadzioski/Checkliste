import {createApp} from "vue";
import {createPinia} from "pinia";
import App from "./App.vue";
import "./style.css";
import {onWriteFailure} from "./lib/supabase.js";
import {useUi} from "./stores/ui.js";

const app = createApp(App);
app.use(createPinia());

/* Der Schreibwächter kennt die Oberfläche nicht; hier wird er mit ihr
   verbunden. Muss nach createPinia stehen, sonst gibt es den Store noch
   nicht. */
onWriteFailure(status => useUi().meldeSchreibfehler(status));

app.mount("#app");

/* Service Worker: nur in der gebauten Fassung, nicht im Entwicklungs-
   modus — dort würde er die stets frischen Dateien überdecken. */
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker?.register("sw.js").catch(() => { /* ohne ist die App weiterhin nutzbar */ });
  });
}
