import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps. They do not shape our text (it fits whole), but they are the
// limits the hand-in is read against, so the local run refuses exactly what the
// grader would refuse.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputRoot, { recursive: true });

// Copy afresh: a rerun into the same output directory must describe this commit,
// never merge with files left by an earlier one.
rmSync(join(outputRoot, 'game'), { recursive: true, force: true });
rmSync(join(outputRoot, 'screenshots'), { recursive: true, force: true });
cpSync(join(repositoryRoot, 'game'), join(outputRoot, 'game'), { recursive: true });
if (existsSync(join(repositoryRoot, 'screenshots'))) {
  cpSync(join(repositoryRoot, 'screenshots'), join(outputRoot, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputRoot, dossierCaps);
  writeFileSync(join(outputRoot, 'dossier.json'), dossier);
  console.log(`SPARKDIVE entry written to ${outputRoot} (${dossier.length} dossier bytes)`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
