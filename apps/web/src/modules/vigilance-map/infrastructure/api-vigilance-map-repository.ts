import { VigilanceMapClient } from "@pays/api-client";
import type { VigilanceMapItemDto } from "@pays/api-contracts";
import type { VigilanceCountry } from "@pays/domain";

import type { VigilanceMapRepository } from "./vigilance-map-repository";

export interface VigilanceMapClientPort {
  listCountries: (lang: string) => Promise<VigilanceMapItemDto[]>;
}

export interface ApiVigilanceMapRepositoryOptions {
  baseUrl: string;
  client?: VigilanceMapClientPort;
}

function toDomainModel(dto: VigilanceMapItemDto): VigilanceCountry {
  const zoneRisks = dto.zone_risks?.map((zoneRisk) => ({
    label: zoneRisk.label.trim(),
    riskLevel: zoneRisk.risk_level
  }));

  return {
    iso2: dto.iso2.trim().toUpperCase(),
    nameFr: dto.name_fr.trim(),
    riskLevel: dto.risk_level,
    lastUpdated: dto.last_updated,
    adviceUrl: dto.advice_url.trim(),
    ...(zoneRisks && zoneRisks.length > 0 ? { zoneRisks } : {}),
    ...(dto.has_mixed_risks === undefined ? {} : { hasMixedRisks: dto.has_mixed_risks }),
    ...(dto.zone_map_image_url ? { zoneMapImageUrl: dto.zone_map_image_url.trim() } : {})
  };
}

export function createApiVigilanceMapRepository(
  options: ApiVigilanceMapRepositoryOptions
): VigilanceMapRepository {
  const client = options.client ?? new VigilanceMapClient({ baseUrl: options.baseUrl });

  return {
    async listCountries(lang: string): Promise<VigilanceCountry[]> {
      const dtos = await client.listCountries(lang);
      return dtos.map(toDomainModel);
    }
  };
}
