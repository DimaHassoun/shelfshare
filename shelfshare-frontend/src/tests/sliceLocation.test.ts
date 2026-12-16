import { describe, expect, it } from "vitest";
import { formatAddress, formatCity } from "../Store/sliceLocation.ts";
import type { Location } from "../types/location.ts";

const haifa = { code: 4000, nameEn: "Haifa", nameHe: "חיפה" };
const make = (overrides: Partial<Location> = {}): Location => ({
  id: "location-1" as Location["id"],
  city: haifa,
  street: null,
  houseNum: null,
  apartmentNum: null,
  ...overrides,
});

describe("formatAddress", () => {
  it("formats street, numbers and both city names", () => {
    expect(formatAddress(make({ street: "Hanassi", houseNum: "10", apartmentNum: "2" })))
      .toBe("Hanassi 10, apt 2, Haifa · חיפה");
  });

  it("works without a street (city only)", () => {
    expect(formatAddress(make())).toBe("Haifa · חיפה");
    expect(formatCity(haifa)).toBe("Haifa · חיפה");
  });
});