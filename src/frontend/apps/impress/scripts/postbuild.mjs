/**
 * Post-build script: runs all tasks required after `next build`.
 * Add future post-build steps here.
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';

/**
 * Pre-compress the static export: generate .gz and .br siblings for every
 * compressible text asset so the web server can serve them directly
 * (e.g. nginx `gzip_static on;` / `brotli_static on;`) without spending
 * CPU compressing at request time.
 */
const OUT_DIR = join(import.meta.dirname, '..', 'out');
const COMPRESSIBLE = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.svg',
  '.json',
  '.txt',
  '.xml',
  '.map',
  '.webmanifest',
  '.wasm',
]);
const MIN_SIZE = 1024;

let files = 0;
let saved = 0;

const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(path);
      continue;
    }
    if (!COMPRESSIBLE.has(extname(entry.name))) {
      continue;
    }
    const { size } = statSync(path);
    if (size < MIN_SIZE) {
      continue;
    }
    const content = readFileSync(path);
    const gz = gzipSync(content, { level: constants.Z_BEST_COMPRESSION });
    const br = brotliCompressSync(content, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
        [constants.BROTLI_PARAM_SIZE_HINT]: size,
      },
    });
    writeFileSync(`${path}.gz`, gz);
    writeFileSync(`${path}.br`, br);
    files += 1;
    saved += size - br.length;
  }
};

walk(OUT_DIR);
console.log(
  `postbuild: precompressed ${files} assets (${Math.round(saved / 1024)}KB saved with brotli)`,
);
