import { describe, expect, it } from "vitest";

import { buildVigilanceMapViewModel } from "../src/modules/vigilance-map/domain/vigilance-map-view-model";

describe("buildVigilanceMapViewModel", () => {
  it("counts countries by risk level", () => {
    const viewModel = buildVigilanceMapViewModel([
      {
        iso2: "FR",
        nameFr: "France",
        riskLevel: "normal",
        lastUpdated: "2026-02-19",
        adviceUrl: "/france"
      },
      {
        iso2: "ML",
        nameFr: "Mali",
        riskLevel: "formellement_deconseille",
        lastUpdated: "2026-02-19",
        adviceUrl: "/mali"
      }
    ]);

    expect(viewModel.totalsByRiskLevel.normal).toBe(1);
    expect(viewModel.totalsByRiskLevel.formellement_deconseille).toBe(1);
  });
});
