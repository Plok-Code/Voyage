import { describe, expect, it } from "vitest";

import {
  isPointInsideCountryGeometry,
  resolveDominantRiskLevelFromWeights
} from "../src/modules/vigilance-map/infrastructure/zone-map-precision";

describe("resolveDominantRiskLevelFromWeights", () => {
  it("returns the strongest surface level when it has the highest weight", () => {
    const riskLevel = resolveDominantRiskLevelFromWeights({
      normal: 10,
      vigilance_renforcee: 42,
      deconseille_sauf_raison: 12,
      formellement_deconseille: 6
    });

    expect(riskLevel).toBe("vigilance_renforcee");
  });

  it("uses least severe tie-break by default", () => {
    const riskLevel = resolveDominantRiskLevelFromWeights({
      normal: 0,
      vigilance_renforcee: 15,
      deconseille_sauf_raison: 0,
      formellement_deconseille: 15
    });

    expect(riskLevel).toBe("vigilance_renforcee");
  });
});

describe("isPointInsideCountryGeometry", () => {
  it("works with polygon geometries including holes", () => {
    const geometry: GeoJSON.Polygon = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
          [0, 0]
        ],
        [
          [4, 4],
          [6, 4],
          [6, 6],
          [4, 6],
          [4, 4]
        ]
      ]
    };

    expect(isPointInsideCountryGeometry([2, 2], geometry)).toBe(true);
    expect(isPointInsideCountryGeometry([5, 5], geometry)).toBe(false);
  });

  it("works with multipolygon geometries", () => {
    const geometry: GeoJSON.MultiPolygon = {
      type: "MultiPolygon",
      coordinates: [
        [
          [
            [0, 0],
            [2, 0],
            [2, 2],
            [0, 2],
            [0, 0]
          ]
        ],
        [
          [
            [5, 5],
            [7, 5],
            [7, 7],
            [5, 7],
            [5, 5]
          ]
        ]
      ]
    };

    expect(isPointInsideCountryGeometry([1, 1], geometry)).toBe(true);
    expect(isPointInsideCountryGeometry([6, 6], geometry)).toBe(true);
    expect(isPointInsideCountryGeometry([3, 3], geometry)).toBe(false);
  });
});
