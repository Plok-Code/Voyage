import type { VigilanceMapRepository } from "./vigilance-map-repository";
import { createApiVigilanceMapRepository } from "./api-vigilance-map-repository";
import { createStaticVigilanceMapRepository } from "./static-vigilance-map-repository";

function isTrue(value: string | undefined): boolean {
  if (value === undefined) {
    return false;
  }

  const normalizedValue = value.trim().toLowerCase();
  return normalizedValue === "1" || normalizedValue === "true" || normalizedValue === "yes";
}

function resolveApiBaseUrl(): string | null {
  const candidateUrl = process.env.VIGILANCE_API_BASE_URL?.trim();
  return candidateUrl && candidateUrl.length > 0 ? candidateUrl : null;
}

export function createVigilanceMapRepository(): VigilanceMapRepository {
  if (isTrue(process.env.USE_MOCK_DATA)) {
    return createStaticVigilanceMapRepository();
  }

  const baseUrl = resolveApiBaseUrl();
  if (baseUrl === null) {
    return createStaticVigilanceMapRepository();
  }

  return createApiVigilanceMapRepository({ baseUrl });
}
