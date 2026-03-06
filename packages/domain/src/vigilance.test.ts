import { describe, it, expect } from "vitest";
import { RISK_LEVELS, RISK_LEVEL_LABEL_FR } from "./vigilance";

describe("Vigilance Domain Logic", () => {
    describe("RISK_LEVELS", () => {
        it("should contain all expected risk levels", () => {
            expect(RISK_LEVELS).toContain("normal");
            expect(RISK_LEVELS).toContain("vigilance_renforcee");
            expect(RISK_LEVELS).toContain("deconseille_sauf_raison");
            expect(RISK_LEVELS).toContain("formellement_deconseille");
        });

        it("should have exactly 4 risk levels", () => {
            expect(RISK_LEVELS).toHaveLength(4);
        });
    });

    describe("RISK_LEVEL_LABEL_FR", () => {
        it("should map every risk level to a valid French label", () => {
            RISK_LEVELS.forEach((level) => {
                expect(RISK_LEVEL_LABEL_FR[level]).toBeDefined();
                expect(typeof RISK_LEVEL_LABEL_FR[level]).toBe("string");
                expect(RISK_LEVEL_LABEL_FR[level].length).toBeGreaterThan(0);
            });
        });

        it("should have correct label for 'normal'", () => {
            expect(RISK_LEVEL_LABEL_FR["normal"]).toBe("Vigilance normale");
        });
    });
});
