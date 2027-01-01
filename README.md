# Nerede Buluşuruz?

![CI](https://github.com/sayhakilic61/nerede-bulusuruz/actions/workflows/ci.yml/badge.svg)
![Lisans](https://img.shields.io/badge/Lisans-T%C3%BCm%20Haklar%C4%B1%20Sakl%C4%B1-8A2BE2)

Deprem oldu, telefonlar sustu. Anne bir yakada, çocuk öbür yakada okulda. Kim kimi alacak, nerede buluşacaksınız, köprü kapanırsa ne olacak? Bu araç planı yazar; sonra **köprüyü kapatır, birini eksiltir ve planın nerede koptuğunu gösterir.** Sonunda herkese cebinde taşıyacağı bir kart verir.

**Dene:** https://sayhakilic61.github.io/nerede-bulusuruz/

🌍 **[Read this page in English](#english)**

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

---

## English

**Where do we meet?**

The earthquake is over, the phones are dead. One parent is on this side of the water, the child is at school on the other. Who collects whom, where do you meet, and what if the bridge is closed? This tool writes the plan, then **closes the bridge, takes people away and shows where the plan breaks.** In the end everybody gets a card for their pocket. The page itself is in Turkish.

### What it solves

| Problem | In the tool |
|---|---|
| "We meet at the park", but nobody said who collects the child | One responsible person for every dependant, at every time of the week |
| The plan works at night and fails on a Tuesday noon | Nights, weekdays and weekends are tested one by one |
| Nobody knows what a closed bridge means | A meeting point on each side; whoever is left out is named |
| The plan hangs on one person | For each child or elder: how many adults must be missing before nobody comes |
| "Should we ask the neighbour too?" | Tries an extra helper at every place and picks the one that closes most gaps |
| The battery dies | Printable cards, and a page that opens offline |

### How it works

- **No rule needs a phone.** A child is taken by the adult next to them, else by one on the same side; somebody crosses only if that side has nobody. Whoever finds the bridge closed goes back to the point on their own side.
- **Assumptions:** 15 minutes to get ready, 10 minutes to hand over a child, a group walks as fast as its slowest member, streets are 1.4 times the straight line (adjustable).
- **Tests:** on 150 random families the assignment is as fast as an independent brute-force search. On 200 families every case is simulated: nobody crosses a closed bridge, no child walks alone, nobody disappears.

### Limits

- **It is not a warning or rescue service and does not replace 112, AFAD or the authorities.** It cannot know which building or road will stand. It is a personal project without ties to any institution.
- Times are rough estimates from straight-line distance. Walk the plan together once.
- One crossing only, and it splits the map from top to bottom. At most 8 people and 14 places.
- Not yet tested with disabled users.

### Privacy and running it

Network access is switched off by CSP and the plan stays in your browser. Open `index.html`; run the tests with `node --test tests/*.test.js` (Node.js 20+).

### Licence

**All rights reserved.** The code is here to be read and reviewed. It may not be copied, changed, distributed or used in other projects without written permission; see [LICENSE](LICENSE). Anyone may use the live page for free.
