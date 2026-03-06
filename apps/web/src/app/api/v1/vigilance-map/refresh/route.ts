import { timingSafeEqual } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import {
  getLiveDiplomatieVigilanceStatus,
  refreshLiveDiplomatieVigilanceDataset
} from "@/modules/vigilance-map/infrastructure/diplomatie-live-vigilance-source";

function extractBearerToken(authorizationHeader: string | null): string | null {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(/\s+/);
  if (!scheme || !token) {
    return null;
  }

  if (scheme.toLowerCase() !== "bearer") {
    return null;
  }

  return token.trim();
}

function areTokensEqual(expectedToken: string, providedToken: string | null): boolean {
  if (!providedToken) {
    return false;
  }

  const expectedBuffer = Buffer.from(expectedToken);
  const providedBuffer = Buffer.from(providedToken.trim());
  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, providedBuffer);
}

function isRefreshRequestAuthorized(request: NextRequest): boolean {
  const expectedToken = process.env.VIGILANCE_REFRESH_TOKEN?.trim();
  if (!expectedToken) {
    return false;
  }

  const bearerToken = extractBearerToken(request.headers.get("authorization"));
  const headerToken = request.headers.get("x-vigilance-refresh-token");

  return areTokensEqual(expectedToken, bearerToken) || areTokensEqual(expectedToken, headerToken);
}

async function handleRefresh(request: NextRequest): Promise<NextResponse> {
  if (!isRefreshRequestAuthorized(request)) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "A valid refresh token is required"
        }
      },
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }

  const forceFullRefresh = request.nextUrl.searchParams.get("full") === "1";
  const report = await refreshLiveDiplomatieVigilanceDataset({
    forceFull: forceFullRefresh
  });

  return NextResponse.json(
    {
      data: {
        report,
        status: getLiveDiplomatieVigilanceStatus()
      }
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleRefresh(request);
}
