// FLOODLIGHT DERBY — make.fun entry program (Node 22, standard library only).
//
// Copies game/ and screenshots/ from this repository to the output
// directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Runs twice in the grader; both runs must write the same bytes, so this
// program is fully deterministic: no clock, no randomness, no environment
// value other than the output directory itself. It never touches /input.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Fail loudly instead of handing in a half-copied entry: the grader runs
// this program twice and both runs must write the same bytes.
if (!existsSync(join(repoDir, 'game', 'index.html'))) {
  throw new Error('game/index.html missing from the repository');
}
if (!existsSync(join(repoDir, 'screenshots'))) {
  throw new Error('screenshots/ missing from the repository');
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), {
  recursive: true,
});

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(outDir);
