// Fails if the npm tarball contains anything other than dist/, README, LICENSE, THIRD_PARTY and package.json.
import { execFileSync } from 'node:child_process';

const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf8' });
const parsed = JSON.parse(out);
const info = Array.isArray(parsed) ? parsed[0] : Object.values(parsed)[0];
const files = info.files.map((f) => f.path);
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
