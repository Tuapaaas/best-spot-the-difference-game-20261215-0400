// Twin Lanterns — hand-in program (Node 22, standard library only).
// The playable game lives in game/ as plain static files (index.html plus
// ES modules, Canvas 2D art, WebAudio sound, zero network requests).
// This program copies game/ and screenshots/ next to this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json there using the vendored make.fun library,
// which summarises the entry for the judge.
//
// Local check:  mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
// Play locally: node serve.ts   then open http://localhost:8080
// The game itself needs no build step and makes no network requests:
// five procedurally painted scenes, seven differences in each.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer: dossier text budget, at most four screenshots of
// at most 256 KiB each, and generous bounds on the game tree itself.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(): void {
  // Create the destination but never remove it: in the grader it may be a
  // mounted volume, so deleting the directory itself would fail. We only
  // ever add/overwrite files inside it.
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(rootDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(rootDir, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function main(): void {
  copyIntoOutput();
  try {
    const dossier = buildDossier(outputDir, caps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
