import type { Metadata } from "next";
import Link from "next/link";
import { ContactAddress, LegalPage, LegalSection, textLinkClass } from "@/components/legal-page";
import { PRIVACY_NOTICE_PATH } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Gizlilik politikası · Engelsiz Harita",
  description: "Engelsiz Harita'nın neyi kaydettiği, neyin herkese göründüğü ve verilerin ne kadar saklandığı.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Gizlilik politikası"
      intro="Engelsiz Harita, kaldırımdaki engelleri göstermek için gereken en az veriyle çalışır. Bu sayfa neyin kaydedildiğini ve neyin herkese göründüğünü sade bir dille anlatır."
      other={{ href: PRIVACY_NOTICE_PATH, label: "Aydınlatma metni (KVKK)" }}
    >
      <LegalSection title="Kısaca">
        <ul>
          <li>Haritaya bakmak için üye olmanız gerekmez.</li>
          <li>Bir engel bildirdiğinizde adınız kimseye gösterilmez.</li>
          <li>Fotoğrafınızın içindeki konum ve cihaz bilgileri silinir.</li>
          <li>Reklam, izleme ya da analiz aracı yoktur.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Herkese görünenler">
        <p>
          Bir engelin fotoğrafı, türü, konumu, notu, ilçesi ve bildirim tarihi haritada herkese görünür. Bildiren kişi
          yalnızca &quot;Bir kullanıcı&quot; olarak yazılır. Nota adınızı, telefonunuzu ya da başka birinin bilgisini
          yazmayın.
        </p>
      </LegalSection>

      <LegalSection title="Fotoğraflar">
        <p>
          Fotoğraf sunucuda yeniden kaydedilir. Bu sırada içindeki GPS konumu, çekim zamanı ve cihaz modeli gibi gizli
          bilgiler silinir. Yüzler ve araç plakaları otomatik olarak bulanıklaştırılmaz, bu yüzden bunların görünmediği
          bir fotoğraf seçin.
        </p>
        <p>
          Size ait bir bilginin göründüğü bir fotoğraf fark ederseniz şu adrese yazın, kaldıralım: <ContactAddress />
        </p>
      </LegalSection>

      <LegalSection title="Konumunuz">
        <p>
          Konumunuz yalnızca tarayıcınızda izin verirseniz okunur. Haritadaki &quot;Konumuma git&quot; düğmesi ve listedeki
          yakınlık sıralaması cihazınızda çalışır, konumunuz bunlar için sunucumuza gönderilmez. Bildirim formunda ise siz
          &quot;Gönder&quot;e basmadan hiçbir şey gönderilmez. Kaydedilen, sizin hareketleriniz değil haritada işaretlediğiniz engelin yeridir.
        </p>
      </LegalSection>

      <LegalSection title="Çerezler ve dış hizmetler">
        <ul>
          <li>
            <strong>Çerezler:</strong> yalnızca giriş yapmanızı ve oturumunuzun açık kalmasını sağlayan zorunlu çerezler
            kullanılır.
          </li>
          <li>
            <strong>Google:</strong> yalnızca giriş için kullanılır. Google&apos;dan adınızı, e-posta adresinizi ve profil
            fotoğrafınızı alırız, şifrenizi göremeyiz.
          </li>
          <li>
            <strong>OpenStreetMap:</strong> harita görüntüleri doğrudan OpenStreetMap sunucularından gelir. Bu sunucular IP
            adresinizi ve baktığınız bölgeyi görebilir. Engelin sokak adını bulmak için yalnızca engelin koordinatı
            gönderilir.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Saklama süreleri">
        <ul>
          <li>
            <strong>Hesap bilgileri:</strong> hesabınız silinene kadar.
          </li>
          <li>
            <strong>Oturum kayıtları (IP adresi ve tarayıcı bilgisi):</strong> çıkış yapana kadar ya da oturumun süresi
            dolduktan sonraki ilk düzenli temizliğe kadar. Kullanılmayan oturum 7 günde sona erer.
          </li>
          <li>
            <strong>Engel fotoğrafları:</strong> engel kaldırılmış olarak işaretlendikten 30 gün sonra silinir.
          </li>
          <li>
            <strong>Bildirim ve doğrulamalar:</strong> hesabınız silinse de kalır, ama kime ait oldukları bilgisi silinir.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Hesabınızı silmek">
        <p>
          Hesabınızı{" "}
          <Link href="/hesabim" className={textLinkClass}>
            Hesabım
          </Link>{" "}
          sayfasından istediğiniz an silebilirsiniz. Adınız, e-postanız, profil fotoğrafı bağlantınız ve oturum
          kayıtlarınız hemen silinir. Bildirdiğiniz engeller, başkalarına da yardımcı olduğu için haritada
          anonim olarak kalır.
        </p>
      </LegalSection>

      <LegalSection title="Değişiklikler">
        <p>
          Bu metinlerde önemli bir değişiklik olursa sayfanın başındaki tarih güncellenir ve bir sonraki bildiriminizde
          size yeniden gösterilir.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
