# GitHub Pages Kurulum ve Yayınlama Rehberi

Bu belge, **Programlama I – Finale Hazırlık Dersi** platformunun GitHub deposuna yüklenmesi ve GitHub Pages üzerinden otomatik yayımlanması için gerekli adımları açıklar.

## 1. Yayın Öncesi Yapılandırma

1. `src/data/courseConfig.ts` dosyasını açın ve aşağıdaki alanları güncelleyin:
   - `githubUsername`: Kendi GitHub kullanıcı adınız (`GITHUB-KULLANICI-ADI` yerine).
   - `presentations`: **Ana Ders Sunumu** ve **Ek Sorular Sunumu** Google Slides paylaşım bağlantıları.
2. `README.md` dosyasındaki `GITHUB-KULLANICI-ADI`, `SUNUM-BAGLANTISI-ANA-DERS` ve `SUNUM-BAGLANTISI-EK-SORULAR` yer tutucularını gerçek bağlantılarınızla değiştirin.

## 2. GitHub Deposunu Oluşturma ve Kodu Gönderme

Depo adı: `Programlama-I-Final-Hazirlik`

```bash
git init
git branch -M main
git add .
git commit -m "Programlama I interaktif C++ platformu ilk sürüm"
git remote add origin https://github.com/GITHUB-KULLANICI-ADI/Programlama-I-Final-Hazirlik.git
git push -u origin main
```

> Not: `public/clang/` klasörü `.gitignore` kapsamındadır. 28 MB boyutundaki Clang WebAssembly dosyaları Git deposuna eklenmez; `npm ci` ve `npm run build` sırasında GitHub Actions tarafından otomatik olarak `node_modules/@live-codes/clang-wasm` paketinden kopyalanır.

## 3. GitHub Pages Ayarlarını Etkinleştirme

1. GitHub üzerinde deponuza girin.
2. **Settings** → **Pages** bölümünü açın.
3. **Build and deployment** altında **Source** seçeneğini **GitHub Actions** olarak seçin.
4. `main` dalına yeni bir commit gönderdiğinizde (veya **Actions** sekmesinden `GitHub Pages Yayını` iş akışını elle başlattığınızda) site otomatik olarak derlenir, test edilir ve şu adreste yayımlanır:

```text
https://GITHUB-KULLANICI-ADI.github.io/Programlama-I-Final-Hazirlik/
```

## 4. İleride Yeni `.cpp` Örneği Ekleme

1. Yeni `.cpp` dosyasını uygun klasöre kopyalayın:
   - Ana ders örneği ise: `public/examples/ana-ders/`
   - Ek soru ise: `public/examples/ek-sorular/`
2. Dosya adlandırma kuralına uyun (ör. `24_Yeni_konu.cpp` veya `E10_Yeni_soru.cpp`).
3. Yerel olarak `npm run manifest` çalıştırabilir veya doğrudan `git push` yapabilirsiniz. GitHub Actions yayın öncesinde `scripts/generate-manifest.mjs` betiğini otomatik çalıştırarak menüyü ve doğal sıralamayı günceller.

## 5. Yerel Geliştirme ve Doğrulama Komutları

```bash
npm install
npm run prepare-assets
npm run dev          # http://localhost:3000
npm run lint         # TypeScript tip kontrolü
npm test             # Kaynak dosya ve gerçek C++ derleyici testleri
npm run build:pages  # GitHub Pages alt dizini (/Programlama-I-Final-Hazirlik/) ile build testi
```
