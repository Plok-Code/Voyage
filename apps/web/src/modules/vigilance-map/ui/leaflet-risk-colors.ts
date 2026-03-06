import type { RiskLevel } from "@pays/domain";

export const RISK_LEVEL_ORDER: RiskLevel[] = [
  "normal",
  "vigilance_renforcee",
  "deconseille_sauf_raison",
  "formellement_deconseille"
];

export type RiskFilter = RiskLevel | "all";

export function riskLevelFillColor(riskLevel: RiskLevel): string {
  switch (riskLevel) {
    case "normal":
      return "#A8C5B5";
    case "vigilance_renforcee":
      return "#FFE066";
    case "deconseille_sauf_raison":
      return "#F4A261";
    case "formellement_deconseille":
      return "#C62828";
    default:
      return "#F0F4F8";
  }
}

export function riskLevelStrokeColor(riskLevel: RiskLevel): string {
  switch (riskLevel) {
    case "normal":
      return "#2E7D32";
    case "vigilance_renforcee":
      return "#B8860B";
    case "deconseille_sauf_raison":
      return "#B85C00";
    case "formellement_deconseille":
      return "#B71C1C";
    default:
      return "#D8E0ED";
  }
}

export function riskLevelFillOpacity(riskLevel: RiskLevel): number {
  switch (riskLevel) {
    case "normal":
      return 0.7;
    case "vigilance_renforcee":
      return 0.55;
    case "deconseille_sauf_raison":
      return 0.8;
    case "formellement_deconseille":
      return 0.72;
    default:
      return 0.3;
  }
}
