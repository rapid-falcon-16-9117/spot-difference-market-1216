// Lantern Market Twins — entry builder.
// Copies game/ and screenshots/ into the output directory and writes dossier.json
// with the vendored make.fun game library. Runs under plain Node type stripping:
//   node --experimental-strip-types main.ts
// Output goes to $MAKEFUN_OUTPUT_DIR, or /output when that is unset.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  rmSync(join(out, part), { recursive: true, force: true });
  cpSync(join(here, part), join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// Verify the handed-in tree is complete before declaring success: the playable
// page must exist and every screenshot must be present and within the size cap.
const shots = readdirSync(join(out, 'screenshots')).sort();
if (!existsSync(join(out, 'game', 'index.html'))) throw new Error('game/index.html missing from output');
if (shots.length < 3 || shots.length > 4) throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
for (const shot of shots) {
  const bytes = statSync(join(out, 'screenshots', shot)).size;
  if (bytes > 262144) throw new Error(`screenshot ${shot} is ${bytes} bytes, over the 262144 cap`);
}
console.log(`Lantern Market Twins: game/ + ${shots.length} screenshots copied to ${out}, dossier.json ${dossier.length} bytes`);
