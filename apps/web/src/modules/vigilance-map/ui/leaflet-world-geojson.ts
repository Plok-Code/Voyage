export const WORLD_COUNTRIES_GEOJSON_PATH = "/data/ne_110m_admin_0_countries.geojson";

interface NaturalEarthCountryFeatureProperties {
  NAME?: string;
  ISO_A2?: string;
  ISO_A2_EH?: string;
}

const FALLBACK_ISO2_BY_NAME: Record<string, string> = {
  "N. Cyprus": "CY",
  Somaliland: "SO"
};

function normalizeIso2Candidate(rawCode: string): string | null {
  const normalizedCode = rawCode.trim().toUpperCase();
  if (normalizedCode.length === 0 || normalizedCode === "-99") {
    return null;
  }

  if (normalizedCode === "CN-TW") {
    return "TW";
  }

  if (/^[A-Z]{2}$/.test(normalizedCode)) {
    return normalizedCode;
  }

  const suffixMatch = normalizedCode.match(/([A-Z]{2})$/);
  if (suffixMatch?.[1]) {
    return suffixMatch[1];
  }

  return null;
}

export function resolveIso2FromNaturalEarthFeature(
  properties: NaturalEarthCountryFeatureProperties | null | undefined
): string | null {
  if (!properties) {
    return null;
  }

  const candidates = [properties.ISO_A2, properties.ISO_A2_EH];
  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    const normalizedCode = normalizeIso2Candidate(candidate);
    if (normalizedCode) {
      return normalizedCode;
    }
  }

  const fallbackByName = properties.NAME ? FALLBACK_ISO2_BY_NAME[properties.NAME] : undefined;
  return fallbackByName ?? null;
}
