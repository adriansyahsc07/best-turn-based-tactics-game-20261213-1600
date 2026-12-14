// Ember Banner entrypoint: stage game/ and screenshots/ into the output
// directory, then write the dossier the scorer will recompute byte for byte.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(outDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const target = join(outDir, part);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(here, part), target, { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('Ember Banner dossier written to ' + join(outDir, 'dossier.json'));
