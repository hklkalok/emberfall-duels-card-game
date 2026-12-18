// Emberfall Duels — entry program (Node 22, standard library only).
// Copies the static game into the output folder, writes the screenshots
// (from screenshots/ when present, otherwise from the embedded copies in
// screenshots-data.ts, so a bare checkout still hands in the same pictures),
// then builds dossier.json with the vendored library.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";
import { SCREENSHOTS } from "./screenshots-data.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });

const shotsOut = join(out, "screenshots");
mkdirSync(shotsOut, { recursive: true });
const shotsHere = join(here, "screenshots");
if (existsSync(shotsHere)) {
  cpSync(shotsHere, shotsOut, { recursive: true });
} else {
  for (const [name, base64] of Object.entries(SCREENSHOTS)) {
    writeFileSync(join(shotsOut, name), Buffer.from(base64, "base64"));
  }
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
console.log("Emberfall Duels: game, screenshots and dossier.json written to " + out);
