import type { VigilanceCountry } from "@pays/domain";

export interface VigilanceMapRepository {
  listCountries: (lang: string) => Promise<VigilanceCountry[]>;
}
