import { createHash } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { getLiveDiplomatieVigilanceDataset } from "@/modules/vigilance-map/infrastructure/diplomatie-live-vigilance-source";
import { getPreciseCountryZoneCells } from "@/modules/vigilance-map/infrastructure/zone-map-precision";

function computeEtag(payload: string): string {
  return `"${createHash("sha1").update(payload).digest("hex")}"`;
}

function normalizeIso2(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const normalized = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(normalized) ? normalized : null;
}

function parseSampleStep(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Math.floor(parsed);
}

function resolveMaxFeatures(density: string | null): number {
  const normalizedDensity = density?.trim().toLowerCase();
  if (normalizedDensity === "ultra") {
    return 48_000;
  }

  if (normalizedDensity === "coarse") {
    return 10_000;
  }

  return 24_000;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const lang = request.nextUrl.searchParams.get("lang") ?? "fr";
  if (lang !== "fr") {
    return NextResponse.json(
      {
        error: {
          code: "UNSUPPORTED_LANGUAGE",
          message: "Only lang=fr is currently supported"
        }
      },
      {
        status: 400
      }
    );
  }

  const iso2 = normalizeIso2(request.nextUrl.searchParams.get("iso2"));
  if (!iso2) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_ISO2",
          message: "A valid iso2 query parameter is required"
        }
      },
      {
        status: 400
      }
    );
  }

  const sampleStep = parseSampleStep(request.nextUrl.searchParams.get("sample_step"));
  const maxFeatures = resolveMaxFeatures(request.nextUrl.searchParams.get("density"));
  const dataset = await getLiveDiplomatieVigilanceDataset();
  const country = dataset.countries.find((entry) => entry.iso2 === iso2);
  if (!country) {
    return NextResponse.json(
      {
        error: {
          code: "COUNTRY_NOT_FOUND",
          message: `No country found for iso2=${iso2}`
        }
      },
      {
        status: 404
      }
    );
  }

  if (!country.zoneMapImageUrl) {
    return NextResponse.json(
      {
        error: {
          code: "ZONE_MAP_UNAVAILABLE",
          message: `No zone map image available for iso2=${iso2}`
        }
      },
      {
        status: 404
      }
    );
  }

  const preciseZones = await getPreciseCountryZoneCells({
    iso2,
    zoneMapImageUrl: country.zoneMapImageUrl,
    sampleStepOverride: sampleStep,
    maxFeatures
  });

  if (!preciseZones) {
    return NextResponse.json(
      {
        error: {
          code: "ZONE_EXTRACTION_FAILED",
          message: `Unable to extract precise zones for iso2=${iso2}`
        }
      },
      {
        status: 422
      }
    );
  }

  const payload = {
    data: {
      iso2: preciseZones.iso2,
      dominant_risk_level: preciseZones.dominantRiskLevel,
      zones_geojson: preciseZones.zonesGeoJson,
      stats: {
        inside_matched_cells_count: preciseZones.insideMatchedCellsCount,
        total_cells_count: preciseZones.totalCellsCount,
        risk_weights_by_level: preciseZones.riskWeightsByLevel,
        calibration_mode: preciseZones.calibrationMode,
        calibration: preciseZones.calibration
      }
    },
    meta: {
      generated_at: new Date().toISOString(),
      source_image_url: country.zoneMapImageUrl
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
