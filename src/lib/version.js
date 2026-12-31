/* Eine einzige Quelle für Version und Baustand. Früher stand beides an
   drei Stellen (index.html, sw.js, manifest.json) und musste von Hand
   gleichgehalten werden. Der Service Worker bekommt den Wert jetzt beim
   Bauen eingesetzt, das Manifest liest ihn aus package.json. */
export const APP_VERSION = __APP_VERSION__;
export const APP_BUILD = __APP_BUILD__;
