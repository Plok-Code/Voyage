import type { VigilanceCountry } from "@pays/domain";

import { buildVigilanceMapViewModel, type VigilanceMapViewModel } from "../domain/vigilance-map-view-model";
import type { VigilanceMapRepository } from "../infrastructure/vigilance-map-repository";

function normalizeLanguage(inputLanguage: string): string {
  const normalizedLanguage = inputLanguage.trim().toLowerCase();
  return normalizedLanguage === "" ? "fr" : normalizedLanguage;
}

function sanitizeCountries(countries: VigilanceCountry[]): VigilanceCountry[] {
  return countries.filter((country) => country.iso2.length === 2 && country.adviceUrl.length > 0);
}

export async function getVigilanceMapViewModel(
  repository: VigilanceMapRepository,
  lang = "fr"
): Promise<VigilanceMapViewModel> {
  const language = normalizeLanguage(lang);
  const countries = await repository.listCountries(language);
  return buildVigilanceMapViewModel(sanitizeCountries(countries));
}
