// Copy the Draco decoder from three.js into an app's public/draco folder (served locally, no CDN).
import { cpSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

const target = resolve(process.argv[2] ?? 'public/draco');
const require = createRequire(join(process.cwd(), 'package.json'));
// three's exports map hides package.json; resolve its main file and walk up to the package root
const threeDir = resolve(dirname(require.resolve('three')), '..');
mkdirSync(target, { recursive: true });
cpSync(join(threeDir, 'examples/jsm/libs/draco/gltf'), target, { recursive: true });
console.log(`draco decoder → ${target}`);
