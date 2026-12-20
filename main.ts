// Dawn Archipelago Courier — hand-in program (Node 22, standard library only).
// Copies the static game/ and the screenshots/ beside this file into the
// output directory (/output in the grader, $MAKEFUN_OUTPUT_DIR elsewhere)
// and writes dossier.json with the vendored make.fun library, byte for byte
// the copy the kit handed out. The game itself is plain static files: open
// game/index.html in desktop Chrome and fly with keyboard and mouse.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps this competition grades against: a lean text dossier, four
// screenshots of at most 256 KiB each, and a game tree far below the caps.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Dawn Archipelago Courier handed in: game/, screenshots/, dossier.json.');
