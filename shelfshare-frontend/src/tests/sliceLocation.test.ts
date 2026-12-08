// Runtime validation coverage for address formatting.
import { describe, expect, it } from "vitest";
import { formatAddress } from "../Store/sliceLocation.ts";
import type { Location } from "../types/location.ts";

describe("formatAddress", () => {
  it("formats required and optional address parts in order", () => {
    const location: Location = {
      ownerId: "user-1" as Location["ownerId"],
      locationId: "location-1" as Location["locationId"],
      city: "London",
      street: "Baker Street",
      houseNum: "221B",
      apartmentNum: "2",
    };

    expect(formatAddress(location)).toBe("London, Baker Street, 221B, 2");
  });

  it("omits missing optional address parts", () => {
    const location: Location = {
      ownerId: "user-1" as Location["ownerId"],
      locationId: "location-1" as Location["locationId"],
      city: "London",
      street: "Baker Street",
    };

    expect(formatAddress(location)).toBe("London, Baker Street");
  });
});
