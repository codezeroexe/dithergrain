// src/ to extension/ (Chromium, load it unpacked) and dist/firefox (Firefox).
//   node build.mjs            both, minified
//   node build.mjs --watch    extension/ only, rebuilt on every change
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import * as esbuild from 'esbuild';

const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const watch = process.argv.includes('--watch');

const options = (out) => ({
  entryPoints: { app: 'src/main.js', field: 'src/field/worker.js' },
  outdir: `${out}/js`,
  bundle: true,
  format: 'esm',
  splitting: true, // the page and the background's worker share the engine
  chunkNames: 'chunk-[hash]',
  target: ['chrome116', 'firefox128'],
  minify: !watch,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
});

const css = (out) => ({
  entryPoints: { style: 'src/css/index.css' },
  outdir: `${out}/css`,
  bundle: true,
  external: ['*.woff2'],
  target: ['chrome116', 'firefox128'],
  minify: !watch,
  legalComments: 'none',
});

async function manifest(browser) {
  const m = JSON.parse(await readFile('src/manifest.json', 'utf8'));
  m.version = version;
  if (browser === 'firefox') {
    delete m.minimum_chrome_version;
    m.browser_specific_settings = {
      gecko: {
        id: 'dithergrain-tab@codezeroexe',
        strict_min_version: '140.0',
        // nothing goes to us; weather and suggestions are asked for only once they are turned on
        data_collection_permissions: { required: ['none'], optional: ['searchTerms', 'locationInfo'] },
      },
    };
  }
  return `${JSON.stringify(m, null, 2)}\n`;
}

async function build(browser, out) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp('static', out, { recursive: true });
  await writeFile(`${out}/manifest.json`, await manifest(browser));
  if (!watch) return Promise.all([esbuild.build(options(out)), esbuild.build(css(out))]);
  for (const o of [options(out), css(out)]) await (await esbuild.context({ ...o, logLevel: 'info' })).watch();
}

await build('chromium', 'extension');
if (!watch) await build('firefox', 'dist/firefox');
