import { describe, expect, it } from "vitest";

import { resolveIso2FromNaturalEarthFeature } from "../src/modules/vigilance-map/ui/leaflet-world-geojson";

describe("resolveIso2FromNaturalEarthFeature", () => {
  it("reads ISO_A2 directly when available", () => {
    expect(
      resolveIso2FromNaturalEarthFeature({
        ISO_A2: "FR",
        ISO_A2_EH: "FR",
        NAME: "France"
      })
    ).toBe("FR");
  });

  it("falls back to ISO_A2_EH when ISO_A2 is -99", () => {
    expect(
      resolveIso2FromNaturalEarthFeature({
        ISO_A2: "-99",
        ISO_A2_EH: "XK",
        NAME: "Kosovo"
      })
    ).toBe("XK");
  });

  it("maps CN-TW to TW", () => {
    expect(
      resolveIso2FromNaturalEarthFeature({
        ISO_A2: "CN-TW",
        ISO_A2_EH: "TW",
        NAME: "Taiwan"
      })
    ).toBe("TW");
  });

  it("uses fallback by country name for edge entries", () => {
    expect(
      resolveIso2FromNaturalEarthFeature({
        ISO_A2: "-99",
        ISO_A2_EH: "-99",
        NAME: "Somaliland"
      })
    ).toBe("SO");
  });
});
