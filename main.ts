// The Last Light — a point and click tale of one long night at Greyhook Light
// (make.fun entry).
//
// Mara, keeper of Greyhook Light, has one night to bring the lamp back: find the
// brass key in the old chest, unlock the lamp-room door, oil the lamp and strike
// the match, before three ships due before dawn find the rocks instead of the
// harbour. One painted scene — dusk sky, moon, sea, cliff, lighthouse, cottage —
// with a character, eight clickable hotspots, a dialogue line, and an inventory
// strip that starts with an oil can and a keeper's note. The game itself is plain
// static files under game/ (game/index.html plus ES modules, no library, no
// network request), played with keyboard and mouse in a desktop browser.
//
// This program hands the entry in: it copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library. The first screenshot by name is the
// cover. Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// The Last Light's own handoff notes: what this entry hands in, in one place.
const THE_LAST_LIGHT_HANDOFF = {
  game: 'The Last Light',
  puzzleSteps: 3,
  worldSeed: 20261206,
  hotspots: 8,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
console.log(`The Last Light: handing in ${THE_LAST_LIGHT_HANDOFF.game} — ${THE_LAST_LIGHT_HANDOFF.puzzleSteps} puzzle steps, world seed ${THE_LAST_LIGHT_HANDOFF.worldSeed}, ${THE_LAST_LIGHT_HANDOFF.hotspots} hotspots.`);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (competition.yaml): only text_max_bytes shapes the bytes;
// the others refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
