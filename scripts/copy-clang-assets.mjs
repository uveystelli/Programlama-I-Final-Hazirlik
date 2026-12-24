#!/usr/bin/env node
/**
 * @live-codes/clang-wasm tarayıcı derleyici varlıklarını public/clang altına kopyalar.
 * Varlıklar zaten güncel ve eksiksizse kopyalamayı atlar.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TARGET_DIR = path.join(ROOT_DIR, 'public', 'clang');

const REQUIRED_FILES = [
  'runtime-manifest.v1.json',
  'asset-receipts.json',
  path.join('bin', 'clang.wasm.gz'),
  path.join('bin', 'lld.wasm.gz'),
  path.join('bin', 'memfs.wasm.gz'),
  path.join('bin', 'sysroot.tar.gz'),
];

function assetsPresent() {
  return REQUIRED_FILES.every((rel) => fs.existsSync(path.join(TARGET_DIR, rel)));
}

function main() {
  if (assetsPresent()) {
    console.log('Clang WebAssembly varlıkları zaten hazır: public/clang');
    return;
  }

  const binPath = path.join(
    ROOT_DIR,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'clang-wasm-copy-assets.cmd' : 'clang-wasm-copy-assets'
  );

  if (!fs.existsSync(binPath)) {
    throw new Error(
      '@live-codes/clang-wasm paketi kurulu değil. Önce "npm install" çalıştırın.'
    );
  }

  fs.mkdirSync(TARGET_DIR, { recursive: true });
  execFileSync(binPath, [TARGET_DIR], { stdio: 'inherit' });

  if (!assetsPresent()) {
    throw new Error('Clang WebAssembly varlıkları kopyalandı ancak eksik dosyalar var.');
  }
}

main();
