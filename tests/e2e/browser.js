/* Wo der Browser liegt, hängt davon ab, wer die Tests laufen lässt.
   In der Entwicklungsumgebung ist Chromium vorinstalliert und muss
   ausdrücklich benannt werden. Auf dem GitHub-Rechner lädt Playwright
   seinen eigenen in den Zwischenspeicher und findet ihn allein.

   Zwölf CI-Läufe sind daran gescheitert, dass der Pfad der
   Entwicklungsumgebung fest in jeder Testdatei stand. */
import {existsSync} from "node:fs";
import {chromium} from "playwright";

const HIER = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";

export function browserPfad() {
  const gesetzt = process.env.CHROME_PATH;
  if (gesetzt) return gesetzt;
  return existsSync(HIER) ? HIER : null;
}

export function starteBrowser(optionen = {}) {
  const pfad = browserPfad();
  return chromium.launch(pfad ? {...optionen, executablePath: pfad} : optionen);
}
