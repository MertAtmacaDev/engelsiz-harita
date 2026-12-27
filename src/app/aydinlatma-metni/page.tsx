import type { Metadata } from "next";
import { ContactAddress, LegalPage, LegalSection } from "@/components/legal-page";
import { DATA_CONTROLLER, PRIVACY_POLICY_PATH } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Aydınlatma metni · Engelsiz Harita",
  description: "Engelsiz Harita'da kişisel verilerin hangi amaçla ve nasıl işlendiği.",
};

export default function PrivacyNoticePage() {
  return (
    <LegalPage
      title="Kişisel verilere ilişkin aydınlatma metni"
      intro="Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun (KVKK) 10. maddesi gereğince hazırlanmıştır. Engelsiz Harita'yı kullanırken hangi verilerinizin neden işlendiğini ve haklarınızı anlatır."
      other={{ href: PRIVACY_POLICY_PATH, label: "Gizlilik politikası" }}
    >
      <LegalSection title="1. Veri sorumlusu">
        <p>
          Veri sorumlusu: <strong>{DATA_CONTROLLER}</strong>. Engelsiz Harita, bir üniversite dersi kapsamında geliştirilen,
          ticari olmayan bireysel bir projedir. İletişim: <ContactAddress />
        </p>
      </LegalSection>

      <LegalSection title="2. İşlenen veriler, amaçları ve hukuki sebepleri">
        <p>Giriş yapmadan haritaya bakarsanız hesabınız oluşmaz ve aşağıdaki veriler kaydedilmez.</p>
        <ul>
          <li>
            <strong>Hesap bilgileri:</strong> Google hesabınızdaki ad, e-posta adresi, profil fotoğrafı bağlantısı ve
            Google&apos;ın giriş için verdiği hesap numarası ile anahtarlar. Hesabınızı oluşturmak ve giriş yapmanızı
            sağlamak için işlenir. Hukuki sebep: sözleşmenin kurulması ve ifası (KVKK m. 5/2-c).
          </li>
          <li>
            <strong>Bildirimleriniz:</strong> engelin fotoğrafı, türü, konumu, yazdığınız not ve bildirim zamanı.
            Engeli haritada göstermek ve ilgili belediyeye başvurmayı kolaylaştırmak için işlenir. Hukuki sebep:
            sözleşmenin kurulması ve ifası (KVKK m. 5/2-c).
          </li>
          <li>
            <strong>Yanıtlarınız:</strong> bir engel için verdiğiniz &quot;Hâlâ orada&quot; ve &quot;Kaldırıldı&quot; yanıtları,
            belediyeye başvurduğunuza ilişkin kaydınız, uygunsuz içerik bildirimleriniz ve zamanları. Haritanın güncel ve güvenilir kalması için işlenir. Hukuki sebep: sözleşmenin kurulması ve ifası (KVKK m. 5/2-c).
          </li>
          <li>
            <strong>Oturum bilgileri:</strong> giriş yaptığınız cihazın IP adresi, tarayıcı bilgisi ve oturum zamanı.
            Hesap güvenliği ve kötüye kullanımın önlenmesi için işlenir. Hukuki sebep: meşru menfaat (KVKK m. 5/2-f).
          </li>
          <li>
            <strong>Bu metni okuduğunuza ilişkin kayıt:</strong> ilk bildiriminizde işaretlediğiniz kutunun zamanı.
            Aydınlatma yükümlülüğünün yerine getirildiğini gösterebilmek için işlenir. Hukuki sebep: hukuki yükümlülük
            (KVKK m. 5/2-ç).
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Verilerin toplanma yöntemi">
        <p>
          Veriler, siteyi kullanırken elektronik ortamda toplanır: Google ile giriş yaptığınızda, bildirim formunu
          gönderdiğinizde ve bir engeli doğruladığınızda. Cihazınızın konumu yalnızca tarayıcınızda izin verirseniz
          okunur ve engelin yerini işaretlemek için kullanılır.
        </p>
      </LegalSection>

      <LegalSection title="4. Verilerin aktarılması">
        <ul>
          <li>
            <strong>Herkese açık harita:</strong> bir engelin fotoğrafı, türü, konumu, notu ve tarihi haritada herkese
            görünür. Bildirenin adı ve e-postası gösterilmez.
          </li>
          <li>
            <strong>Google:</strong> giriş işlemi Google üzerinden yapılır. Google&apos;ın sunucuları yurt dışında
            bulunabilir.
          </li>
          <li>
            <strong>OpenStreetMap:</strong> harita görüntüleri tarayıcınıza doğrudan OpenStreetMap sunucularından gelir.
            Bu sırada IP adresiniz ve baktığınız harita bölgesi yurt dışındaki bu sunuculara iletilir. Engelin adresini
            bulmak için koordinatı da OpenStreetMap&apos;in adres servisine (Nominatim) gönderilir, ama kimin bildirdiği
            gönderilmez.
          </li>
        </ul>
        <p>Verileriniz satılmaz ve reklam amacıyla kimseyle paylaşılmaz. Yetkili kurumların kanuna dayanan talepleri saklıdır.</p>
      </LegalSection>

      <LegalSection title="5. Haklarınız">
        <p>KVKK&apos;nın 11. maddesine göre:</p>
        <ul>
          <li>kişisel verilerinizin işlenip işlenmediğini öğrenme ve buna ilişkin bilgi isteme,</li>
          <li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
          <li>eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
          <li>kanundaki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,</li>
          <li>düzeltme ve silme işlemlerinin, verilerin aktarıldığı kişilere bildirilmesini isteme,</li>
          <li>yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhinize çıkan bir sonuca itiraz etme,</li>
          <li>kanuna aykırı işleme nedeniyle zarara uğrarsanız zararın giderilmesini talep etme</li>
        </ul>
        <p>haklarına sahipsiniz.</p>
      </LegalSection>

      <LegalSection title="6. Başvuru">
        <p>
          Taleplerinizi, hesabınızda kayıtlı e-posta adresinden şu adrese yazarak iletebilirsiniz: <ContactAddress />
        </p>
        <p>
          Başvurunuz en geç 30 gün içinde ücretsiz olarak yanıtlanır. Yanıtı yeterli bulmazsanız Kişisel Verileri Koruma
          Kurulu&apos;na şikâyette bulunabilirsiniz.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
