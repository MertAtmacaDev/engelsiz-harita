import type { ObstacleType } from "./obstacle-types";
import type { Passability } from "./passability";

// Why each type is a problem, written for the municipality
const EFFECTS: Record<ObstacleType, string> = {
  parked_vehicle:
    "Kaldırıma park edilen araç yaya geçişini kapatmakta, tekerlekli sandalye kullanıcılarını, yaşlıları ve bebek arabalı ebeveynleri araç yoluna inmek zorunda bırakmaktadır.",
  construction:
    "Çalışma alanında yayalar için güvenli bir geçiş bırakılmaması, engelli bireyleri ve yaşlıları araç yoluna inmek zorunda bırakmaktadır.",
  no_ramp:
    "Rampa bulunmaması, tekerlekli sandalye kullanıcılarının ve bebek arabalı ebeveynlerin kaldırıma çıkmasını ya da kaldırımdan inmesini engellemektedir.",
  broken_pavement:
    "Bozuk zemin, yaşlılar ve görme engelli bireyler için düşme tehlikesi oluşturmakta, tekerlekli sandalyenin ilerlemesini engellemektedir.",
  pole_sign:
    "Kaldırımın ortasında kalan bu engel geçiş genişliğini daraltmakta, tekerlekli sandalye geçişini ve görme engelli bireylerin güvenli yürümesini engellemektedir.",
  stairs:
    "Rampası olmayan basamak, tekerlekli sandalye kullanıcılarının ve bebek arabalı ebeveynlerin geçişini tamamen kesmektedir.",
  other: "Bu engel, kaldırımın engelli bireyler, yaşlılar ve bebek arabalı ebeveynler tarafından güvenle kullanılmasını engellemektedir.",
};

const PASSABILITY_TEXTS: Record<Passability, string> = {
  blocked: "Kaldırım tekerlekli sandalye geçişine tamamen kapalıdır.",
  narrow: "Kaldırımdan tekerlekli sandalye ile ancak güçlükle geçilebilmektedir.",
};

export type ComplaintInput = {
  municipality: string;
  type: ObstacleType;
  typeLabel: string;
  address: string;
  lat: number;
  lng: number;
  // Already formatted dates
  reportedOn: string;
  today: string;
  confirmations: number;
  passability: Passability | null;
};

export function openStreetMapUrl(lat: number, lng: number): string {
  const [y, x] = [lat.toFixed(5), lng.toFixed(5)];
  return `https://www.openstreetmap.org/?mlat=${y}&mlon=${x}#map=19/${y}/${x}`;
}

export function complaintSubject(typeLabel: string): string {
  return `Kaldırım erişilebilirliği: ${typeLabel}`;
}

// A fixed template, no AI: the same obstacle always gives the same text.
// It only contains links that work for everyone, because the app itself may not be public.
export function complaintText(input: ComplaintInput): string {
  const { municipality, type, typeLabel, address, lat, lng, reportedOn, today, confirmations, passability } = input;
  const confirmed =
    confirmations > 0
      ? ` Engelin hâlâ yerinde olduğu ${confirmations === 1 ? "başka bir kişi" : `${confirmations} farklı kişi`} tarafından doğrulanmıştır.`
      : "";

  return [
    `${municipality.replace(/Belediyesi$/, "Belediye Başkanlığı")}'na`,
    `Tarih: ${today}\nKonu: ${complaintSubject(typeLabel)}`,
    `Aşağıda adresi verilen yerde kaldırım kullanımını engelleyen bir durum bulunmaktadır.`,
    `Engel: ${typeLabel}\nAdres: ${address}\nKoordinat: ${lat.toFixed(5)}, ${lng.toFixed(5)}\nHarita: ${openStreetMapUrl(lat, lng)}\nİlk bildirim: ${reportedOn}`,
    `${EFFECTS[type]}${passability ? ` ${PASSABILITY_TEXTS[passability]}` : ""}${confirmed}`,
    "5378 sayılı Engelliler Hakkında Kanun, yol ve kaldırım gibi kamusal alanların engelli bireylerin erişimine uygun olmasını gerektirmektedir. Bu kapsamda engelin giderilmesini ve yapılan işlem hakkında tarafıma bilgi verilmesini rica ederim.",
    "Konu yetki alanınız dışındaysa ilgili kuruma iletilmesini rica ederim.",
    "Engelin fotoğrafı ektedir.",
    "Saygılarımla,",
  ].join("\n\n");
}
