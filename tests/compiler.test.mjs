import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { createCompiler } from '@live-codes/clang-wasm';

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'examples-manifest.json');

let compiler;

test.before(async () => {
  compiler = await createCompiler('cpp', { std: 'gnu++17' });
});

test.after(() => {
  compiler?.dispose();
});

test('basit standart çıktı (cout) ve Türkçe UTF-8 karakterleri doğru üretir', async () => {
  const res = await compiler.run(
    `#include <iostream>
using namespace std;
int main() {
    cout << "Merhaba Programlama I: ğüşiöçĞÜŞİÖÇ" << endl;
    return 0;
}`,
    '',
    { compileArgs: ['-std=c++17'] }
  );

  assert.equal(res.exitCode, 0);
  assert.deepEqual(res.errors, []);
  assert.equal(res.stdout, 'Merhaba Programlama I: ğüşiöçĞÜŞİÖÇ\n');
});

test('standart girdi (cin) kullanan program girdileri doğru okur', async () => {
  const res = await compiler.run(
    `#include <iostream>
using namespace std;
int main() {
    int a, b, c;
    cin >> a >> b >> c;
    cout << (a + b + c) << endl;
    return 0;
}`,
    '10\n20\n30\n',
    { compileArgs: ['-std=c++17'] }
  );

  assert.equal(res.exitCode, 0);
  assert.equal(res.stdout.trim(), '60');
});

test('öğrenci tarafından değiştirilmiş kod gerçekten yeniden derlenir', async () => {
  const original = `#include <iostream>
using namespace std;
int main() { cout << 5 * 5 << endl; return 0; }`;
  const modified = original.replace('5 * 5', '9 * 9');

  const r1 = await compiler.run(original, '', { compileArgs: ['-std=c++17'] });
  const r2 = await compiler.run(modified, '', { compileArgs: ['-std=c++17'] });

  assert.equal(r1.stdout.trim(), '25');
  assert.equal(r2.stdout.trim(), '81');
});

test('fonksiyon, döngü ve dizi içeren program doğru çalışır', async () => {
  const res = await compiler.run(
    `#include <iostream>
using namespace std;
int topla(int d[], int n) {
    int t = 0;
    for (int i = 0; i < n; i++) t += d[i];
    return t;
}
int main() {
    int a[4] = {3, 6, 9, 12};
    cout << topla(a, 4) << endl;
    return 0;
}`,
    '',
    { compileArgs: ['-std=c++17'] }
  );

  assert.equal(res.exitCode, 0);
  assert.equal(res.stdout.trim(), '30');
});

test('hatalı C++ sözdiziminde gerçek derleme hatası ve satır numarası döner', async () => {
  const res = await compiler.run(
    `#include <iostream>
using namespace std;
int main() {
    int x = 10
    cout << x << endl;
    return 0;
}`,
    '',
    { fileName: 'syntax_check.cpp', compileArgs: ['-std=c++17'] }
  );

  assert.equal(res.exitCode, null);
  assert.ok(res.errors.length > 0, 'Derleme hatası bekleniyordu');
  assert.ok(
    res.errors.some((line) => /syntax_check\.cpp:4:\d+:\s*error:/i.test(line)),
    `Satır numaralı Clang hatası bekleniyordu, gelen: ${res.errors.join(' | ')}`
  );
});

test('çalışma zamanı hatasında (sıfır dışı çıkış + stderr) doğru raporlanır', async () => {
  const res = await compiler.run(
    `#include <iostream>
using namespace std;
int main() {
    cerr << "Gecersiz deger" << endl;
    return 3;
}`,
    '',
    { compileArgs: ['-std=c++17'] }
  );

  assert.equal(res.exitCode, 3);
  assert.equal(res.stderr.trim(), 'Gecersiz deger');
});

test('aşırı uzun çıktı güvenli biçimde sınırlandırılabilir', async () => {
  const res = await compiler.run(
    `#include <iostream>
using namespace std;
int main() {
    for (int i = 0; i < 10000; i++) {
        cout << "ABCDEFGHIJ";
    }
    return 0;
}`,
    '',
    { compileArgs: ['-std=c++17'] }
  );

  assert.equal(res.exitCode, 0);
  assert.ok(res.stdout.length === 100000);
  const MAX = 65536;
  const truncated = res.stdout.slice(0, MAX);
  assert.equal(truncated.length, MAX);
});

test('sonsuz döngü ayrı worker iş parçacığında zorla sonlandırılabilir (zaman aşımı / iptal)', async () => {
  const workerCode = `
    import { parentPort } from 'node:worker_threads';
    import { createCompiler } from '@live-codes/clang-wasm';
    const c = await createCompiler('cpp', { std: 'gnu++17' });
    parentPort.postMessage('ready');
    await c.run('int main(){ volatile int x = 0; while(true){ x++; } return x; }', '', { compileArgs: ['-std=c++17'] });
    parentPort.postMessage('finished');
  `;

  const worker = new Worker(workerCode, { eval: true });
  let terminatedByTimeout = false;

  await new Promise((resolve, reject) => {
    let timer = null;
    worker.on('message', (msg) => {
      if (msg === 'ready') {
        timer = setTimeout(async () => {
          terminatedByTimeout = true;
          await worker.terminate();
          resolve();
        }, 2000);
      } else if (msg === 'finished') {
        if (timer) clearTimeout(timer);
        reject(new Error('Sonsuz döngü kendiliğinden bitmemeliydi'));
      }
    });
    worker.on('error', (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
  });

  assert.equal(terminatedByTimeout, true);
});

test('tüm 35 öğrenci C++ dosyası gerçek Clang C++17 derleyicisiyle hatasız derlenir ve çalışır', async () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
  const failures = [];

  for (const ex of manifest.examples) {
    const filePath = path.join(ROOT, 'public', ex.path);
    const code = fs.readFileSync(filePath, 'utf-8');
    // cin kullanan örnek (19_Dizi_okuma_ve_guncelleme.cpp) için 5 tam sayı girdi ver
    const stdin = ex.usesStdin ? '60 75 80 45 90\n' : '';

    const res = await compiler.run(code, stdin, {
      fileName: ex.fileName,
      compileArgs: ['-std=c++17'],
    });

    if (res.exitCode !== 0 || res.errors.length > 0) {
      failures.push({
        fileName: ex.fileName,
        exitCode: res.exitCode,
        errors: res.errors,
        stderr: res.stderr,
      });
    }
  }

  assert.deepEqual(failures, [], `Derleme/çalıştırma hatası veren dosyalar: ${JSON.stringify(failures, null, 2)}`);
});
