import { type VigilanceMapItemDto, vigilanceMapItemSchema } from "@pays/api-contracts";
import type { VigilanceCountry } from "@pays/domain";

import type { VigilanceMapRepository } from "./vigilance-map-repository";
import datasetFr from "./datasets/vigilance-map.fr.json";

const localDataset = {
  fr: datasetFr
};

function toDomainModel(entry: VigilanceMapItemDto): VigilanceCountry {
  return {
    iso2: entry.iso2,
    nameFr: entry.name_fr,
    riskLevel: entry.risk_level,
    lastUpdated: entry.last_updated,
    adviceUrl: entry.advice_url
  };
}

export function createStaticVigilanceMapRepository(): VigilanceMapRepository {
  return {
    async listCountries(lang: string): Promise<VigilanceCountry[]> {
      const selectedDataset = localDataset[lang as keyof typeof localDataset] ?? localDataset.fr;
      return selectedDataset.map((entry) => {
        const parsedEntry = vigilanceMapItemSchema.parse(entry);
        return toDomainModel(parsedEntry);
      });
    }
  };
}
