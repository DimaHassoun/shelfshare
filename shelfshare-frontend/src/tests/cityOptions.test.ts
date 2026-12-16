import { describe, expect, it } from "vitest";
import { buildCityOptions, findCityOption } from "../utils/cityOptions.ts";

const cities = [
  { code: 4000, nameEn: "Haifa", nameHe: "חיפה" },
  { code: 44, nameEn: "Zohar", nameHe: "זוהר" },
  { code: 1136, nameEn: "Zohar", nameHe: "זוהר" }, // same English and Hebrew name, different code
  { code: 3000, nameEn: "Jerusalem", nameHe: "ירושלים" },
];

describe("buildCityOptions", () => {
  it("shows both names and appends the code only to duplicates", () => {
    const options = buildCityOptions(cities);
    expect(options.find((o) => o.code === 4000)?.label).toBe("Haifa · חיפה");
    expect(options.find((o) => o.code === 44)?.label).toBe("Zohar · זוהר (#44)");
    expect(options.find((o) => o.code === 1136)?.label).toBe("Zohar · זוהר (#1136)");
  });
});

describe("findCityOption", () => {
  const options = buildCityOptions(cities);

  it("resolves an exact label, case-insensitively and trimmed", () => {
    expect(findCityOption(options, "  haifa · חיפה ")?.code).toBe(4000);
  });

  it("resolves a unique English name", () => {
    expect(findCityOption(options, "jerusalem")?.code).toBe(3000);
  });

  it("does not guess when the English name is not unique", () => {
    expect(findCityOption(options, "Zohar")).toBeUndefined();
    expect(findCityOption(options, "Zohar · זוהר (#44)")?.code).toBe(44);
  });

  it("rejects empty and unlisted text (no free-text city)", () => {
    expect(findCityOption(options, "   ")).toBeUndefined();
    expect(findCityOption(options, "Atlantis")).toBeUndefined();
  });
});