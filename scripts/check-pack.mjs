// Fails if the package tarball contains anything other than dist/, README, LICENSE, THIRD_PARTY and package.json.
import { execFileSync } from 'node:child_process';

// `bun pm pack --dry-run` lists every file as `packed <size> <path>` (and runs the prepack hook).
const out = execFileSync('bun', ['pm', 'pack', '--dry-run'], { encoding: 'utf8' });
const files = [...out.matchAll(/^packed\s+\S+\s+(\S+)$/gm)].map((m) => m[1]);
const allowed = (f) => f.startsWith('dist/') || ['package.json', 'README.md', 'LICENSE', 'THIRD_PARTY.md'].includes(f);
const bad = files.filter((f) => !allowed(f) || /\.(test|spec)\./.test(f));
if (bad.length) {
  console.error('Unexpected files in tarball:\n' + bad.join('\n'));
  process.exit(1);
}
for (const required of ['dist/index.js', 'dist/mug.js', 'dist/styles.css', 'dist/types/index.d.ts']) {
  if (!files.includes(required)) {
    console.error('Missing from tarball: ' + required);
    process.exit(1);
  }
}
console.log(`Tarball OK (${files.length} files).`);
