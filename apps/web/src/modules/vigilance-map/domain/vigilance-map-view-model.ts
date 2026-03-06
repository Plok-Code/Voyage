import type { RiskLevel, VigilanceCountry } from "@pays/domain";

export interface VigilanceMapViewModel {
  countries: VigilanceCountry[];
  totalsByRiskLevel: Record<RiskLevel, number>;
}

export function buildVigilanceMapViewModel(countries: VigilanceCountry[]): VigilanceMapViewModel {
  const initialCounts: Record<RiskLevel, number> = {
    normal: 0,
    vigilance_renforcee: 0,
    deconseille_sauf_raison: 0,
    formellement_deconseille: 0
  };

  const totalsByRiskLevel = countries.reduce<Record<RiskLevel, number>>((accumulator, country) => {
    accumulator[country.riskLevel] += 1;
    return accumulator;
  }, initialCounts);

  return {
    countries: [...countries].sort((left, right) => left.nameFr.localeCompare(right.nameFr, "fr")),
    totalsByRiskLevel
  };
}
