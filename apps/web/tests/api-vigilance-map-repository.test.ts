import { describe, expect, it, vi } from "vitest";

import type { VigilanceMapItemDto } from "@pays/api-contracts";

import { createApiVigilanceMapRepository } from "../src/modules/vigilance-map/infrastructure/api-vigilance-map-repository";

describe("createApiVigilanceMapRepository", () => {
  it("maps validated API DTOs to VigilanceCountry domain entities", async () => {
    const client = {
      listCountries: vi.fn(async (_lang: string): Promise<VigilanceMapItemDto[]> => [
        {
          iso2: "FR",
          name_fr: " France ",
          risk_level: "normal",
          last_updated: "2026-02-19",
          advice_url: " /fr/conseils/france/ ",
          zone_map_image_url:
            " https://www.diplomatie.gouv.fr/IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg ",
          has_mixed_risks: true,
          zone_risks: [
            {
              label: " Zone test ",
              risk_level: "vigilance_renforcee"
            }
          ]
        }
      ])
    };

    const repository = createApiVigilanceMapRepository({
      baseUrl: "https://example.test",
      client
    });

    const countries = await repository.listCountries("fr");

    expect(client.listCountries).toHaveBeenCalledWith("fr");
    expect(countries).toEqual([
      {
        iso2: "FR",
        nameFr: "France",
        riskLevel: "normal",
        lastUpdated: "2026-02-19",
        adviceUrl: "/fr/conseils/france/",
        zoneMapImageUrl:
          "https://www.diplomatie.gouv.fr/IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg",
        hasMixedRisks: true,
        zoneRisks: [
          {
            label: "Zone test",
            riskLevel: "vigilance_renforcee"
          }
        ]
      }
    ]);
  });
});
