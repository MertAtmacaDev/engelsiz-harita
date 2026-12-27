# Engelsiz Harita

Kaldırımdaki engelleri (kaldırıma park etmiş araç, rampa eksikliği, bozuk zemin, inşaat vb.) fotoğraf ve konumla haritada işaretleyen, topluluk tarafından doğrulanan ve ilgili belediye için hazır şikâyet metni üreten web uygulaması. Sosyal Sorumluluk dersi bireysel projesi.

![Haritada bir engelin bilgi kartı](docs/harita.webp)

## Neler yapıyor

- **Harita:** Engeller türüne göre ikonla gösterilir ve filtrelenir. Haritaya bakmak için giriş gerekmez.
- **Bildirim:** Fotoğraf, tür, gönder. Konum otomatik alınır, pin haritada düzeltilebilir. 25 m içinde aynı türde engel varsa önce o gösterilir.
- **Geçiş durumu:** Bildirirken tekerlekli sandalyenin geçip geçemediği seçilebilir, haritada yalnızca geçilemeyen yerler gösterilebilir.
- **Konumuma git ve engel listesi:** Yakındaki engeller harita kullanmadan, uzaklığa göre sıralı okunabilir. Konum sunucuya gönderilmez.
- **Topluluk doğrulaması:** "Hâlâ orada" ve "Kaldırıldı" yanıtları. 3 farklı kişi "kaldırıldı" derse engel haritadan kalkar. Park etmiş araç ve inşaat 24 saat doğrulanmazsa kendiliğinden gizlenir.
- **Belediyeye bildirim:** Belediye adı, adres, koordinat ve doğrulama sayısıyla hazır şikâyet metni, CİMER bağlantısı, park etmiş araç için 155 yönlendirmesi. Başvuranlar kaydedilir, kaç kişinin başvurduğu görünür.
- **İstatistik ve aylık rapor:** İl, ilçe ve türe göre sayılar, yazdırılabilen ya da PDF olarak kaydedilebilen aylık rapor.
- **Moderasyon ve gizlilik:** Uygunsuz içerik bildirimi, yönetici sayfası, fotoğraf meta verisinin silinmesi, hesap silme.

![Engel ayrıntısı ve şikâyet metni](docs/mobil-engel.webp)

![Geçiş durumu, konum ve yakındaki engeller listesi](docs/mobil-liste.webp)

Ekran görüntülerindeki kayıtlar örnek veridir.

## Teknolojiler

Next.js (App Router), TypeScript, Tailwind CSS, Leaflet ve OpenStreetMap, PostgreSQL + PostGIS, Drizzle ORM, Better Auth (Google ile giriş), Zod, sharp, Vitest.

## Kurulum

Gerekenler: Node.js 24 ve Docker.

1. Paketleri kurun:

   ```bash
   npm install
   ```

2. `.env.example` dosyasını `.env` adıyla kopyalayın ve değerleri doldurun. Giriş için Google Cloud Console'da bir OAuth istemcisi açın ve yönlendirme adresi olarak `http://localhost:3000/api/auth/callback/google` ekleyin. Haritaya bakmak ve örnek veriyi görmek için Google bilgileri gerekmez.

3. Veritabanını başlatın, tabloları kurun ve 973 ilçeyi yükleyin:

   ```bash
   npm run db:up
   npm run db:migrate
   npm run db:seed-districts
   ```

4. İsterseniz örnek engelleri ekleyin (`-- --remove` ile silinir):

   ```bash
   npm run db:seed-demo
   ```

5. Uygulamayı başlatın ve http://localhost:3000 adresini açın:

   ```bash
   npm run dev
   ```

Yönetici sayfası (`/yonetim`) için önce siteye giriş yapın, sonra hesabınızı yönetici yapın:

```bash
npm run db:set-admin -- ad@example.com
```

## Testler

```bash
npm test
npm run lint
npm run build
```

Testler süre, oy, şikâyet metni, uzaklık ve rapor ayı kurallarını kapsar.

## Veri kaynakları

- Harita ve adresler: © OpenStreetMap katkıcıları (ODbL), adres için Nominatim
- İl ve ilçe sınırları: geoBoundaries gbOpen, OpenStreetMap kaynaklı (ODbL)
