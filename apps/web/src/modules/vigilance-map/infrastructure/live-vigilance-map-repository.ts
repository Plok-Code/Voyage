import type { VigilanceCountry } from "@pays/domain";

import { getLiveDiplomatieVigilanceDataset } from "./diplomatie-live-vigilance-source";
import type { VigilanceMapRepository } from "./vigilance-map-repository";

export function createLiveVigilanceMapRepository(): VigilanceMapRepository {
  return {
    async listCountries(lang: string): Promise<VigilanceCountry[]> {
      if (lang !== "fr") {
        return [];
      }

      const dataset = await getLiveDiplomatieVigilanceDataset();
      return dataset.countries;
    }
  };
}
