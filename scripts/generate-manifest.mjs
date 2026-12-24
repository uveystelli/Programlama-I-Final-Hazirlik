#!/usr/bin/env node
/**
 * public/examples altındaki .cpp dosyalarını tarar ve
 * src/data/examples-manifest.json dosyasını otomatik üretir.
 *
 * Yeni bir .cpp dosyası eklendiğinde arayüzü elle güncellemeye gerek kalmaz.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const EXAMPLES_DIR = path.join(ROOT_DIR, 'public', 'examples');
const OUTPUT_FILE = path.join(ROOT_DIR, 'src', 'data', 'examples-manifest.json');

const CATEGORY_DEFINITIONS = [
  {
    id: 'ana-ders',
    label: 'Ana Ders Örnekleri',
    description: 'Döngüler, fonksiyonlar, özyineleme ve diziler',
    order: 1,
  },
  {
    id: 'ek-sorular',
    label: 'Ek Sorular',
    description: 'Sınav odaklı pekiştirme ve izleme soruları',
    order: 2,
  },
];

/**
 * Dosya adından doğal sıralama anahtarı üretir.
 * Örnekler:
 *   01_For_ile_toplam.cpp        -> { prefix: "", num: 1, suffix: "" }
 *   01B_Do_while.cpp             -> { prefix: "", num: 1, suffix: "B" }
 *   02_Break_ve_continue.cpp     -> { prefix: "", num: 2, suffix: "" }
 *   10_Degerle_aktarim.cpp       -> { prefix: "", num: 10, suffix: "" }
 *   22A_Dizi_elemanini...cpp     -> { prefix: "", num: 22, suffix: "A" }
 *   E01_Continue_Toplam.cpp      -> { prefix: "E", num: 1, suffix: "" }
 */
function parseOrderKey(filename) {
  const base = filename.replace(/\.cpp$/i, '');
  const match = base.match(/^([A-Za-z]*)(\d+)([A-Za-z]*)(?:_|$)/);
  if (!match) {
    return {
      prefix: 'ZZZ',
      num: Number.MAX_SAFE_INTEGER,
      suffix: '',
      code: '',
      rest: base,
    };
  }
  const [, prefix, numStr, suffix] = match;
  const rest = base.slice(match[0].length);
  return {
    prefix: prefix.toUpperCase(),
    num: Number.parseInt(numStr, 10),
    suffix: suffix.toUpperCase(),
    code: `${prefix.toUpperCase()}${numStr}${suffix.toUpperCase()}`,
    rest,
  };
}

function compareNatural(a, b) {
  if (a.prefix !== b.prefix) {
    return a.prefix.localeCompare(b.prefix, 'tr');
  }
  if (a.num !== b.num) {
    return a.num - b.num;
  }
  if (a.suffix !== b.suffix) {
    // Boş ek her zaman harfli ekten önce gelir: 01 < 01B, 11 < 11B, 22 < 22A
    if (a.suffix === '') return -1;
    if (b.suffix === '') return 1;
    return a.suffix.localeCompare(b.suffix, 'tr');
  }
  return a.fileName.localeCompare(b.fileName, 'tr');
}

function formatDisplayTitle(rest, fallbackFileName) {
  const raw = (rest || fallbackFileName.replace(/\.cpp$/i, ''))
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return raw;
}

function detectUsesStdin(sourceCode) {
  // Yorum satırlarını kaba biçimde ayıklayıp gerçek cin / getline kullanımını kontrol eder
  const withoutComments = sourceCode
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  return /\b(?:std::)?cin\b|\bscanf\b|\bgetline\s*\(\s*(?:std::)?cin\b/.test(withoutComments);
}

function buildManifest() {
  if (!fs.existsSync(EXAMPLES_DIR)) {
    throw new Error(`Kaynak örnek klasörü bulunamadı: ${EXAMPLES_DIR}`);
  }

  const entries = fs.readdirSync(EXAMPLES_DIR, { withFileTypes: true });
  const knownMap = new Map(CATEGORY_DEFINITIONS.map((c) => [c.id, c]));

  const discoveredDirs = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => {
      const oa = knownMap.get(a)?.order ?? 99;
      const ob = knownMap.get(b)?.order ?? 99;
      if (oa !== ob) return oa - ob;
      return a.localeCompare(b, 'tr');
    });

  const categories = [];
  const examples = [];

  for (const dirName of discoveredDirs) {
    const dirPath = path.join(EXAMPLES_DIR, dirName);
    const cppFiles = fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.cpp$/i.test(entry.name))
      .map((entry) => {
        const key = parseOrderKey(entry.name);
        return { fileName: entry.name, ...key };
      })
      .sort(compareNatural);

    const meta = knownMap.get(dirName) ?? {
      id: dirName,
      label: dirName
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      description: '',
      order: 99,
    };

    categories.push({
      id: meta.id,
      label: meta.label,
      description: meta.description,
      count: cppFiles.length,
    });

    for (const item of cppFiles) {
      const fullPath = path.join(dirPath, item.fileName);
      const rawBuffer = fs.readFileSync(fullPath);
      const content = rawBuffer.toString('utf-8');
      const sha256 = crypto.createHash('sha256').update(rawBuffer).digest('hex');
      const id = `${dirName}/${item.fileName.replace(/\.cpp$/i, '')}`;

      examples.push({
        id,
        fileName: item.fileName,
        number: item.code || String(examples.length + 1),
        title: formatDisplayTitle(item.rest, item.fileName),
        category: meta.id,
        categoryLabel: meta.label,
        path: `examples/${dirName}/${item.fileName}`,
        usesStdin: detectUsesStdin(content),
        bytes: rawBuffer.length,
        lines: content.replace(/\r\n/g, '\n').split('\n').length,
        sha256,
      });
    }
  }

  const manifest = {
    schemaVersion: 1,
    totalCount: examples.length,
    categories,
    examples,
  };

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');

  console.log(
    `Manifest oluşturuldu: ${examples.length} örnek (${categories
      .map((c) => `${c.label}: ${c.count}`)
      .join(', ')}) -> ${path.relative(ROOT_DIR, OUTPUT_FILE)}`
  );
}

buildManifest();
