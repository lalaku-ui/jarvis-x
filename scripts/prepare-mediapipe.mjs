import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const packageWasmPath = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url);
const outputPath = new URL('../public/mediapipe/wasm/', import.meta.url);
const outputDirectory = fileURLToPath(outputPath);
const assets = [
  'vision_wasm_internal.js',
  'vision_wasm_internal.wasm',
  'vision_wasm_nosimd_internal.js',
  'vision_wasm_nosimd_internal.wasm',
];

mkdirSync(outputDirectory, { recursive: true });
for (const asset of assets) {
  copyFileSync(new URL(asset, packageWasmPath), new URL(asset, outputPath));
}

console.info(`Prepared ${assets.length} local MediaPipe WASM assets in ${outputDirectory}.`);
