# Nerede Buluşuruz?

![CI](https://github.com/sayhakilic61/nerede-bulusuruz/actions/workflows/ci.yml/badge.svg)
![Lisans](https://img.shields.io/badge/Lisans-T%C3%BCm%20Haklar%C4%B1%20Sakl%C4%B1-8A2BE2)

Deprem oldu, telefonlar sustu. Anne bir yakada, çocuk öbür yakada okulda. Kim kimi alacak, nerede buluşacaksınız, köprü kapanırsa ne olacak? Bu araç planı yazar; sonra **köprüyü kapatır, birini eksiltir ve planın nerede koptuğunu gösterir.** Sonunda herkese cebinde taşıyacağı bir kart verir.

**Dene:** https://sayhakilic61.github.io/nerede-bulusuruz/

> **EN:** A family reunion plan for when an earthquake takes the phones down. It assigns who collects whom and where to meet, using only rules a person can follow from what they can see on the spot. Then it stress-tests the plan (bridge closed, any one adult missing), names everyone who would be left uncollected, tests which extra helper closes most gaps, and prints a pocket card per person. Zero dependencies, works offline, nothing leaves the device.

![Köprü kapanınca okuldaki çocuğa ve evdeki dedeye gelen yok](docs/ekran.png)

## Ne çözer?

| Dert | Araçta |
|---|---|
| "Parkta buluşuruz" deniyor, çocuğu kimin alacağı konuşulmuyor | Her kişi ve zaman dilimi için tek bir sorumlu yazar |
| Plan gece evdeyken işliyor, salı öğlen işlemiyor | Gece, hafta içi ve hafta sonu ayrı ayrı denenir |
| Köprü kapanırsa ne olacağı bilinmiyor | Her yaka için ayrı buluşma noktası; açıkta kalan adıyla yazılır |
| Planın kaç kişiye bağlı olduğu belli değil | Her çocuk ve yaşlı için "gelen kalmaması için en az kaç kişi eksilmeli" tablosu |
| "Komşuya da söylesek mi?" | Kimi, nereye eklemenin en çok açığı kapattığını bulur |
| Telefonun şarjı bitiyor | Yazdırılabilir kart, internetsiz açılan sayfa |

## Nasıl çalışır?

```mermaid
flowchart TD
    A[Kişiler, yerler, geçiş] --> B[Görev dağılımı<br/>bütün eşleşmeler ve alma sıraları denenir]
    B --> C[Buluşma noktası seçimi<br/>haftanın saatleriyle ağırlıklı en kısa süre]
    C --> D[Benzetim<br/>3 zaman dilimi × köprü × bir eksik yetişkin]
    D --> E[Açık listesi]
    E --> F[Her yere hayalî bir yardımcı koy, yeniden dene]
    C --> G[Kişiye özel kart]
```

- **Kurallar haberleşme istemez.** Çocuğu önce yanındaki, yoksa aynı yakadaki yetişkin alır; karşıdan yalnızca o yakada kimse yoksa gelinir. Köprüye gelen kapalı görürse kendi yakasındaki noktaya döner.
- **Bekleme süresi kişiye özeldir.** Beklenen varışın 1,25 katı (15 dakikaya yuvarlanır) geçince noktadaki en hızlı yetişkin geri gider.
- **Hesaptaki varsayımlar:** toparlanma 15 dk, kapıda teslim alma 10 dk, birlikte yürüyenler en yavaşın hızında, yol kuş uçuşunun 1,4 katı (değiştirilebilir).
- **Dayanıklılık:** yetişkinlerin bütün alt kümeleri (en çok 2⁷) tek tek eksiltilir, plan hangi en küçük sayıda çöküyorsa o yazılır.
- **Testler:** görev dağılımı 150 rastgele ailede bağımsız bir kaba kuvvet çözümüyle aynı süreyi verir. 200 ailede bütün durumlar yürütülür: kimse kapalı köprüyü geçmez, çocuk yalnız yürümez, kimse kaybolmaz.

## Neye dayanıyor?

- AFAD, depremden sonra ilk 6 saat araç kullanılmamasını, toplanma alanına yürünmesini, arama yerine SMS ve internet tabanlı uygulamaları öneriyor ([TRT Haber](https://www.trthaber.com/haber/turkiye/afad-deprem-sonrasi-yapilmasi-gerekenleri-paylasti-560920.html)). Süreler bu yüzden yürüyüşle hesaplanır.
- İPKB'nin [eğitim kurumları rehberi](https://www.ipkb.gov.tr/wp-content/uploads/2023/03/EGITIM-KURUMLARI-ICIN-AFET-ACIL-DURUM-YONETIMI-PLANLAMA-REHBERI.pdf), öğrencinin yalnızca velisine ya da irtibat formunda adı yazan kişiye kimlikle teslim edilmesini, formda okula yürüme mesafesinde bir iki kişi bulunmasını öneriyor.
- ODTÜ'nün [aile hazırlık metni](https://travmayaduyarliokul.metu.edu.tr/wp-content/uploads/2024/11/Deprem-Olmadan-once-Ailemizde-Ne-Gibi-Hazirliklar-Yapmaliyiz.pdf), buluşma planının haftanın gününe ve saatine göre yapılmasını öneriyor.
- Toplanma alanın: [e-Devlet sorgulama](https://www.turkiye.gov.tr/afet-ve-acil-durum-yonetimi-acil-toplanma-alani-sorgulama).

## Sınırlar

- **Afet uyarısı ya da kurtarma aracı değildir; 112'nin, AFAD'ın ve yetkililerin yerine geçmez.** Hangi binanın ya da yolun ayakta kalacağını bilmez. Kişisel bir projedir, hiçbir kurumla bağlantısı yoktur.
- Süreler kabaca tahmindir: harita sokakları bilmez, uzaklığı kuş uçuşundan hesaplar. Planı bir kez birlikte yürüyerek deneyin.
- Tek bir geçiş tanımlanır ve o geçiş haritayı dikey olarak ikiye böler. İki köprülü ya da üç parçalı şehirlerde en kritik olanı seç; öbür yolları hesaba katmaz.
- Açık listesi tek bir eksik yetişkini dener; birden çok kişinin eksilmesi dayanıklılık tablosunda ve "Bir kişi daha" seçeneğiyle görülür. Yaralı biri çocukla birlikteyse ne olacağı hesaplanmaz. Önerilen yardımcının da gelemeyebileceği açık listesinde yazar.
- Yolda geçen saatler (servis, metro) ayrı bir dilim değildir; her dilimde kişi tek bir yerdedir.
- En fazla 8 kişi, 14 yer. Geri al listesi sayfa yenilenince sıfırlanır, plan kalır. Tarayıcı verisi silinirse plan da gider: dosya olarak indir.
- Yazı boyu ve ekran okuyucu etiketleri düşünüldü, ancak engelli kullanıcılarla denenmedi.

## Güvenlik

Ağ bağlantısı CSP ile kapalıdır (`connect-src 'none'`); çevrimdışı kopya yalnızca sayfanın kendi dosyalarını saklar. Plan yalnızca bu tarayıcıda durur. Metinler `textContent` ile basılır, açılan dosya doğrulanıp yeniden kurulur. Kart kaybolabilir: okulun adını ya da adresini yazma, "Okul" ve "Ev" yeter.

## Çalıştırma

`index.html` dosyasını aç. Testler: `node --test tests/*.test.js` (Node.js 20+).

## Lisans

**Tüm Hakları Saklıdır.** Kod yalnızca görüntüleme ve inceleme içindir; yazılı izin olmadan kopyalanamaz, değiştirilemez, dağıtılamaz veya başka projelerde kullanılamaz. Ayrıntılar ve FSEK uyarısı: [LICENSE](LICENSE). Canlı sayfayı kullanmak serbesttir.
