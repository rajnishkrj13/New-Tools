// Builds the PDF editor for the website (pdf-editor/dist-embed) only when something it is built
// from has changed since the last build, so `npm run site` starts in seconds on most days.
// `--force` always builds. The production build (`npm run build`) always builds and does not use this.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const editor = join(dirname(fileURLToPath(import.meta.url)), '..', 'pdf-editor');
const built = join(editor, 'dist-embed', 'index.html');
// What the embed build reads; tests, other builds and installed packages do not change it.
const INPUTS = ['src', 'public', 'index.html', 'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json', 'tailwind.config.js', 'postcss.config.js'];

/** The newest change time of a file, or of any file in a folder. */
function newest(path) {
  if (!existsSync(path)) return 0;
  const s = statSync(path);
  if (!s.isDirectory()) return s.mtimeMs;
  let n = s.mtimeMs;
  for (const name of readdirSync(path)) n = Math.max(n, newest(join(path, name)));
  return n;
}

const force = process.argv.includes('--force');
const lastBuild = existsSync(built) ? statSync(built).mtimeMs : 0;
const changed = INPUTS.map((p) => join(editor, p)).find((p) => newest(p) > lastBuild);

if (!force && lastBuild && !changed) {
  console.log('PDF editor unchanged since its last build: skipping the build. (Use "npm run site:fresh" to build it anyway.)');
} else {
  console.log(force ? 'Building the PDF editor…' : lastBuild ? `PDF editor changed (${changed.slice(editor.length + 1)}): building it…` : 'PDF editor not built yet: building it…');
  const r = spawnSync('npm', ['--prefix', editor, 'run', 'build:embed'], { stdio: 'inherit', shell: true });
  process.exit(r.status ?? 1);
}
