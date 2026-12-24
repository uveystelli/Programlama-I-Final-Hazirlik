# Teknik Mimari ve Derleyici Değerlendirmesi

## 1. Derleyici Altyapısı Seçimi

Platformun en kritik gereksinimi, öğrencilerin herhangi bir yazılım kurmadan, hesap açmadan ve yalnızca GitHub Pages statik barındırması kullanarak gerçek C++17 kaynak kodlarını derleyip çalıştırabilmesidir.

### Değerlendirilen Yöntemler

| Yöntem | Değerlendirilen Çözüm | Teknik Doğrulama Sonucu | Karar |
| --- | --- | --- | --- |
| **Yöntem A (Tarayıcı içi WASM)** | **`@live-codes/clang-wasm` (Clang 22 + LLD + libc++ / WASI)** | Gerçek Clang 22 C++17 derlemesi ve çalıştırması doğrulandı. `iostream`, `cin`, `cout`, UTF-8 ve derleme hata satır numaraları çalışıyor. **`SharedArrayBuffer` veya özel COOP/COEP HTTP başlıkları gerektirmiyor.** MIT + Apache-2.0 (LLVM istisnası) lisanslı. | **Seçildi** |
| Yöntem B (Harici API) | Piston Public API (`emkc.org`) | Canlı testte `HTTP 401` döndü (15 Şubat 2026 itibarıyla beyaz liste zorunlu; herkese açık değil). | Elendi |
| Yöntem B (Harici API) | Judge0 CE Demo (`ce.judge0.com`) | Canlı testte `HTTP 502 Bad Gateway` döndü; sınıf içi eş zamanlı kullanım için güvenilir değil. | Elendi |
| Yöntem B (Harici API) | Codapi (`api.codapi.org`) | C++ `stdin` aktarımı testinde girdi akışı iletilmedi; ayrıca harici kota bağımlılığı var. | Elendi |
| Yöntem B (Harici API) | Wandbox (`wandbox.org`) | CORS ile çalışıyor ancak merkezi sunucu rate-limit riski ve sınıf içi 50+ eş zamanlı öğrenci belirsizliği mevcut; ayrıca iptal işlemi sunucu işlemini durdurmuyor. | Yedek/Alternatif |
| Yöntem C (Ayrı Backend) | Kendi Docker/Isolate sunucusu | Ayrı sunucu kurulumu, bakım ve maliyet gerektiriyor. | Gerek kalmadı |

### Seçilen Mimari Gerekçesi (Yöntem A — Tarayıcı İçi Clang 22 WebAssembly)

1. **Gerçek C++17 Derlemesi:** JavaScript tabanlı taklit veya önceden hesaplanmış çıktı yoktur; her çalıştırmada gerçek Clang 22 + LLD WebAssembly ikilileri ile derleme ve WASI ortamında yürütme yapılır.
2. **Sınıf İçi Sınırsız Eş Zamanlılık:** Derleme her öğrencinin kendi tarayıcısında gerçekleştiğinden merkezi sunucu kotası veya API sınırı aşılmaz.
3. **GitHub Pages Tam Uyumluluğu:** `SharedArrayBuffer` veya özel sunucu HTTP başlığı (COOP/COEP) gerektirmez. `public/clang/` altındaki ~28 MB sıkıştırılmış varlıklar doğrudan GitHub Pages üzerinden aynı kökten (CORS sorunu olmadan) sunulur ve tarayıcı önbelleğinde saklanır.
4. **Güvenlik ve Kesin İptal:** Derleyici ayrı bir **Web Worker** (`src/services/compiler/clangWorker.ts`) içinde çalışır. Sonsuz döngü, zaman aşımı (12 sn) veya kullanıcının **Durdur** düğmesine basması durumunda `worker.terminate()` çağrılarak çalışan WebAssembly iş parçacığı anında sonlandırılır; arayüz donmaz.
5. **Değiştirilebilir Servis Katmanı:** Tüm derleme mantığı `src/services/compiler/` altında `CompilerProvider` arayüzü arkasına soyutlanmıştır. İleride farklı bir derleyiciye geçilmek istenirse yalnızca `src/services/compiler/index.ts` güncellenir.

