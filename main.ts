// Emberfall Duel — make.fun best-game entrypoint (Node 22, stdlib only).
//
// This program stages the entry: it copies the playable game in game/ and the
// screenshots/ renders beside this file into the output directory, then asks
// the vendored make.fun library to write dossier.json, the summary the judge
// reads. The game itself is plain static files (game/index.html plus its own
// modules, no libraries, no network), so a desktop browser can open it
// offline. Run it locally with:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// and serve the staged copy with `node serve.ts` (http://localhost:8080).
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Where this file lives, and where the staged entry goes.
const sourceDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The scorer's caps, taken from the competition's gate: only text_max_bytes
 * shapes the dossier bytes; the rest refuse an entry the scorer would refuse
 * (at most 4 screenshots, each at most 256 KiB; at most 993 entries in
 * game/ totalling at most 48 MiB, no path under game/ over 1000 bytes —
 * game/ counts beside /output's own 1000-entry cap, its screenshots/ and
 * dossier.json).
 */
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

stageEntry(sourceDir, outputDir);
writeDossier(outputDir);

// ---------------------------------------------------------------- staging

/** Copy game/ and screenshots/ from `from` into `to`, creating `to` first. */
function stageEntry(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(join(from, 'game'), join(to, 'game'), { recursive: true });
  mkdirSync(join(to, 'screenshots'), { recursive: true });
  const shots = join(from, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(to, 'screenshots'), { recursive: true });
}

/** Build dossier.json in `dir`; on a refusal, print every reason and exit 1. */
function writeDossier(dir: string): void {
  try {
    writeFileSync(join(dir, 'dossier.json'), buildDossier(dir, dossierCaps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(explainRefusal(dir, err));
    process.exitCode = 1;
  }
}

// ---------------------------------------------------------------- refusal report
//
// When buildDossier refuses, it stops at the first problem. The helpers below
// re-walk the staged entry and list every problem, so a local run shows them
// all at once instead of one per retry. They read only directory listings and
// each screenshot's first 8 bytes.

const fmt = (v: number): string => v.toLocaleString('en-US');

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** A directory's entries, or [] (recording the unreadable path) when it cannot be listed. */
function listDir(path: string, shown: string, problems: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Every refusal the staged game/ tree would earn, in the order buildDossier would meet them. */
function gameProblems(dir: string, caps: DossierCaps, problems: string[]): void {
  const gameDir = join(dir, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDir(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
    return;
  }

  const files: Array<{ rel: string; size: number }> = [];
  const dirs: string[] = [];
  const overlong: string[] = [];
  const perTop = new Map<string, number>();
  let entries = 0;

  const walk = (rel: string): void => {
    const here = rel === '' ? gameDir : join(gameDir, rel);
    const shown = rel === '' ? 'game/' : `game/${rel}/`;
    for (const entry of listDir(here, shown, problems)) {
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const pathLen = Buffer.byteLength(relPath);
      if (pathLen > maxPath) overlong.push(`dossier cap: game/${relPath} is a path of ${fmt(pathLen)} bytes (max ${fmt(maxPath)})`);
      entries++;
      const top = relPath.split('/')[0]!;
      if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      const full = join(gameDir, relPath);
      const stat = lstatSync(full);
      if (stat.isDirectory()) {
        dirs.push(relPath);
        walk(relPath);
      } else if (stat.isFile()) {
        files.push({ rel: relPath, size: stat.size });
      } else {
        problems.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };
  walk('');

  problems.push(...overlong.slice(0, 5));
  if (overlong.length > 5) problems.push(`dossier cap: ... and ${fmt(overlong.length - 5)} more paths under game/ over ${fmt(maxPath)} bytes`);
  if (entries > maxEntries) {
    const busiest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `game/${top}/ (${fmt(count)})`);
    problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})${busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''}`);
  }
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > maxBytes) {
    const biggest = [...files].sort((a, b) => b.size - a.size).slice(0, 3).map((f) => `game/${f.rel} (${fmt(f.size)} bytes)`);
    problems.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxBytes)}); the largest: ${biggest.join(', ')}`);
  }
  const index = files.find((f) => f.rel === 'index.html');
  if (dirs.includes('index.html')) problems.push('dossier: game/index.html is a directory, not the page');
  else if (index === undefined) problems.push(`dossier: game/index.html is missing (the page a browser opens, at game/'s root)`);
  else if (index.size > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${fmt(index.size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
}

/** Whether the 8 bytes at the head of `path` match the PNG or JPEG magic. */
function looksLikeImage(path: string): boolean {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return head.equals(png) || jpeg;
}

/** Every refusal the staged screenshots/ would earn. */
function screenshotProblems(dir: string, caps: DossierCaps, problems: string[]): void {
  const shotsDir = join(dir, 'screenshots');
  const maxCount = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxSize = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const shots = listDir(shotsDir, 'screenshots/', problems)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxCount) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxCount)}): ${shots.join(', ')}`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const size = lstatSync(path).size;
    if (size > maxSize) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxSize)})`);
    if (!looksLikeImage(path)) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
    }
  }
}

/** All the refusals buildDossier would make of the staged entry, game/ then screenshots/. */
function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  gameProblems(dir, caps, problems);
  screenshotProblems(dir, caps, problems);
  return problems;
}

/** The stderr text for a refused dossier: every reason found, then buildDossier's own words. */
function explainRefusal(dir: string, err: Error): string {
  let reasons: string[] = [];
  try {
    reasons = collectRefusals(dir, dossierCaps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (reasons.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${reasons.length === 1 ? '1 reason' : `${reasons.length} reasons`}):`,
    ...reasons.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
