// The 30 metropolitan provinces. Every district there has its own district municipality.
export const METROPOLITAN_PROVINCES = new Set([
  "Adana",
  "Ankara",
  "Antalya",
  "Aydın",
  "Balıkesir",
  "Bursa",
  "Denizli",
  "Diyarbakır",
  "Erzurum",
  "Eskişehir",
  "Gaziantep",
  "Hatay",
  "İstanbul",
  "İzmir",
  "Kahramanmaraş",
  "Kayseri",
  "Kocaeli",
  "Konya",
  "Malatya",
  "Manisa",
  "Mardin",
  "Mersin",
  "Muğla",
  "Ordu",
  "Sakarya",
  "Samsun",
  "Şanlıurfa",
  "Tekirdağ",
  "Trabzon",
  "Van",
]);

// Source data spells central districts in many ways: "Merkez", "Bilecik (merkez)", "Rize merkezi",
// "Afyonkarahisar (Merkez İlçe)", "Giresun District". Some ordinary districts carry the suffix too
// ("Gediz Merkez"), and "Merkezefendi" (Denizli) is a real district name.
const MERKEZ_SUFFIX = /\s*\(?\s*(merkez(i|\s+[iİ]lçe)?|district)\s*\)?$/i;

function comparable(name: string): string {
  return name.toLocaleLowerCase("tr").replace(/â/g, "a").replace(/î/g, "i").replace(/û/g, "u");
}

export function normalizeDistrictName(province: string, district: string): string {
  const base = district.trim().replace(MERKEZ_SUFFIX, "").trim();
  if (base === "" || comparable(base) === comparable(province)) {
    return `${province} Merkez`;
  }
  return base;
}

export function isCentralDistrict(province: string, district: string): boolean {
  return normalizeDistrictName(province, district) === `${province} Merkez`;
}

// In the other 51 provinces the central district is served by the provincial municipality
// (e.g. Bolu Merkez -> Bolu Belediyesi)
export function municipalityNameFor(province: string, district: string): string {
  if (!METROPOLITAN_PROVINCES.has(province) && isCentralDistrict(province, district)) {
    return `${province} Belediyesi`;
  }
  return `${district.trim()} Belediyesi`;
}
