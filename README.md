[![GitHub Pages](https://img.shields.io/badge/Live_Demo-GitHub_Pages-2ea44f?style=for-the-badge&logo=github)](https://kinefi.github.io/haklar)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=for-the-badge)](LICENSE)

# Avusturya İşçi Hakları Rehberi

Avusturya'da çalışanlar için sade ve çok dilli bir hak rehberi. Türkçe, Hırvatça, Sırpça (Latin alfabesi), Boşnakça, Arnavutça, Romence, Macarca, Slovence, Slovakça, Lehçe, Bulgarca, Ukraynaca, Arapça, Farsça, Almanca, Basit Almanca (Einfache Sprache) ve İngilizce içerir (17 dil; Arapça ve Farsça sağdan sola). Dil listesi tek yerde: `assets/common.js` → `LANGUAGES`. İlk dil tarayıcı ayarına göre seçilir; kullanıcı tercihi sonraki sayfalarda korunur. Konu kartlarını açarak kısa özetleri ve ilgili kaynakları görebilirsiniz.

## Özellikler

- Mobil uyumlu, büyük ve anlaşılır konu kartları
- A–Z grup kayıtlarını mevcut sözleşme varyantlarına genişleten ayrı, aranabilir toplu sözleşme sayfası
- Büyük şirketlerin ilgili KV başlıkları altında kaynak bağlantılı örnekleri
- Toplu sözleşmelerde "Hangi sözleşme benim için geçerli?" sihirbazı (sektör, işçi türü, eyalet) ve "sözleşmemi nasıl bulurum?" rehberi (Dienstzettel, WKO Firmen A-Z, AK)
- Meslek adıyla arama: "kamyon şoförü", "temizlikçi", "care worker" gibi sorgular doğrudan ilgili sözleşmeyi bulur (`content/job-aliases.json`)
- Toplu sözleşmelerde bölüm kısayolları; tam liste yalnızca arama yapılınca gösterilir
- Maaş/vergi sayfası: KV ücret baremini bulma yönergesi ve RIS §33'e dayalı 2026 gelir vergisi dilimleri
- Toplu sözleşme verisini kollektivvertrag.at A–Z dizininden yenileyen betik
- Çalışma saatleri, fazla mesai, izin, hastalık ve iş kıyafeti gibi konularda kısa bilgiler
- Arbeiterkammer (AK), ÖGB ve resmi Avusturya mevzuat sistemi RIS bağlantıları
- Dil içeriklerinin ve ortak kart simgelerinin `content/` altındaki JSON dosyalarında saklanması
- Diller arası kavram sözlüğü (62 kavram): "annelik" aratınca Mutterschutz, Wochengeld ve Karenz bulunur; Almanca karşılıklar arama kutusunun altında ipucu olarak gösterilir
- KV konu başlıkları kavramlara bağlanır ve tüm arayüz dillerinde gösterilir (Almanca asıl başlık ipucu olarak); hak düşürücü süresi olan sözleşmelerde uyarı
- 21 yaygın sözleşmede kaynaklı "önemli rakamlar" (asgari ücret, son zam, fazla mesai zammı, hak düşürücü süre, ücretli mazeret izni…); ana sayfa arama sonuçlarında kısa önizleme; eskiyen rakamlar için uyarı
- Sözleşme kutularında sorumlu sendika (bağlantılı) ve sayfa altında uygulama sürümü ile veri güncelleme tarihi
- Aradığını bulamayan kullanıcı için "bize bildirin" bağlantısı (sorguyla önceden doldurulmuş GitHub issue, `search-gap` etiketi)
- Çevrimdışı kullanım: bir kez açılan site internet olmadan da çalışır ve telefona uygulama gibi eklenebilir (`sw.js`, `manifest.webmanifest`)
- Arama yalnızca seçili dildeki kayıtları döndürür (toplu sözleşmeler kaynağı gereği Almanca olduğundan her dilde görünür)
- Harici JavaScript paketi, derleme adımı veya kullanıcı verisi toplanması olmadan çalışma

## İçeriği düzenleme

Bir dildeki metni değiştirmek için `content/tr.json`, `content/hr.json`, `content/sr.json`, `content/bs.json`, `content/de.json` veya `content/en.json` dosyasını düzenleyin. Kartların başlıkları, açıklamaları, kaynak bağlantıları ve destek kuruluşlarının adları bu dosyalarda bulunur.
Maaş/vergi sayfasının çevirileri `content/pay-ui.json`, yıllık vergi dilimleri `content/income-tax-current.json` içindedir. Vergi oranları yıl ve yürürlük tarihine göre kontrol edilmelidir.
Şirket/KV örnekleri ve kaynak bağlantıları `content/employer-kv.json` dosyasındadır. Şirket adı KV'yi tek başına belirlemez; özel kapsam ve tarih notlarını okuyun.

## Kavram sözlüğü ve arama

Diller arası eşleştirme tek bir dosyadadır: `content/concepts.json`. Her kavramın (ör. `maternity`):

- `terms`: aramada eşleşen ifadeler, dil başına (`sh` = Hırvatça, Sırpça ve Boşnakça ortak),
- `labels`: 9 arayüz dilindeki kısa adı (KV konu başlıklarının çevirisi buradan üretilir),
- `display`: Almanca resmi karşılıklar (arama ipucu), `related`: ilişkili kavramlar.

Yeni bir terim eklemek için ilgili dilin listesine yazmanız yeterlidir. Eşleşme kuralları: 5+ harfli terimler sözcük başında eşleşir (Türkçe ekler, Almanca bileşik sözcükler), kısa terimler tam sözcük olarak; **en uzun eşleşme kazanır** ("Pflegefreistellung" bakım sektörünü, "godišnji odmor" molayı tetiklemez). Tarayıcı (`assets/semantic.js`) ve betikler aynı dosyayı okur.

**KV konu başlıkları:** `scripts/build-topic-map.mjs` katalogdaki ~1.500 konu başlığını kavramlara bağlar ve `content/topic-concepts.json` yazar (eşlenemeyenleri listeler). Otomatik eşleme yanlışsa `content/topic-overrides.json` içine elle düzeltme yazın.

**Önemli rakamlar:** `content/kv-facts.json` (rakamlar + kaynak URL'si) ve `content/kv-facts-ui.json` (tüm dillerde metinler). Sözleşme metni kopyalanmaz; yalnızca rakamlar ve kendi cümlelerimiz. Bir gönüllü kaynağı kontrol edince ilgili kayıtta `"reviewed": true` yapın; o zamana kadar sayfada "henüz kontrol edilmedi" notu görünür.

**Üretilen veri depoda tutulmaz.** `content/collective-agreements.json`, `content/search-index.json` ve `content/topic-concepts.json` her yayında GitHub Actions'ta yeniden üretilir ve yalnızca GitHub Pages'e yüklenir (`.gitignore`'da). Yerelde ilk kez ve sözlüğü veya içeriği değiştirdikten sonra:

```bash
scripts/build-data.sh                     # katalog yoksa yayındaki kopyayı indirir, indeks + konu haritasını kurar
scripts/build-data.sh --refresh           # kataloğu kollektivvertrag.at'ten yeniden çeker
node --test tests/*.test.mjs              # altın sorgular dahil tüm testler
```

`tests/golden-queries.json` gerçek kullanıcı sorgularından oluşan bir settir: her sorgu için bulunması gereken (`expect`) ve bulunmaması gereken (`forbid`) kavramlar yazılır. Sözlükte yapılan her değişiklik bu sete karşı denenir; gönüllülerden gelen "şunu aradım, bulamadım" bildirimleri buraya yeni satır olarak eklenir.

İki sayfada ortak metinler (gönüllü uyarısı, arama başlıkları, "sık arananlar" önerileri) `content/shared-ui.json` içindedir. Toplu sözleşmeler `search-index.json` içinde değil, doğrudan `content/collective-agreements.json` üzerinden aranır; rehber kartları da ayrıca puanlandığından indeks küçüktür (~55 KB). Arama yapay zekâ yanıtı üretmez; yalnızca ilgili kaynakları bulur.

### Terimleri gönüllülerle gözden geçirme

### Yeni dil eklemek

1. `python3 scripts/i18n-tool.py extract <kod> paket.json` (Basit Almanca gibi Almancadan türetilen bir dil için `--source de`) tüm çevrilecek metinleri tek pakete toplar: rehber (`content/en.json`), 7 dosyadaki arayüz metinleri ve arama terimleri.
2. Paket çevrilir (`guide`, `ui` aynı yapıda; `terms` yolu başına o dildeki arama sözcükleri listesi).
3. `python3 scripts/i18n-tool.py merge <kod> ceviri.json` metinleri doğru yerlere yazar (`--term-lang ""` terimleri atlar).
4. `assets/common.js` → `LANGUAGES`'a girdiyi ekleyin (ana dili konuşan biri kontrol edene kadar `unreviewed` notuyla), `sw.js` PRECACHE'e `content/<kod>.json`, `tests/languages.mjs` → `TERM_LANGUAGES`'a terim anahtarını; `tests/golden-queries.json`'a birkaç örnek arama.
5. `scripts/build-data.sh && node --test tests/*.test.mjs`.

Sağdan sola yazılan diller için girdiye `dir: "rtl"` ekleyin; stiller mantıksal özellikler (`padding-inline-start` gibi) kullandığı için sayfa kendiliğinden döner. Yeni CSS'te `left/right` yerine bunları kullanın. Arap alfabesinde arama, Arapça ve Farsça yazım farklarını tek biçime indirir (`foldArabic`, `assets/common.js` ve `scripts/build-search-index.py`).

Kontrol edilmemiş çevirilerde (`unreviewed`) sayfada kısa bir uyarı görünür; dil kontrol edilince alanı silin.

`python3 scripts/export-terminology.py` her dil için `docs/terminology-review/<dil>.md` dosyası üretir (Hırvatça, Sırpça ve Boşnakça tek dosyada). Dosyayı o dili konuşan bir gönüllüye verin; düzeltmeler `content/concepts.json`'a işlenir ve testler çalıştırılır.

### Kartların son kontrol tarihi

Kartın altında "Son kontrol: tarih" satırı gösterilir (12 aydan eskiyse uyarı rengiyle). Vergi kartı tarihi vergi verisinden otomatik alır. Diğer kartlar için içeriği kaynaktan kontrol ettikten sonra şunu çalıştırın:

```bash
python3 scripts/mark-reviewed.py family care     # belirli kartlar
python3 scripts/mark-reviewed.py --all           # hepsi
```

## Toplu sözleşme kataloğunu yenileme

`scripts/update-kv-catalog.py`, resmi Kollektivvertrag.at A–Z dizinini ve sözleşme sayfalarındaki konu başlıklarını alarak `content/collective-agreements.json` dosyasını yeniler. Python standart kütüphanesini kullanır:

```bash
python3 scripts/update-kv-catalog.py
```

Güncelleme kaynağı kodda ve oluşturulan JSON dosyasında belirtilir. A–Z dizininde kalmış ancak artık kaynakta bulunmayan gruplar `unavailableListings` içinde kaydedilir ve sayfada uyarı gösterilir. Okunamayan sayfalar `failures` alanında tutulur; o sözleşmelerin önceki kayıtları korunur ve sayfada uyarı gösterilir. Hata sayısı 10'u veya listenin %5'ini aşarsa betik başarısız olur (kaynak sayfa yapısı değişmiş olabilir).

Kaynak, konu başlıklarıyla birlikte konu kimliği veriyorsa betik bunları `topicIds` olarak kaydeder; sayfada her konu sözleşmenin ilgili bölümüne (`topic-id`) bağlanır. Kimlik yoksa konular sözleşmenin başına bağlanır.

GitHub Actions (`.github/workflows/update-and-deploy.yaml`) her pazartesi ve her `main` gönderiminde verileri yeniler, testleri çalıştırır ve **aynı işte** yeni verilerle yayınlar.

## Önemli rakamları güncel tutma

`content/kv-facts.json` her kayıtta `checkedAt` (son kontrol) ve her rakamda kaynak URL'si taşır. Son kontrol 6 aydan (183 gün) eskiyse ya da en yeni ücret/zam tarihi 13 aydan (395 gün) eskiyse sayfada "rakamlar eskimiş olabilir" uyarısı çıkar. Kontrol zamanı gelen kayıtları listelemek için:

```bash
node scripts/check-kv-facts.mjs            # GitHub Actions'ta uyarı olarak da görünür
node scripts/check-kv-facts.mjs --strict   # bayat kayıt varsa hata verir
```

Bir gönüllü rakamları kaynakla karşılaştırınca `checkedAt`'i günceller, `reviewed: true` ve `reviewedAt` yazar.

## Meslek adları

`content/job-aliases.json` meslek adlarını (dil anahtarları: de, tr, sh, ro, hu, sl, en, sq, pl, sk, bg, uk, ar, fa; Basit Almanca `de` terimlerini kullanır) sözleşme gruplarına (`groupId`) bağlar. Sorguda bu ifadelerden biri tam kelime olarak geçerse sözleşme en üste çıkar. Yalnızca o sektöre özgü kelimeler ekleyin; testler (`tests/search.test.mjs`) her `groupId`'nin katalogda var olduğunu ve örnek sorguları denetler.

## Yeni ücret tablosu uyarısı ve rakam önerileri

`.github/workflows/kv-updates.yaml` her pazartesi `node scripts/check-kv-updates.mjs` çalıştırır. `content/kv-facts.json`'daki her sözleşme için WKO'da bir sonraki yılın sayfası (…-2026 → …-2027) ya da kaydın isteğe bağlı `watch` listesindeki WKO sektör sayfasında daha yeni bir "gültig ab" tarihi varsa `kv-update` etiketli bir issue açar. Rakamlar otomatik değişmez; bir gönüllü kaynağa bakıp günceller.

Yeni bir sözleşme için rakam önermek: Issues → New issue → "Önemli rakamlar için sözleşme öner" formu.

## "Bulamadım" bildirimleri

Kullanıcılar aradığını bulamayınca `search-gap` issue formu açılır. Her ayın 1'inde `.github/workflows/search-gaps.yaml` açık bildirimleri toplar, `scripts/search-gaps.mjs` ile aramayı bugünkü sözlükle yeniden çalıştırır ve `search-gap-report` etiketli bir rapor issue'su açar. Elle:

```bash
gh issue list --label search-gap --state open --json number,title,body,url,createdAt > gaps.json
node scripts/search-gaps.mjs gaps.json
```

"Hâlâ bulunamıyor" satırları `content/concepts.json` veya `content/job-aliases.json`'a eklenecek terimlerdir. Raporlanan sorgu artık bulunuyorsa issue kapatılabilir.

## Statik konu sayfaları

Uygulama içeriği JavaScript ile yüklediği için arama motorları konuları göremez. Yayın iş akışı `node scripts/build-static-pages.mjs` ile `topics/<dil>/`, `guides/<dil>/`, `sitemap.xml` ve `robots.txt` üretir (`.gitignore`'da; depoya eklenmez). Yerelde denemek için `node scripts/build-static-pages.mjs --out /tmp/static`. Sayfa metinleri `content/static-pages-ui.json` dosyasındadır.

## Sürüm bilgisi

Her sürümde `content/app-info.json` (`version`, `released`) ve `CHANGELOG.md` birlikte güncellenir; test ikisinin aynı olduğunu denetler.

## Çevrimdışı kullanım

`sw.js` sayfaları, betikleri ve `content/` altındaki JSON'ları (~1,2 MB) önbelleğe alır. "Önce ağ" stratejisi kullanır: çevrimiçi kullanıcı her zaman güncel veriyi görür, ağ yoksa son kopya açılır. `assets/` veya `content/` altına yeni bir dosya eklerseniz `sw.js` içindeki `PRECACHE` listesine de ekleyin (`tests/offline.test.mjs` eksik dosyayı yakalar).

## Önizleme

JSON içeriklerini yerel sunucudan yüklemek için proje klasöründe şu komutu çalıştırın:

```bash
python3 -m http.server 8000
```

Tarayıcıda <http://localhost:8000> adresini açın. Sunucuyu durdurmak için terminalde `Ctrl+C` tuşlarına basın.

## Yayınlama

Site [GitHub Pages](https://kinefi.github.io/haklar) üzerinden yayınlanır. Depoda **Settings → Pages → Build and deployment → Source** olarak **GitHub Actions** seçilmelidir (yayını iş akışı yapar; "Deploy from a branch" seçiliyse iş akışının yayın adımı çalışmaz). Ana rehber `index.html`, toplu sözleşme kataloğu `collective-agreements.html` sayfasındadır; maaş/vergi bilgisi ana rehberdeki "Vergi" kartının içindedir.

## Bilgilendirme

Bu uygulama tamamen gönüllü olarak, çeşitli kaynaklardan derlenen bilgilerle hazırlanmıştır ve yasal sorumluluk üstlenmez. Bu sayfa genel bilgi verir; hukuki danışmanlık değildir. Katalogdaki başlıklar ve konu etiketleri, her sözleşmenin tüm haklarını özetlemez. Güncel ücretler ve özel koşullar için sözleşmenin tam metnini açın. Sözleşmeler ve kurallar değişebilir; güncel durum için işyeri temsilcinize, sendikanıza veya ilgili kaynağa danışın. RIS resmi mevzuatı yayımlar; mevzuatın Almanca olduğunu ve RIS'in hukuki danışmanlık vermediğini unutmayın.

## Açık kaynak

Bu proje Apache License 2.0 altında lisanslanmıştır.
