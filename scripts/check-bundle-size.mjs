// Fails the build when the shipped JS and CSS exceed 200 KB (gzip).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const LIMIT = 200 * 1024;
const dir = 'dist/assets';
let total = 0;
for (const name of readdirSync(dir)) {
  const path = join(dir, name);
  if (statSync(path).isFile() && /\.(js|css)$/.test(name)) {
    total += gzipSync(readFileSync(path)).length;
  }
}
console.log(`Bundle (gzip): ${(total / 1024).toFixed(1)} KB of ${LIMIT / 1024} KB`);
if (total > LIMIT) {
  console.error('Bundle is over the size limit');
  process.exit(1);
}
