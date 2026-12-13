// Emberfall Tactics — Wardens of the Ashen Vale: hand-in program.
// Node 22, standard library only; deterministic: two runs over the same
// repository write byte-identical output (verified locally before entry).
// Copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with the vendored make.fun library under the scorer's caps. If the library
// refuses, every refusal is printed with its path and cap, and the exit code
// is 1 — run locally to read the report before submitting.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError } from './vendor/makefun-game.ts';
import { GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outputDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting: list every cap/rule the entry breaks, not just the first ----
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const num = (v: number): string => v.toLocaleString('en-US');
  const isDir = (path: string): boolean => { try { return lstatSync(path).isDirectory(); } catch { return false; } };
  const list = (path: string) => { try { return readdirSync(path, { withFileTypes: true }); } catch { return []; } };

  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0, totalBytes = 0, indexBytes = -1;
    const stack = [''];
    while (stack.length) {
      const rel = stack.pop()!;
      for (const entry of list(rel === '' ? gameDir : join(gameDir, rel))) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        entries++;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          problems.push(`dossier cap: game/${path} path too long`);
        }
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) { totalBytes += st.size; if (path === 'index.html') indexBytes = st.size; }
        else problems.push(`dossier: game/${path} is a link or special file`);
      }
    }
    if (entries > (caps.game_max_files ?? Infinity)) problems.push(`dossier cap: game/ has ${num(entries)} entries (max ${num(caps.game_max_files!)})`);
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) problems.push(`dossier cap: game/ is ${num(totalBytes)} bytes (max ${num(caps.game_max_bytes!)})`);
    if (indexBytes < 0) problems.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${num(indexBytes)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = list(shotsDir).filter(e => e.isFile() && !e.name.startsWith('.')).map(e => e.name).sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name} has an invalid name`);
      const size = lstatSync(path).size;
      if (size > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${num(size)} bytes (max ${num(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
      }
    }
  }
  return [
    `main.ts: no dossier.json written: ${problems.length} refusal${problems.length === 1 ? '' : 's'}`,
    ...problems.map(p => `  ${p}`),
    `(buildDossier stopped at: ${err.message})`,
  ].join('\n');
}
