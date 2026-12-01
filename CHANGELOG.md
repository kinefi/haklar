# Changelog

Bu projedeki tüm önemli değişiklikler bu dosyada belgelenmektedir.
Format [Keep a Changelog](https://keepachangelog.com/tr/1.0.0/) standardını temel alır.

## [1.14.0] - 2026-12-01

### Changed
- **Kaynaklar yalnızca işçi tarafından:** önemli rakamların (52) ve şirket örneklerinin kaynakları WKO'dan sendikalara (PRO-GE, GPA, vida, GBH) ve ÖGB / kollektivvertrag.at'e taşındı. Rehberlerdeki WKO arama bağlantısı kaldırıldı. `tests/kv-updates.test.mjs` içeriklerde `wko.at` bağlantısı olmadığını denetler.
- **Otel ve konaklama zammı:** vida/ÖGB'nin açıkladığı ortalama +%3,02 (1.10.2026) değerine güncellendi.
- **Güncelleme uyarısı:** sözleşme kataloğundaki tarihe bakar (`checkedAt` sonrası güncellenen sözleşme için issue açar).

### Fixed
- **Arama:** meslek/şirket adı eşleşmesinin ağırlığı 12'den 20'ye çıkarıldı; "Salesianer Lohn" gibi sorgularda genel sözcük (Lohn) yanlış sözleşmeyi öne çıkarmasın. CI'daki kırmızı test buydu (fark 0,75 puandı).

### Removed
- Sendika kaynağında doğrulanamayan 8 rakam: Bauindustrie (haftalık saat, özel ödemeler, fazla mesai zammı, talep süresi, ihbar süresi, özel izin) ve Wäschereien saatlik asgari ücretleri.

## [1.13.0] - 2026-12-01

### Added
- **Arapça (ar) ve Farsça (fa):** rehber, arayüz, önemli rakamlar, şirket notları, statik sayfalar ve arama sözlüğü. Farsça, Afgan Dari konuşanların da rahat anlayacağı ortak bir dille yazıldı. Makine çevirisi; ana dili konuşan biri kontrol edene kadar uyarı notu görünür.
- **Sağdan sola düzen:** sayfa `dir="rtl"` ile döner (statik sayfalar dahil); stiller mantıksal CSS özelliklerine geçti.
- **Arap alfabesinde arama:** ي/ی, ك/ک, أ/إ/آ/ا, ة/ه yazım farkları ve Arap-Hint/Farsça rakamlar tek biçime indirilir; Farsçadaki yarım boşluk (ZWNJ) boşluk sayılır. 12 yeni altın sorgu (toplam 217).

### Changed
- KV bölüm bağlantıları artık sözleşme sayfasının başını açıyor: kollektivvertrag.at bölümleri kapalı açıyor ve `topic-id` ile bölüme gitmiyor. Bölüm adı bağlantı metninde kalıyor.

### Fixed
- Telefonda sözleşme bulucunun seçim kutuları kartın kenarından taşıyordu.

## [1.12.0] - 2026-11-30

### Added
- **6 yeni dil:** Arnavutça (sq), Lehçe (pl), Slovakça (sk), Bulgarca (bg), Ukraynaca (uk) ve Basit Almanca (Einfache Sprache, A2/B1). Rehber, arayüz, önemli rakamlar, şirket notları, statik sayfalar ve arama sözlüğü (kavramlar ve meslek adları) dahil. Çeviriler makine çevirisidir; ana dili konuşan biri kontrol edene kadar sayfada kısa bir uyarı görünür (`LANGUAGES[..].unreviewed`).
- `scripts/i18n-tool.py`: yeni dil için çeviri paketi çıkarır ve geri yazar.
- Yeni diller için 16 altın sorgu (toplam 205).

### Changed
- **Yeni görünüm:** lacivert ve amber renkler; "İH" yerine dilden bağımsız logo (konuşma balonunda §), uygulama simgesi dahil.
- Dil seçici düğme sırası yerine açılır liste (15 dil; telefonda sistem seçicisi).
- Dil listesi tek kaynaktan (`assets/common.js`): testler ve statik sayfa betiği oradan okur.

### Fixed
- Kiril alfabesiyle yapılan aramalar hiçbir şey bulmuyordu (sözcük ayırıcı yalnızca Latin harflerini tanıyordu); Ukraynaca kesme işareti sözcüğün parçası sayılıyor.
- Toplu sözleşmeler sayfasındaki üst başlık her dilde Türkçe görünüyordu; artık "Österreich · Kollektivvertrag".

## [1.11.1] - 2026-11-29

### Fixed
- Yeni yayından sonra sayfa bir süre eski sürümü ve eski verileri gösteriyordu: GitHub Pages dosyaları 10 dakika önbellekte tutturuyor. JSON verileri artık her açılışta sunucuya sorularak alınıyor (değişmediyse kısa 304 yanıtı); çevrimdışı kullanım aynı.

## [1.11.0] - 2026-11-29

### Changed
- **Üretilen veri artık depoda değil:** `content/collective-agreements.json`, `search-index.json` ve `topic-concepts.json` her yayında yeniden üretilir ve yalnızca GitHub Pages'e yüklenir; büyük, okunamayan diff'ler ve haftalık bot commit'leri kalktı. Depoya yalnızca vergi dilimleri yazılır. Yerelde test ya da sunucudan önce: `scripts/build-data.sh` (katalog yoksa yayındaki kopyayı indirir; `--refresh` kaynaktan çeker).
- **Yedek katalog:** iş akışı önce yayındaki kataloğu indirir; okunamayan sözleşme sayfalarında eski kayıtlar oradan korunur. Kaynak tümden çökerse site yayındaki katalogla yine yayımlanır, iş en sonda hata verir.
- Katalog dosyası küçültülmüş JSON olarak yazılır (512 KB → ~380 KB indirme).
- Statik sayfaların adres kökü artık `configure-pages` çıktısından gelir.
- Aylık arama boşluğu raporu verileri yayındaki siteden indirir.
- İş akışları: setup-python v7 (Python 3.12), configure-pages v6, upload-pages-artifact v5.

### Fixed
- **Bölüm bağlantıları:** kaynaktaki konu kimlikleri UUID (alan `id`); bağlantılar `topic-id=<uuid>` olarak açılır (test eklendi).
- Eşlenmemiş 6 konu başlığı (Regelungen/Sonderregelungen im Arbeitsverhältnis, Sanitäter, Lizenzverlust, gazeteci telif hakları) `topic-overrides.json` ile eşlendi; kapsama %100.

## [1.10.1] - 2026-11-29

### Fixed
- **Yayın:** "No artifacts named github-pages" hatası. Güncelleme/derleme ve yayın artık iki ayrı iş (`update-and-build` → `deploy`, `needs` ile), actions/deploy-pages'in önerdiği yapı. Yayın işi yalnızca `pages`, `id-token` ve `actions: read` yetkisine sahip.

### Changed
- **Bölüm derin bağlantıları:** katalog betiği artık 573/585 sözleşmede bölüm kimliklerini buluyor. Kimlik tam metin bölümü biçimindeyse ("873642_20260101") bağlantı `volltext?anchor=…&doc-set-id=…` sayfasına, değilse `topic-id` parametresine gider; uygulama ve statik sayfalar aynı kuralı kullanır. Betik hangi alanın kullanıldığını ve örnek kimlikleri günlüğe yazar.

## [1.10.0] - 2026-11-29

### Added
- **Yeni ücret tablosu uyarısı** (`scripts/check-kv-updates.mjs`, `.github/workflows/kv-updates.yaml`, her pazartesi): önemli rakamları olan her sözleşme için WKO'da bir sonraki yılın ücret sayfası ya da (isteğe bağlı `watch` adresinde) daha yeni "gültig ab" tarihli tablo varsa `kv-update` etiketli issue açar. Rakamları değiştirmez.
- **Rakam ekleme formu** (`.github/ISSUE_TEMPLATE/kv-facts-request.yml`): sözleşme adı ve kaynak bağlantısıyla önemli rakam önerisi.
- **Önemli rakamlar 17 → 21 sözleşme:** Caritas (karitative Arbeitgeber*innen), Diakonie (orta güven: tablo PDF'ten okundu), metal sanayi memurları (1.11.2026 tablosu), Nahrungs- und Genussmittelindustrie memurları (2026 turu henüz yok).
- **Şirket örnekleri:** BILLA (REWE), SPAR/INTERSPAR/Maximarkt → Handelsangestellte; Österreichische Post → Post KV. Kaynak: şirketlerin iş ilanları.
- Meslek/işveren adları: Caritas, Diakonie, Ordensspitäler (Barmherzige Brüder, Elisabethinen…), BILLA, SPAR, metal sanayi memurları.

### Changed
- **Yayın:** artık yalnızca site dosyaları `_site` klasöründe toplanıp yükleniyor (önceden depo kökü); `upload-pages-artifact` v4.
- KV kataloğu betiği, bölüm kimliği bulunamazsa konu nesnelerinin alanlarını iş günlüğüne yazar (bölüm derin bağlantıları için).

### Notes
- Ordensspitäler Österreich ücret tablosuna (1.3.2026) açık bir kaynaktan ulaşılamadı; yalnızca arama terimleri eklendi.

## [1.9.1] - 2026-11-29

### Added
- **17. sözleşme: industrielle Wäschereien, Chemischputzereien und Färbereien** (işçiler, Vorarlberg hariç): 1.7.2026 ücretleri (Grup V 11,42 €/s, Grup III 11,75 €/s; 11,55 € altındakiler 31.12.2026'ya kadar yükseltilecek), zam %2,5.
- **Şirket örneği: SALESIANER MIETTEX** (Graz dahil): şirketin kendi raporuna göre çamaşırhane çalışanları bu sözleşmeye, şoförler Güterbeförderung sözleşmesine tabi.
- **Çamaşırhane ve kuru temizleme meslek adları** 7 dilde ("çamaşırhane işçisi", "radnica u praonici", "mosodai dolgozó", "laundry worker", "kuru temizleme"…). Önceden "Salesianer" ya da "çamaşırhane" aramaları sonuç vermiyordu.

## [1.9.0] - 2026-11-29

### Added
- **Önemli rakamlar 5 → 16 sözleşme** (en yaygın sözleşmeler): temizlik (Denkmal-, Fassaden-, Gebäudereiniger), geçici iş/kiralık işçi (Arbeitskräfteüberlassung, § 10 AÜG notuyla), güvenlik (Bewachungsgewerbe), metal işleri zanaat (Metallgewerbe), ticaret işçileri (Handelsarbeiter), IT, Gewerbe/Handwerk memurları, metal sanayi, elektrik/elektronik sanayi, nakliye-depo (Spedition), kuaförler. Hepsi WKO/sendika kaynaklı, kontrol tarihi 28–29.11.2026.
- **Sözleşme kutularında sorumlu sendika** (GPA, PRO-GE, vida, GBH, younion, GÖD, GPF; sendika sitesine bağlantılı): katalog kartlarında ve ana sayfa sonuçlarında; sendika adıyla da arama yapılabilir.
- **Sürüm ve veri tarihi** her sayfanın altında: "Sürüm 1.9.0 (29.11.2026) · Sözleşme verileri güncellendi: …" (`content/app-info.json`).
- **Meslek adları 10 → 25 sözleşme grubu, ~715 ifade:** kiralık işçi, güvenlik, metal zanaat, kuaför, kozmetik/pedikür/masaj, fırıncı, pastacı, nakliye-depo, Post, tarım (mevsimlik işçi), orman, bahçıvan, boyacı, marangoz, çatıcı. Bir ifade birden çok gruba bağlanabilir (`alsoGroups`), ör. "depo işçisi" hem Spedition hem Handelsarbeiter.
- **"Bulamadım" bildirimlerinin aylık raporu:** bildirimler artık bir issue formu (`.github/ISSUE_TEMPLATE/search-gap.yml`) ile geliyor; `scripts/search-gaps.mjs` aynı sorguları gruplar, aramayı bugünkü sözlükle yeniden çalıştırır ve "hâlâ bulunamıyor / zayıf / artık bulunuyor" diye ayırır. `search-gaps.yaml` iş akışı her ayın 1'inde raporu issue olarak açar.
- **Arama motorları için statik sayfalar:** yayın sırasında 9 dilde konu sayfaları (ör. `topics/tr/termination.html` — o konuyu düzenleyen sözleşmeler ve Almanca bölüm başlıkları), rehber kartlarının statik kopyaları (`guides/<dil>/`), `sitemap.xml` ve `robots.txt` üretilir (`scripts/build-static-pages.mjs`, ~500 sayfa; hreflang ve canonical bağlantılı). Depoya eklenmez.
- Uygulama adresi `?lang=tr` gibi bir dil parametresini kabul eder (statik sayfalardan gelen bağlantılar doğru dilde açılır).
- Testler 37 → 46.

### Changed
- Kısa ve başka dillerde yaygın kelimelerle çakışan meslek ifadeleri ("pek", "kombi", "Security") kaldırıldı; en az 3 harf kuralı testle denetleniyor.

### Notes
- Handelsangestellte 2027 ücret turu henüz sonuçlanmadı (28.11. itibarıyla 4. tur 30.11.'de); rakamlar 2026 tablosunu gösteriyor.
- Yeni rakamlar ve meslek adları henüz gönüllü kontrolünden geçmedi (`reviewed: false`). Metal sanayi zam oranı tablodan hesaplandı (orta güven).

## [1.8.0] - 2026-11-28

### Added
- **Meslek adıyla arama** (`content/job-aliases.json`): 10 sözleşme grubu için 7 dilde ~300 meslek ifadesi. "kamyon şoförü", "vozač kamiona", "temizlikçi", "hasta bakıcı", "garson", "kasiyer", "inşaat işçisi", "cleaner" gibi sorgular ana sayfada ve katalogda ilgili sözleşmeyi ilk sıraya getirir. Önceden "Lkw Fahrer Lohn" ilk sırada taksi ve asgari ücret tarifelerini gösteriyordu.
- **"Sözleşmemi nasıl bulurum?" rehberi** (sihirbazın altında, 9 dilde): Dienstzettel'e bakma, meslek değil işverenin meslek örgütünün belirleyici olduğu, WKO Firmen A-Z'de işvereni arama, AK/sendika/işyeri temsilcisi.
- **"Bulamadım" bildirimi:** iki sayfadaki aramaların altında sorguyla önceden doldurulmuş GitHub issue bağlantısı (`search-gap` etiketi) — sözlük boşlukları gerçek sorgulardan toplanabilir.
- **Ana sayfa sonuçlarında önemli rakamlar önizlemesi** (en düşük ücret, son zam, hak düşürücü süre) ve kataloga bağlantı.
- **Önemli rakamlar 3 → 5 sözleşme:** Güterbeförderungsgewerbe (işçiler) ve Sozialwirtschaft Österreich (SWÖ).
- **Eskime uyarısı:** son kontrol 6 aydan veya en yeni ücret tarihi 13 aydan eskiyse 9 dilde uyarı; `scripts/check-kv-facts.mjs` kontrol zamanı gelen kayıtları listeler (CI'da uyarı olarak).
- **Çevrimdışı kullanım (PWA):** service worker, web manifest ve simge; site bir kez açıldıktan sonra internet olmadan çalışır ve ana ekrana eklenebilir. Eksik `favicon.ico` 404'ü giderildi.
- Testler 29 → 37 (meslek adları, eskime, çevrimdışı önbellek listesi, bildirim bağlantısı ve 9 dilde metinler).

### Fixed
- Ana sayfa aramasında aynı sözleşmenin işçi ve memur varyantları birleştirilirken yalnızca ilkinin çalışan türü kalıyordu; bu yüzden ör. Güterbeförderung için işçi rakamları gösterilmiyordu.
- README: GitHub Pages kaynağı "GitHub Actions" olmalı (eski metin "main dalı / root" diyordu).

### Notes
- Gebäudereinigung 2026 ücret tablosuna resmi kaynakta ulaşılamadı (yalnızca 2025); bu yüzden temizlik sözleşmesine rakam eklenmedi.
- Yeni rakamlar ve meslek adları (özellikle ro/hu/sl) henüz gönüllü kontrolünden geçmedi.

## [1.7.0] - 2026-11-28

### Fixed
- **Yayın bir hafta geride kalıyordu:** yayın işi, veri güncellemesinden önceki commit'i yayınlıyordu (bot commit'i `[skip ci]` taşıdığı için yeni veri ancak bir sonraki çalışmada çıkıyordu). Güncelleme, test ve yayın artık tek işte.
- KV betiği tek bir sayfa okunamadığında tüm yayını durduruyordu; artık önceki kayıtları korur, yalnızca çok sayıda hatada başarısız olur.
- Yanlış eşleşmeler: "Leiharbeit" → evden çalışma, "Mobbing" → iş kazası, "Pflegefreistellung" → bakım sektörü, "asgari ücret" → yıllık izin/hastalık, "yarı zamanlı" → emeklilik, "Urlaubsgeld" → yıllık izin vb. Nedenleri: çok sözcüklü terimlerde ön ek eşleşmesi ve en uzun eşleşme kuralının olmaması.
- `node --test tests/` Node 22'de dosya bulamıyordu → `node --test tests/*.test.mjs`.

### Changed
- **Sözlük 30 → 62 kavram, ~3.300 terim.** Geniş kavramlar bölündü (fazla mesai, gece/vardiya, pazar/tatil çalışması, mola, yarı zamanlı, nöbet; ücret ↔ ücret grubu/kademe; yıllık izin ↔ resmi tatil ↔ ücretli mazeret izni ↔ yakın bakımı izni). Yeni: taşeron/kiralık işçilik, mini iş, sigortasız/kayıt dışı çalışma, sahte serbest çalışma, all-in sözleşme, bahşiş, rekabet yasağı/eğitim masrafı, çalışma belgesi, oturum/çalışma izni, mobbing/taciz, hak düşürücü süreler, çıraklık, yemek/konaklama, akord, toplu sözleşme zammı/grev, kısa çalışma/kötü hava, disiplin/sorumluluk, iş mahkemesi, sabbatical, sözleşme kapsamı; sektörler: tarım/ormancılık, güvenlik.
- **KV konu başlıkları kavramlara bağlandı** (`content/topic-concepts.json`, %99,8 kapsam). Başlıkların çevirisi kavram adlarından gelir: Türkçede 380 çevrilmemiş başlık → 6. Eski kısmi çeviri haritası (`catalog-ui.json → topics`) kaldırıldı.
- **"RAG" adı bırakıldı:** `rag-index.json` → `search-index.json`, `build-rag-index.py` → `build-search-index.py`, `rag-retriever.js` → `search-retriever.js`, `window.haklarRAG` → `window.haklarSearch`. Arama yanıt üretmez, yalnızca kaynak bulur.
- Arama indeksi 247 KB → 55 KB (aramada zaten kullanılmayan rehber kartları çıkarıldı); kullanılmayan embedding kodu ve içe aktarmalar silindi.
- Katalog araması yazarken 120 ms bekler; kavram eşleşmeleri önbelleğe alınır.

### Added
- **Önemli rakamlar (pilot: Hotel- und Gastgewerbe, Handelsangestellte, Bau Arbeiter):** en düşük ve örnek asgari ücret, son zam, haftalık süre, 13./14. maaş, fazla mesai zammı, hak düşürücü süre, ihbar süresi, ücretli mazeret izni. Rakamlar 9 dilde biçimlenir; ayrıntı Almanca/İngilizce, her biri kaynak bağlantılı. Gönüllü kontrolü yapılana kadar "henüz kontrol edilmedi" notu gösterilir.
- **Hak düşürücü süre uyarısı:** konularında "Verfall" geçen sözleşmelerde 9 dilde kısa uyarı.
- **Konuya özel bağlantılar:** kaynak konu kimliği verirse (`topicIds`) her konu sözleşmenin ilgili bölümüne bağlanır.
- Sihirbaza tarım/ormancılık ve güvenlik sektörleri.
- Altın sorgu seti (`tests/golden-queries.json`, ~190 sorgu, `expect`/`forbid`), sözlük ve konu haritası testleri, önemli rakamlar testleri (29 test).
- Gönüllü gözden geçirme dosyalarında kavramların ekrandaki adları.

### Notes
- `topicIds` alan adı (`id`) kaynakta doğrulanmadı; ilk CI çalışmasından sonra `collective-agreements.json` içinde `topicIds` görünüyorsa ve bir bağlantı doğru bölümü açıyorsa özellik etkindir.
- Önemli rakamlar 28.11.2026'da WKO ve GPA kaynaklarından derlendi; Handel 2027 zammı henüz belirlenmemişti (müzakereler sürüyor).

## [1.6.0] - 2026-11-23

### Added
- **"Hangi sözleşme benim için geçerli?" sihirbazı** (Toplu sözleşmeler sayfası): sektör, işçi/memur-hizmetli (Arbeiter/Angestellte) ve eyalet seçimine göre liste süzülür ve sıralanır; her kayıtta neden eşleştiği yazılır. Seçimler URL'e yazılır (`?sector=&type=&region=&q=`), paylaşılabilir.
- **Ana sayfa aramasından KV'ye geçiş:** arama sonuçlarında bulunan sözleşmeler için konu başlıkları (★ ile işaretli eşleşen konu) ve katalog sayfasına bağlantı.
- **Sözlük 22 → 30 kavram:** evden çalışma, zamlar/ödenekler, işsizlik, emeklilik, ayrımcılık/eşit muamele, ödenmeyen maaş/zamanaşımı/iflas, eğitim, zanaat sektörü; günlük Türkçe ifadeler; sektör terimleri genişletildi (temizlik, metal/elektro, taşıma/otobüs, hastane/bakım).
- Testler: sektör kapsamı ve yeni kavramlar (14 test).

### Notes
- Konuya özel (derin) bağlantı eklenmedi: kollektivvertrag.at `topic-id` eşlemesi doğrulanamadı. Yerine eşleşen konu ★ ile vurgulanır.
- Sözleşme metinleri hâlâ alınmıyor (ÖGB telif şartı); yalnızca katalog üst verisi kullanılır.
- Veriler (`collective-agreements.json`, `income-tax-current.json`) 22.11.2026 CI çıktısıyla güncel.

## [1.5.0] - 2026-11-22

### Added
- **Kavram sözlüğü (`content/concepts.json`):** 22 kavram, 9 dilde terimler ("annelik" → Mutterschutz, Wochengeld, Karenz). Arama kutusunun altında tıklanabilir Almanca karşılık ipuçları gösterilir.
- Sayfa altına "gönüllü çalışma / yasal sorumluluk yok" uyarısı (`content/shared-ui.json`, 9 dil).
- Node ile çalışan arama testleri (`tests/search.test.mjs`).

- **Sık arananlar:** arama kutusu boşken tıklanabilir öneriler (9 dilde, `shared-ui.json`).
- **Kartlarda "son kontrol" tarihi** (`content/card-meta.json`, `scripts/mark-reviewed.py`); 12 aydan eskiyse uyarı. Vergi kartı tarihi veriden alır.
- **Terim gözden geçirme dosyaları** (`scripts/export-terminology.py` → `docs/terminology-review/`) ve sözlük/öneri/kart-meta doğrulama testleri.

### Changed
- **Arama indeksi 1,2 MB → 240 KB:** toplu sözleşmeler artık `rag-index.json`'a kopyalanmıyor, doğrudan `collective-agreements.json` aranıyor; dosyalar arama kutusuna odaklanınca önceden yükleniyor. İndeks betiği sadeleştirildi (kullanılmayan tam metin tarayıcısı çıkarıldı). CI'a test adımı eklendi.
- **Arama dil filtresi:** `lang` seçeneği daha önce yok sayılıyordu ve her dilin kayıtları dönüyordu; artık yalnızca seçili dil (ve kaynağı Almanca olan KV kayıtları, "DE" rozetiyle) döner. Aynı sözleşme tek kez listelenir, arama 150 ms gecikmeli ve eski isteklere karşı korumalıdır.
- Eşleştirme sıkılaştırıldı: kısa terimler ("it", "13", "ber") artık her yerde eşleşmez.
- Yeniden düzenleme: `common.js` (diller, normalize, JSON önbelleği, dil düğmeleri), `tax-section.js`; `helpLinks` artık `{label, url}` nesneleridir; RAG indeksi sözlüğü `concepts.json`'dan okur.

### Fixed
- Vergi tablosunda başlıklar ve iki bağlantı "undefined" görünüyordu (var olmayan çeviri anahtarları).
- KV konu etiketlerinde "Urlaubsgeld ve Weihnachtsgeld" yanlışlıkla "Yıllık izin" olarak çevriliyordu; Kündigung/Karenz/Abfertigung gibi etiketler eklendi.
- `kv_fulltext` kayıtlarının tamamı aynı yer tutucu metindi (585 kopya); `--fetch-sections` ve tarayıcı kodu kaldırıldı.
- KV sonuç kartlarının stili yoktu.

### Removed
- GLB (Gewerkschaftlicher Linksblock) tüm içeriklerden, altbilgiden ve README'den kaldırıldı.
- Kullanılmayan `assets/pay.js`, `assets/tax-widget.js`, `assets/language.js`.

## [1.4.0] - 2026-11-17

### Added (Eklenenler)
- **Çok Dilli Semantik ve Kavramsal Arama (`assets/semantic.js`):**
  - Harici sunucu veya derleme adımı gerektirmeden tarayıcıda çalışan kavramsal genişletme (*concept expansion*) ve Levenshtein yazım hatası toleranslı arama motoru eklendi.
  - Türkçe, Almanca, İngilizce, Hırvatça, Sırpça, Boşnakça, Romence, Macarca ve Slovence dilleri arasında çapraz terim eşleştirmesi sağlandı (ör. *"kovulma"* → *"Kündigung"*, *"ikramiye"* → *"Sonderzahlungen"*, *"vergi dilimi"* → *"Vergi ve maaş pusulası"*).
- **Ana Sayfa Konu Arama Çubuğu (`index.html`, `assets/app.js`, `assets/styles.css`):**
  - İşçi hakları rehberine anlık kart filtreleme, eşleşme sayacı ve 1–2 sonuç kaldığında kartları otomatik açma özelliği eklendi.
- **Yeni Hak Kartları (9 Dilin Tamamında):**
  - **Bonus, 13. ve 14. Maaş (`sonderzahlungen`):** *Urlaubsgeld* ve *Weihnachtsgeld* hakları, kıstelyevm (*Aliquotierung*) ve *Jahressechstel* vergi avantajı bilgileri eklendi.
  - **Kıdem Tazminatı ve Vorsorgekasse (`vorsorge`):** *Abfertigung Neu* kapsamında işverenin ödediği %1,53 katkı payı, kendi isteğiyle ayrılmada birikimin korunması ve 36 ay çekim şartları eklendi.
  - **İşten Çıkarılma ve Fesih (`termination`):** *Kündigung*, *Entlassung*, anlaşmalı fesih (*einvernehmliche Lösung*) uyarıları, kısa itiraz süreleri ve AMS bildirimi adımları eklendi.
- **Kart İkonları (`content/card-icons.json`):** `sonderzahlungen` (🎁), `vorsorge` (🏦) ve `termination` (🚪) kartları için ortak simgeler eklendi.

### Changed (Değiştirilenler)
- **Vergi Dilimleri Ana Sayfaya Taşındı (`index.html`, `assets/app.js`, `assets/styles.css`):**
  - Ayrı *Maaş ve Vergi* sayfası (`lohn-steuer.html`, `assets/pay.js`) kaldırılarak navigasyon iki ana bölüme (*İş Haklarım* ve *Toplu sözleşmeler*) sadeleştirildi.
  - 2026 gelir vergisi dilimleri tablosu (`content/income-tax-2026.json`, `content/pay-ui.json`) ile BMF Brüt-Net / AK vergi hesaplayıcı bağlantıları doğrudan ana sayfadaki **Vergi ve maaş pusulası (`tax`)** kartının içine gömüldü.
- **Toplu Sözleşme Kataloğu Araması (`collective-agreements.html`, `assets/catalog.js`):** Mevcut alt dize (*substring*) araması semantik puanlama ve sıralama motoruyla güçlendirildi.

### Removed (Kaldırılanlar)
- `lohn-steuer.html` ve `assets/pay.js` dosyaları (içerikleri ana sayfadaki `tax` kartına birleştirildiği için) kaldırıldı.

---

## [1.3.0] - 2026-11-13

### Added (Eklenenler)
- **Şirket / KV Örnekleri (`content/employer-kv.json`, `collective-agreements.html`, `assets/catalog.js`):**
  - Büyük şirketlerin (ams OSRAM, AVL, MAGNA Powertrain, ANDRITZ AG) ilgili toplu sözleşme başlıkları altında kaynak bağlantılı örnekleri ve kapsam notları eklendi (`Add company examples`).
  - Toplu sözleşmeler sayfasına bölüm kısayolları (*Sık arananlar*, *KV ara*) eklendi.

---

## [1.2.0] - 2026-11-13

### Added (Eklenenler)
- **Ek Dil Desteği (`content/ro.json`, `content/hu.json`, `content/sl.json`, `assets/app.js`, `assets/catalog.js`, `assets/pay.js`):**
  - Mevcut dillere ek olarak Romence (`RO`), Macarca (`HU`) ve Slovence (`SL`) dil dosyaları ve arayüz çevirileri eklenerek toplam dil desteği 9'a çıkarıldı (`Add additional languages` · `05ff236`).

---

## [1.1.0] - 2026-11-13

### Added (Eklenenler)
- **Maaş ve Vergi Sayfası (`lohn-steuer.html`, `assets/pay.js`, `content/pay-ui.json`, `content/income-tax-2026.json`):**
  - RIS Einkommensteuergesetz §33 tabanlı 2026 gelir vergisi dilimleri tablosu, KV ücret baremi yönergeleri ve BMF/AK hesaplayıcı bağlantıları eklendi (`Add tax and salary page` · `2be206a`).

---

## [1.0.0] - 2026-11-13

### Added (Eklenenler)
- **Çok Dilli İşçi Hakları Rehberi ve KV Kataloğu (`index.html`, `collective-agreements.html`, `assets/app.js`, `assets/catalog.js`, `assets/language.js`, `assets/styles.css`, `scripts/update-kv-catalog.py`):**
  - Türkçe, Hırvatça, Sırpça, Boşnakça, Almanca ve İngilizce dillerinde temel çalışma hakları kartları ve ortak kart ikonları (`content/card-icons.json`) oluşturuldu (`Add multilingual workers right guide and KV catalog` · `8a06991`).
  - `kollektivvertrag.at` A–Z dizininden toplu sözleşme varyantlarını çeken Python güncelleme betiği ve aranabilir katalog sayfası eklendi.
  - Proje deposu, Apache 2.0 lisansı ve temel yapı başlatıldı (`Initial commit` · `e81168a`).
