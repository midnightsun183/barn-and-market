// MapLibre loads this file by address at run time, so it has to be served as it is.
import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

copyFileSync(fileURLToPath(import.meta.resolve("maplibre-gl/dist/maplibre-gl-worker.mjs")), new URL("public/map-worker.mjs", import.meta.url));
