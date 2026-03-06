import { createHash } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import {
  getLiveDiplomatieVigilanceDataset,
  getLiveDiplomatieVigilanceStatus
} from "@/modules/vigilance-map/infrastructure/diplomatie-live-vigilance-source";

function computeEtag(payload: string): string {
  return `"${createHash("sha1").update(payload).digest("hex")}"`;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const lang = request.nextUrl.searchParams.get("lang") ?? "fr";
  const includeStatus = request.nextUrl.searchParams.get("include_status") === "1";

  if (lang !== "fr") {
    return new NextResponse(
      JSON.stringify({
        error: {
          code: "UNSUPPORTED_LANGUAGE",
          message: "Only lang=fr is currently supported"
        }
      }),
      {
        status: 400,
        headers: {
          "Content-Type": "application/json; charset=utf-8"
        }
      }
    );
  }

  const dataset = await getLiveDiplomatieVigilanceDataset();

  const payload = {
    data: dataset.countries.map((country) => ({
      iso2: country.iso2,
      name_fr: country.nameFr,
      risk_level: country.riskLevel,
      last_updated: country.lastUpdated,
      advice_url: country.adviceUrl,
      ...(country.zoneRisks && country.zoneRisks.length > 0
        ? {
            zone_risks: country.zoneRisks.map((zoneRisk) => ({
              label: zoneRisk.label,
              risk_level: zoneRisk.riskLevel
            }))
          }
        : {}),
      ...(country.hasMixedRisks === undefined ? {} : { has_mixed_risks: country.hasMixedRisks }),
      ...(country.zoneMapImageUrl ? { zone_map_image_url: country.zoneMapImageUrl } : {})
    })),
    meta: {
      generated_at: dataset.generatedAt,
      source: "https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/conseils-par-pays-destination/",
      ...(includeStatus ? { status: getLiveDiplomatieVigilanceStatus() } : {})
    }
  };

  const serializedPayload = JSON.stringify(payload);
  const etag = computeEtag(serializedPayload);
  const ifNoneMatch = request.headers.get("if-none-match");

  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=86400",
    ETag: etag
  });

  if (ifNoneMatch === etag) {
    return new NextResponse(null, {
      status: 304,
      headers
    });
  }

  return new NextResponse(serializedPayload, {
    status: 200,
    headers
  });
}
