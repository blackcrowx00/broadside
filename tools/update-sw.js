// Rewrites the FILES list in web/sw.js so it names every file under web/
// (except sw.js itself), plus the start page './'. Run after adding a file:
//   node tools/update-sw.js
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
function walk(dir) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...walk(p)); else out.push(relative(WEB, p).split('\\').join('/'));
  }
  return out;
}
const files = walk(WEB).filter(f => f !== 'sw.js');
const swPath = join(WEB, 'sw.js');
const sw = readFileSync(swPath, 'utf8');
const list = ['./', ...files].map(f => `  '${f}',`).join('\n');
const next = sw.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = [\n${list}\n];`);
writeFileSync(swPath, next);
console.log(`web/sw.js now lists ${files.length + 1} entries.`);
