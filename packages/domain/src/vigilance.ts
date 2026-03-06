export const RISK_LEVELS = [
  "normal",
  "vigilance_renforcee",
  "deconseille_sauf_raison",
  "formellement_deconseille"
] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export interface VigilanceZoneRisk {
  label: string;
  riskLevel: RiskLevel;
}

export interface VigilanceCountry {
  iso2: string;
  nameFr: string;
  riskLevel: RiskLevel;
  lastUpdated: string;
  adviceUrl: string;
  zoneRisks?: VigilanceZoneRisk[];
  hasMixedRisks?: boolean;
  zoneMapImageUrl?: string;
}

export const RISK_LEVEL_LABEL_FR: Record<RiskLevel, string> = {
  normal: "Vigilance normale",
  vigilance_renforcee: "Vigilance renforcee",
  deconseille_sauf_raison: "Deconseille sauf raison imperative",
  formellement_deconseille: "Formellement deconseille"
};
