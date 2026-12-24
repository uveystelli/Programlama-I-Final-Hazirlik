import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'examples-manifest.json');
const EXAMPLES_DIR = path.join(ROOT, 'public', 'examples');
const UPLOADED_ORIGINALS_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

test('manifest tüm 35 C++ örneğini eksiksiz ve doğru kategorilerde içerir', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));

  assert.equal(manifest.totalCount, 35);
  assert.equal(manifest.examples.length, 35);

  const anaDers = manifest.categories.find((c) => c.id === 'ana-ders');
  const ekSorular = manifest.categories.find((c) => c.id === 'ek-sorular');

  assert.ok(anaDers, 'ana-ders kategorisi eksik');
  assert.ok(ekSorular, 'ek-sorular kategorisi eksik');
  assert.equal(anaDers.count, 26);
  assert.equal(ekSorular.count, 9);
});

test('dosyalar doğal sıralama kuralına göre sıralanır (01 < 01B < 02 ... < 10 < 11 < 11B ... < 22 < 22A < 23)', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));

  const anaNumbers = manifest.examples
    .filter((e) => e.category === 'ana-ders')
    .map((e) => e.number);
  const ekNumbers = manifest.examples
    .filter((e) => e.category === 'ek-sorular')
    .map((e) => e.number);

  assert.deepEqual(anaNumbers, [
    '01', '01B', '02', '03', '04', '05', '06', '07', '08', '09',
    '10', '11', '11B', '12', '13', '14', '15', '16', '17', '18',
    '19', '20', '21', '22', '22A', '23',
  ]);
  assert.deepEqual(ekNumbers, ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07', 'E08', 'E09']);
});

test('her manifest kaydının diskteki .cpp dosyası mevcut ve SHA-256 doğrulaması eşleşir', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));

  for (const ex of manifest.examples) {
    const filePath = path.join(ROOT, 'public', ex.path);
    assert.ok(fs.existsSync(filePath), `Eksik dosya: ${ex.path}`);
    assert.equal(sha256File(filePath), ex.sha256, `SHA-256 uyuşmazlığı: ${ex.fileName}`);
    const text = fs.readFileSync(filePath, 'utf-8');
    assert.ok(text.includes('main('), `main() bulunamadı: ${ex.fileName}`);
  }
});

test('aktarılan .cpp dosyaları yüklenen orijinallerle bayt-bayt birebir aynıdır', (t) => {
  if (!fs.existsSync(UPLOADED_ORIGINALS_DIR)) {
    t.skip('Geçici yükleme dizini (public/assets/aistudio) CI ortamında mevcut değil');
    return;
  }

  const uploaded = fs
    .readdirSync(UPLOADED_ORIGINALS_DIR)
    .filter((f) => f.endsWith('.cpp'));
  if (uploaded.length === 0) {
    t.skip('Geçici yükleme dizininde karşılaştırılacak dosya yok; SHA-256 manifest kontrolü aktif');
    return;
  }
  assert.equal(uploaded.length, 35);

  for (const file of uploaded) {
    const originalName = file.replace(/_[0-9a-f]{8}\.cpp$/i, '.cpp');
    const subDir = /^E\d+/i.test(originalName) ? 'ek-sorular' : 'ana-ders';
    const destPath = path.join(EXAMPLES_DIR, subDir, originalName);
    const srcPath = path.join(UPLOADED_ORIGINALS_DIR, file);

    assert.ok(fs.existsSync(destPath), `Aktarılmamış dosya: ${originalName}`);
    assert.equal(
      sha256File(destPath),
      sha256File(srcPath),
      `İçerik değişikliği tespit edildi: ${originalName}`
    );
  }
});

test('herkese açık kaynak kodlarda gizli API anahtarı veya kimlik bilgisi bulunmaz', () => {
  const forbiddenPatterns = [
    /AIza[0-9A-Za-z_-]{35}/,
    /sk-[A-Za-z0-9]{20,}/,
    /GEMINI_API_KEY\s*[:=]\s*["'][^"']+["']/,
  ];

  function scanDir(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'clang') {
          continue;
        }
        scanDir(full);
      } else if (/\.(ts|tsx|js|mjs|json|html|css|yml)$/i.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf-8');
        for (const pattern of forbiddenPatterns) {
          assert.ok(
            !pattern.test(content),
            `Gizli anahtar şüphesi bulundu: ${path.relative(ROOT, full)}`
          );
        }
      }
    }
  }

  scanDir(path.join(ROOT, 'src'));
});