## 2. Katmanlı Proje Mimarisi

1. **Kullanıcı Arayüzü (`src/components/`):** `Header`, `FileExplorer`, `EditorToolbar`, `ConsolePanel`, `App.tsx`.
2. **Kaynak Kod Yönetimi (`public/examples/`, `scripts/generate-manifest.mjs`, `src/services/sourceLoader.ts`):** 35 orijinal `.cpp` dosyası ayrı dosyalarda saklanır, talep üzerine `import.meta.env.BASE_URL` ile yüklenir; öğrenci düzenlemeleri `localStorage` üzerinde orijinal koddan ayrı tutulur.
3. **Kod Editörü (`src/components/CodeEditor/CppCodeEditor.tsx`):** `React.lazy` ile gerektiğinde yüklenen CodeMirror 6 + `@codemirror/lang-cpp` editörü.
4. **Derleme Servisi (`src/services/compiler/`):** `types.ts`, `diagnostics.ts`, `clangWorker.ts`, `clangWasmService.ts`, `index.ts`.
5. **Standart Girdi ve Çıktı (`src/components/Console/ConsolePanel.tsx`):** Önceden girilen `stdin` alanı, ayrı `stdout`/`stderr`/derleyici çıktı alanları, XSS korumalı düz metin (`<pre>`) gösterimi.
6. **Ders Materyalleri (`src/data/courseConfig.ts`):** Ders adı, hazırlayan, Google Slides sunum bağlantıları ve GitHub depo yapılandırması.
7. **GitHub Pages Altyapısı (`vite.config.ts`, `.github/workflows/deploy.yml`, `src/hooks/useHashSelection.ts`):** Alt dizin (`VITE_BASE_PATH`) desteği ve 404 oluşturmayan hash tabanlı (`#ornek=...`) seçim.

## 3. Güvenlik ve Çalışma Sınırları

- **Kaynak Kod Boyut Sınırı:** 128 KB
- **Standart Girdi Boyut Sınırı:** 64 KB
- **Konsol Çıktı Sınırı:** 64 KB (aşırı uzun çıktılar worker içinde güvenle kısaltılır ve kullanıcı bilgilendirilir)
- **Zaman Aşımı:** Derleyici yüklendikten sonra 12 saniye (sonsuz döngü koruması)
- **İlk İndirme Zaman Aşımı:** 60 saniye
- **Tekil Çalıştırma ve Yarış Durumu Koruması:** Aynı anda birden fazla derleme engellenir; örnek değiştirildiğinde önceki çalışma iptal edilir ve istek kimliği (`requestId`) ile eski yanıtlar reddedilir.
- **XSS Koruması:** Program çıktıları hiçbir zaman HTML olarak işlenmez.
- **Gizlilik:** Öğrencilerden kişisel veri istenmez; API anahtarı bulunmaz; kodlar harici sunucuya gönderilmez.

## 4. Bilinen Teknik Sınırlamalar

- **İlk Çalıştırma İndirme Boyutu:** İlk kez **Çalıştır** basıldığında tarayıcı ~28 MB sıkıştırılmış Clang/sysroot varlıklarını indirir (yaklaşık 85 MB bellekte açılır). Tarayıcı önbelleği sayesinde sonraki ziyaretlerde ve aynı oturumdaki ardışık çalıştırmalarda derleme süresi ~0.1–1 saniyeye düşer.
- **Standart Girdi Modeli:** WASI ortamı gereği gerçek zamanlı satır-satır etkileşimli terminal yerine, çalıştırmadan önce **Standart Girdi (stdin)** kutusuna girilen veriler `cin` akışına tek seferde aktarılır. Bu durum arayüzde açıkça belirtilmiştir.
- **Tarayıcı Belleği:** Çok düşük bellekli eski mobil cihazlarda WebAssembly Clang örneği (~150–250 MB RAM) tarayıcı tarafından kısıtlanabilir.
