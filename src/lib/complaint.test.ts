import { describe, expect, it } from "vitest";
import { type ComplaintInput, complaintText, openStreetMapUrl } from "./complaint";
import { OBSTACLE_TYPE_CODES, OBSTACLE_TYPES } from "./obstacle-types";

const input: ComplaintInput = {
  municipality: "Bolu Belediyesi",
  type: "no_ramp",
  typeLabel: OBSTACLE_TYPES.no_ramp.label,
  address: "Tabaklar Mahallesi, İzzet Baysal Caddesi, Bolu Merkez, Bolu",
  lat: 40.735,
  lng: 31.6061,
  reportedOn: "20 Aralık 2026",
  today: "27 Aralık 2026",
  confirmations: 4,
  passability: null,
};

describe("complaintText", () => {
  it("contains everything the municipality needs", () => {
    const text = complaintText(input);
    for (const part of [
      "Bolu Belediye Başkanlığı'na",
      "Tarih: 27 Aralık 2026",
      "Rampa yok",
      input.address,
      "40.73500, 31.60610",
      openStreetMapUrl(input.lat, input.lng),
      "4 farklı kişi",
      "5378 sayılı Engelliler Hakkında Kanun",
      "yetki alanınız dışındaysa ilgili kuruma iletilmesini",
    ]) {
      expect(text).toContain(part);
    }
  });

  it("does not mention confirmations when there are none", () => {
    expect(complaintText({ ...input, confirmations: 0 })).not.toContain("doğrulanmıştır");
  });

  it("does not write a single confirmation as a number", () => {
    expect(complaintText({ ...input, confirmations: 1 })).toContain("başka bir kişi tarafından doğrulanmıştır");
  });

  it("says whether a wheelchair can pass, but only when it is known", () => {
    expect(complaintText({ ...input, passability: "blocked" })).toContain("geçişine tamamen kapalıdır");
    expect(complaintText({ ...input, passability: "narrow" })).toContain("ancak güçlükle");
    expect(complaintText(input)).not.toContain("tekerlekli sandalye geçişine");
  });

  it("explains the effect differently for every type", () => {
    const texts = OBSTACLE_TYPE_CODES.map((type) => complaintText({ ...input, type, typeLabel: "x" }));
    expect(new Set(texts).size).toBe(OBSTACLE_TYPE_CODES.length);
  });
});
