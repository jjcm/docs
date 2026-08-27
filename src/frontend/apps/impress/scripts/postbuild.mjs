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

/**
 * Inline the render-blocking shared stylesheet into every exported HTML
 * document so first paint does not wait on an extra CSS round trip.
 */
const inlineStylesheets = (dir) => {
  let count = 0;
  const cssCache = new Map();
  const walkHtml = (d) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const path = join(d, entry.name);
      if (entry.isDirectory()) {
        walkHtml(path);
        continue;
      }
      if (!entry.name.endsWith('.html')) {
        continue;
      }
      let html = readFileSync(path, 'utf8');
      let changed = false;
      html = html.replace(
        /<link rel="stylesheet" href="(\/_next\/static\/css\/[^"]+\.css)"[^>]*\/>/g,
        (match, href) => {
          const cssPath = join(dir, href);
          if (!cssCache.has(cssPath)) {
            try {
              cssCache.set(cssPath, readFileSync(cssPath, 'utf8'));
            } catch {
              cssCache.set(cssPath, null);
            }
          }
          const css = cssCache.get(cssPath);
          if (css == null) {
            return match;
          }
          changed = true;
          return `<style>${css}</style>`;
        },
      );
      if (changed) {
        // The stylesheet is inlined: its preload hint is dead weight.
        html = html.replace(
          /<link rel="preload" href="\/_next\/static\/css\/[^"]+\.css" as="style"\/>/g,
          '',
        );
        // Preload the text font first paint waits on: it is otherwise
        // discovered only after CSS parse + layout, and the late swap
        // repaint is what LCP ends up measuring.
        const lcpFont = html.match(
          /url\((\/_next\/static\/media\/inter-latin-wght-normal[^)]+\.woff2)\)/,
        );
        if (lcpFont) {
          html = html.replace(
            '</title>',
            `</title><link rel="preload" href="${lcpFont[1]}" as="font" type="font/woff2" crossorigin>`,
          );
        }
        writeFileSync(path, html);
        count += 1;
      }
    }
  };
  walkHtml(dir);
  console.log(`postbuild: inlined shared stylesheets into ${count} documents`);
};

inlineStylesheets(OUT_DIR);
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
