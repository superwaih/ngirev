import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const packageRoot = path.dirname(require.resolve('maplibre-gl/package.json'));
const { version } = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(appRoot, 'public', 'maplibre', version);
await mkdir(target, { recursive: true });
// MapLibre 6 uses an ESM worker and shared module; keep the files adjacent,
// outside Next's transformed chunks, with a versioned same-origin URL.
for (const filename of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
  await copyFile(path.join(packageRoot, 'dist', filename), path.join(target, filename));
}
await copyFile(path.join(packageRoot, 'LICENSE.txt'), path.join(target, 'LICENSE.txt'));
console.log(`Prepared MapLibre ${version} worker assets.`);
