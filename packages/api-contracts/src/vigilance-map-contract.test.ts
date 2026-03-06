import { describe, it, expect } from "vitest";
import { vigilanceMapItemSchema, vigilanceMapResponseSchema } from "./vigilance-map-contract";

describe("Vigilance Map Contracts", () => {
    describe("vigilanceMapItemSchema", () => {
        it("should valid correct data", () => {
            const validData = {
                iso2: "FR",
                name_fr: "France",
                risk_level: "normal",
                last_updated: "2023-01-01",
                advice_url: "https://example.com"
            };
            const result = vigilanceMapItemSchema.safeParse(validData);
            expect(result.success).toBe(true);
        });

        it("should valid zone-level optional fields", () => {
            const validData = {
                iso2: "VE",
                name_fr: "Venezuela",
                risk_level: "formellement_deconseille",
                last_updated: "2026-02-19",
                advice_url: "/fr/conseils-aux-voyageurs/conseils-par-pays-destination/venezuela/",
                has_mixed_risks: true,
                zone_map_image_url: "https://www.diplomatie.gouv.fr/IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg",
                zone_risks: [
                    {
                        label: "Zones frontalieres",
                        risk_level: "formellement_deconseille"
                    },
                    {
                        label: "Caracas",
                        risk_level: "deconseille_sauf_raison"
                    }
                ]
            };
            const result = vigilanceMapItemSchema.safeParse(validData);
            expect(result.success).toBe(true);
        });

        it("should fail on invalid risk level", () => {
            const invalidData = {
                iso2: "FR",
                name_fr: "France",
                risk_level: "unknown_level",
                last_updated: "2023-01-01",
                advice_url: "https://example.com"
            };
            const result = vigilanceMapItemSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });

        it("should fail on invalid date format", () => {
            const invalidData = {
                iso2: "FR",
                name_fr: "France",
                risk_level: "normal",
                last_updated: "01-01-2023", // Wrong format
                advice_url: "https://example.com"
            };
            const result = vigilanceMapItemSchema.safeParse(invalidData);
            expect(result.success).toBe(false);
        });
    });
});
