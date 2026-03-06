import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

import type { RiskLevel } from "@pays/domain";
import * as jpeg from "jpeg-js";
import { PNG } from "pngjs";

import {
  buildRiskCellFeatureCollection,
  classifyRiskLevelFromRgb,
  extractRiskSamplesFromImage,
  type RgbaImageDataLike,
  type RiskCellFeature,
  type RiskCellFeatureCollection,
  type ZoneImageCalibration
} from "./zone-georeference";

const DEFAULT_IMAGE_FETCH_TIMEOUT_MS = 25_000;
const DEFAULT_PRECISION_CACHE_TTL_MS = 30 * 60 * 1000;
const DEFAULT_SAMPLE_STEP_AUTO = 2;
const DEFAULT_COLOR_TOLERANCE_AUTO = 64;
const DEFAULT_MAX_FEATURES = 18_000;
const SCRAPER_USER_AGENT =
  process.env.VIGILANCE_SCRAPER_USER_AGENT?.trim() ||
  "PaysPlatformBot/1.0 (+https://www.diplomatie.gouv.fr)";

const RISK_LEVELS_ASC: RiskLevel[] = [
  "normal",
  "vigilance_renforcee",
  "deconseille_sauf_raison",
  "formellement_deconseille"
];

type Point2D = readonly [number, number];

type CountryGeometry = GeoJSON.Polygon | GeoJSON.MultiPolygon;

interface BoundingBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

interface NaturalEarthFeatureProperties {
  NAME?: string;
  ISO_A2?: string;
  ISO_A2_EH?: string;
}

interface NaturalEarthFeatureCollection {
  type: "FeatureCollection";
  features: Array<GeoJSON.Feature<GeoJSON.Geometry, NaturalEarthFeatureProperties>>;
}

interface ZoneCalibrationFile {
  iso2: string;
  controlPoints: Array<{
    pixel: [number, number];
    geo: [number, number];
  }>;
  sampleStepPx?: number;
  colorTolerance?: number;
}

interface RiskWeightsByLevel {
  normal: number;
  vigilance_renforcee: number;
  deconseille_sauf_raison: number;
  formellement_deconseille: number;
}

interface ZoneMapPrecisionCacheEntry {
  expiresAt: number;
  result: PreciseCountryRiskResult;
}

interface ZoneCellsCacheEntry {
  expiresAt: number;
  key: string;
  result: PreciseCountryZoneCellsResult;
}

export interface PreciseCountryRiskResult {
  iso2: string;
  dominantRiskLevel: RiskLevel | null;
  riskWeightsByLevel: RiskWeightsByLevel;
  insideMatchedSamplesCount: number;
  totalMatchedSamplesCount: number;
  unmatchedSamplesCount: number;
  insideCoverageRatio: number;
  calibrationMode: "manual" | "auto_bbox";
  calibration: ZoneImageCalibration;
}

export interface PreciseCountryZoneCellsResult {
  iso2: string;
  dominantRiskLevel: RiskLevel | null;
  riskWeightsByLevel: RiskWeightsByLevel;
  insideMatchedCellsCount: number;
  totalCellsCount: number;
  calibrationMode: "manual" | "auto_bbox";
  calibration: ZoneImageCalibration;
  zonesGeoJson: RiskCellFeatureCollection;
}

function readPositiveIntegerEnv(name: string, fallbackValue: number): number {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallbackValue;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return fallbackValue;
  }

  return parsedValue;
}

const IMAGE_FETCH_TIMEOUT_MS = readPositiveIntegerEnv(
  "VIGILANCE_IMAGE_FETCH_TIMEOUT_MS",
  DEFAULT_IMAGE_FETCH_TIMEOUT_MS
);
const PRECISION_CACHE_TTL_MS = readPositiveIntegerEnv(
  "VIGILANCE_ZONE_PRECISION_CACHE_TTL_MS",
  DEFAULT_PRECISION_CACHE_TTL_MS
);
const MAX_ADAPTIVE_SAMPLE_STEP = readPositiveIntegerEnv(
  "VIGILANCE_ZONE_MAX_ADAPTIVE_SAMPLE_STEP",
  6
);

const FALLBACK_ISO2_BY_NAME: Record<string, string> = {
  "N. Cyprus": "CY",
  Somaliland: "SO"
};

const GEOMETRY_EXTENSIONS_BY_ISO2: Record<string, string[]> = {
  // Source maps sometimes bundle Morocco and Western Sahara in a single image.
  MA: ["EH"]
};

let worldGeometryByIso2Promise: Promise<Map<string, CountryGeometry>> | null = null;
const preciseRiskCache = new Map<string, ZoneMapPrecisionCacheEntry>();
const preciseZoneCellsCache = new Map<string, ZoneCellsCacheEntry>();
let webAppRootPathPromise: Promise<string> | null = null;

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

function resolveIso2FromNaturalEarthFeature(
  properties: NaturalEarthFeatureProperties | null | undefined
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

function createEmptyRiskWeightsByLevel(): RiskWeightsByLevel {
  return {
    normal: 0,
    vigilance_renforcee: 0,
    deconseille_sauf_raison: 0,
    formellement_deconseille: 0
  };
}

export function resolveDominantRiskLevelFromWeights(
  riskWeightsByLevel: RiskWeightsByLevel,
  tieBreak: "least_severe" | "most_severe" = "least_severe"
): RiskLevel | null {
  let maxWeight = 0;
  for (const riskLevel of RISK_LEVELS_ASC) {
    maxWeight = Math.max(maxWeight, riskWeightsByLevel[riskLevel]);
  }

  if (maxWeight <= 0) {
    return null;
  }

  const tiedRiskLevels = RISK_LEVELS_ASC.filter((riskLevel) => riskWeightsByLevel[riskLevel] === maxWeight);
  if (tiedRiskLevels.length === 1) {
    return tiedRiskLevels[0] ?? null;
  }

  return tieBreak === "least_severe"
    ? tiedRiskLevels[0] ?? null
    : tiedRiskLevels[tiedRiskLevels.length - 1] ?? null;
}

function pointInRing(point: Point2D, ring: number[][]): boolean {
  const x = point[0];
  const y = point[1];
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const current = ring[i];
    const previous = ring[j];
    if (!current || !previous) {
      continue;
    }

    const xi = current[0] ?? 0;
    const yi = current[1] ?? 0;
    const xj = previous[0] ?? 0;
    const yj = previous[1] ?? 0;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / ((yj - yi) === 0 ? Number.EPSILON : yj - yi) + xi;

    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

function pointInPolygon(point: Point2D, polygonCoordinates: number[][][]): boolean {
  const outerRing = polygonCoordinates[0];
  if (!outerRing || !pointInRing(point, outerRing)) {
    return false;
  }

  for (let holeIndex = 1; holeIndex < polygonCoordinates.length; holeIndex += 1) {
    const holeRing = polygonCoordinates[holeIndex];
    if (!holeRing) {
      continue;
    }

    if (pointInRing(point, holeRing)) {
      return false;
    }
  }

  return true;
}

export function isPointInsideCountryGeometry(point: Point2D, geometry: CountryGeometry): boolean {
  if (geometry.type === "Polygon") {
    return pointInPolygon(point, geometry.coordinates as unknown as number[][][]);
  }

  for (const polygonCoordinates of geometry.coordinates as unknown as number[][][][]) {
    if (pointInPolygon(point, polygonCoordinates)) {
      return true;
    }
  }

  return false;
}

function updateBoundingBoxWithCoordinate(
  boundingBox: BoundingBox | null,
  coordinate: number[]
): BoundingBox | null {
  const lngValue = coordinate[0];
  const latValue = coordinate[1];
  if (
    typeof lngValue !== "number" ||
    typeof latValue !== "number" ||
    !Number.isFinite(lngValue) ||
    !Number.isFinite(latValue)
  ) {
    return boundingBox;
  }
  const lng = lngValue;
  const lat = latValue;

  if (!boundingBox) {
    return {
      minLng: lng,
      minLat: lat,
      maxLng: lng,
      maxLat: lat
    };
  }

  return {
    minLng: Math.min(boundingBox.minLng, lng),
    minLat: Math.min(boundingBox.minLat, lat),
    maxLng: Math.max(boundingBox.maxLng, lng),
    maxLat: Math.max(boundingBox.maxLat, lat)
  };
}

function computeGeometryBoundingBox(geometry: CountryGeometry): BoundingBox | null {
  let boundingBox: BoundingBox | null = null;

  if (geometry.type === "Polygon") {
    for (const ring of geometry.coordinates as unknown as number[][][]) {
      for (const coordinate of ring) {
        boundingBox = updateBoundingBoxWithCoordinate(boundingBox, coordinate);
      }
    }
    return boundingBox;
  }

  for (const polygon of geometry.coordinates as unknown as number[][][][]) {
    for (const ring of polygon) {
      for (const coordinate of ring) {
        boundingBox = updateBoundingBoxWithCoordinate(boundingBox, coordinate);
      }
    }
  }

  return boundingBox;
}

interface RiskPixelComponent {
  area: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function componentCenter(component: RiskPixelComponent): { x: number; y: number } {
  return {
    x: (component.minX + component.maxX) / 2,
    y: (component.minY + component.maxY) / 2
  };
}

function isLikelyLegendComponent(
  component: RiskPixelComponent,
  imageWidth: number,
  imageHeight: number,
  totalPixels: number
): boolean {
  const componentWidth = component.maxX - component.minX + 1;
  const componentHeight = component.maxY - component.minY + 1;
  const widthRatio = componentWidth / Math.max(1, imageWidth);
  const heightRatio = componentHeight / Math.max(1, imageHeight);
  const areaRatio = component.area / Math.max(1, totalPixels);
  const centerYRatio = componentCenter(component).y / Math.max(1, imageHeight);

  // Typical legend strips are wide, shallow and close to bottom edge.
  return centerYRatio >= 0.72 && widthRatio >= 0.3 && heightRatio <= 0.22 && areaRatio >= 0.00035;
}

function scoreComponentForCalibrationSeed(
  component: RiskPixelComponent,
  imageWidth: number,
  imageHeight: number
): number {
  const imageCenterX = (imageWidth - 1) / 2;
  const imageCenterY = (imageHeight - 1) / 2;
  const { x: componentCenterX, y: componentCenterY } = componentCenter(component);
  const distanceToCenter = Math.hypot(componentCenterX - imageCenterX, componentCenterY - imageCenterY);
  const imageDiagonal = Math.max(1, Math.hypot(imageWidth, imageHeight));
  const normalizedDistance = Math.min(1, distanceToCenter / imageDiagonal);
  const centralityWeight = 1 - normalizedDistance;

  return component.area * (0.35 + centralityWeight * 0.65);
}

function areComponentBoxesNear(
  left: RiskPixelComponent,
  right: RiskPixelComponent,
  maxDistancePx: number
): boolean {
  const deltaX =
    left.maxX < right.minX
      ? right.minX - left.maxX
      : right.maxX < left.minX
        ? left.minX - right.maxX
        : 0;
  const deltaY =
    left.maxY < right.minY
      ? right.minY - left.maxY
      : right.maxY < left.minY
        ? left.minY - right.maxY
        : 0;

  return deltaX <= maxDistancePx && deltaY <= maxDistancePx;
}

function detectRiskPixelBounds(
  imageData: RgbaImageDataLike,
  colorTolerance: number
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  const width = imageData.width;
  const height = imageData.height;
  const totalPixels = width * height;
  const riskMask = new Uint8Array(totalPixels);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const alpha = imageData.data[index + 3] ?? 255;
      if (alpha < 20) {
        continue;
      }

      const red = imageData.data[index] ?? 0;
      const green = imageData.data[index + 1] ?? 0;
      const blue = imageData.data[index + 2] ?? 0;
      const matchedRiskLevel = classifyRiskLevelFromRgb([red, green, blue], colorTolerance);
      if (!matchedRiskLevel) {
        continue;
      }

      riskMask[y * width + x] = 1;
    }
  }

  const visited = new Uint8Array(totalPixels);
  const components: RiskPixelComponent[] = [];

  for (let startY = 0; startY < height; startY += 1) {
    for (let startX = 0; startX < width; startX += 1) {
      const startIndex = startY * width + startX;
      if (riskMask[startIndex] === 0 || visited[startIndex] === 1) {
        continue;
      }

      const stack: number[] = [startIndex];
      visited[startIndex] = 1;

      let area = 0;
      let minX = startX;
      let minY = startY;
      let maxX = startX;
      let maxY = startY;

      while (stack.length > 0) {
        const currentIndex = stack.pop();
        if (currentIndex === undefined) {
          continue;
        }

        const pixelX = currentIndex % width;
        const pixelY = Math.floor(currentIndex / width);
        area += 1;
        minX = Math.min(minX, pixelX);
        minY = Math.min(minY, pixelY);
        maxX = Math.max(maxX, pixelX);
        maxY = Math.max(maxY, pixelY);

        const neighbors: Array<readonly [number, number]> = [
          [pixelX + 1, pixelY],
          [pixelX - 1, pixelY],
          [pixelX, pixelY + 1],
          [pixelX, pixelY - 1]
        ];

        for (const [neighborX, neighborY] of neighbors) {
          if (neighborX < 0 || neighborX >= width || neighborY < 0 || neighborY >= height) {
            continue;
          }

          const neighborIndex = neighborY * width + neighborX;
          if (riskMask[neighborIndex] === 0 || visited[neighborIndex] === 1) {
            continue;
          }

          visited[neighborIndex] = 1;
          stack.push(neighborIndex);
        }
      }

      if (area > 0) {
        components.push({
          area,
          minX,
          minY,
          maxX,
          maxY
        });
      }
    }
  }

  if (components.length === 0) {
    return null;
  }

  const componentsWithoutLegend = components.filter(
    (component) => !isLikelyLegendComponent(component, width, height, totalPixels)
  );
  const candidateComponents = componentsWithoutLegend.length > 0 ? componentsWithoutLegend : components;

  candidateComponents.sort(
    (left, right) =>
      scoreComponentForCalibrationSeed(right, width, height) -
      scoreComponentForCalibrationSeed(left, width, height)
  );
  const primaryComponent = candidateComponents[0];
  if (!primaryComponent) {
    return null;
  }

  let mergedMinX = primaryComponent.minX;
  let mergedMinY = primaryComponent.minY;
  let mergedMaxX = primaryComponent.maxX;
  let mergedMaxY = primaryComponent.maxY;

  const mergeDistancePx = Math.max(10, Math.floor(Math.max(width, height) * 0.04));
  const minSecondaryComponentArea = Math.max(25, Math.floor(primaryComponent.area * 0.003));
  const softMergeDistancePx = Math.max(24, Math.floor(Math.max(width, height) * 0.18));

  const mergeCandidates = candidateComponents
    .slice(1)
    .sort((left, right) => right.area - left.area);

  for (const candidateComponent of mergeCandidates) {
    if (!candidateComponent) {
      continue;
    }

    if (candidateComponent.area < minSecondaryComponentArea) {
      continue;
    }

    const currentMergedBox: RiskPixelComponent = {
      area: 0,
      minX: mergedMinX,
      minY: mergedMinY,
      maxX: mergedMaxX,
      maxY: mergedMaxY
    };

    if (!areComponentBoxesNear(currentMergedBox, candidateComponent, mergeDistancePx)) {
      const expandedMergedBox: RiskPixelComponent = {
        area: 0,
        minX: mergedMinX - softMergeDistancePx,
        minY: mergedMinY - softMergeDistancePx,
        maxX: mergedMaxX + softMergeDistancePx,
        maxY: mergedMaxY + softMergeDistancePx
      };

      if (!areComponentBoxesNear(expandedMergedBox, candidateComponent, 0)) {
        continue;
      }
    }

    mergedMinX = Math.min(mergedMinX, candidateComponent.minX);
    mergedMinY = Math.min(mergedMinY, candidateComponent.minY);
    mergedMaxX = Math.max(mergedMaxX, candidateComponent.maxX);
    mergedMaxY = Math.max(mergedMaxY, candidateComponent.maxY);
  }

  return {
    minX: mergedMinX,
    minY: mergedMinY,
    maxX: mergedMaxX,
    maxY: mergedMaxY
  };
}

function normalizeCalibration(rawCalibration: ZoneCalibrationFile): ZoneImageCalibration | null {
  const iso2 = rawCalibration.iso2?.trim().toUpperCase();
  if (!iso2 || !/^[A-Z]{2}$/.test(iso2)) {
    return null;
  }

  const controlPoints = rawCalibration.controlPoints
    .map((controlPoint) => {
      const pixelX = controlPoint.pixel?.[0];
      const pixelY = controlPoint.pixel?.[1];
      const geoLng = controlPoint.geo?.[0];
      const geoLat = controlPoint.geo?.[1];
      if (
        !Number.isFinite(pixelX) ||
        !Number.isFinite(pixelY) ||
        !Number.isFinite(geoLng) ||
        !Number.isFinite(geoLat)
      ) {
        return null;
      }

      return {
        pixel: [pixelX, pixelY] as [number, number],
        geo: [geoLng, geoLat] as [number, number]
      };
    })
    .filter((controlPoint): controlPoint is { pixel: [number, number]; geo: [number, number] } =>
      controlPoint !== null
    );

  if (controlPoints.length < 4) {
    return null;
  }

  return {
    iso2,
    controlPoints,
    ...(Number.isFinite(rawCalibration.sampleStepPx) && (rawCalibration.sampleStepPx ?? 0) > 0
      ? { sampleStepPx: Math.floor(rawCalibration.sampleStepPx ?? DEFAULT_SAMPLE_STEP_AUTO) }
      : {}),
    ...(Number.isFinite(rawCalibration.colorTolerance) && (rawCalibration.colorTolerance ?? 0) > 0
      ? { colorTolerance: Math.floor(rawCalibration.colorTolerance ?? DEFAULT_COLOR_TOLERANCE_AUTO) }
      : {})
  };
}

async function resolveWebAppRootPath(): Promise<string> {
  if (webAppRootPathPromise) {
    return webAppRootPathPromise;
  }

  webAppRootPathPromise = (async () => {
    const candidatePaths = [process.cwd(), path.join(process.cwd(), "apps", "web")];
    for (const candidatePath of candidatePaths) {
      const dataPath = path.join(candidatePath, "public", "data");
      if (existsSync(dataPath)) {
        return candidatePath;
      }
    }

    return process.cwd();
  })();

  return webAppRootPathPromise;
}

async function loadWorldGeometryByIso2(): Promise<Map<string, CountryGeometry>> {
  if (worldGeometryByIso2Promise) {
    return worldGeometryByIso2Promise;
  }

  worldGeometryByIso2Promise = (async () => {
    const appRootPath = await resolveWebAppRootPath();
    const geoJsonFilePath = path.join(appRootPath, "public", "data", "ne_110m_admin_0_countries.geojson");
    const fileContents = await readFile(geoJsonFilePath, "utf8");
    const parsedGeoJson = JSON.parse(fileContents) as NaturalEarthFeatureCollection;

    const geometryByIso2 = new Map<string, CountryGeometry>();
    for (const feature of parsedGeoJson.features) {
      if (!feature.geometry) {
        continue;
      }

      if (feature.geometry.type !== "Polygon" && feature.geometry.type !== "MultiPolygon") {
        continue;
      }

      const iso2 = resolveIso2FromNaturalEarthFeature(feature.properties ?? undefined);
      if (!iso2) {
        continue;
      }

      geometryByIso2.set(iso2, feature.geometry as CountryGeometry);
    }

    return geometryByIso2;
  })();

  return worldGeometryByIso2Promise;
}

async function loadCalibrationFromFile(iso2: string): Promise<ZoneImageCalibration | null> {
  const appRootPath = await resolveWebAppRootPath();
  const calibrationFilePath = path.join(
    appRootPath,
    "public",
    "data",
    "zone-calibrations",
    `${iso2.toUpperCase()}.json`
  );

  if (!existsSync(calibrationFilePath)) {
    return null;
  }

  const fileContents = await readFile(calibrationFilePath, "utf8");
  const parsedCalibration = JSON.parse(fileContents) as ZoneCalibrationFile;
  return normalizeCalibration(parsedCalibration);
}

function buildAutoBoundingBoxCalibration(
  iso2: string,
  imageData: RgbaImageDataLike,
  countryBoundingBox: BoundingBox
): ZoneImageCalibration {
  const detectedRiskBounds = detectRiskPixelBounds(imageData, 90);
  const bounds = detectedRiskBounds
    ? {
        minX: detectedRiskBounds.minX,
        minY: detectedRiskBounds.minY,
        maxX: detectedRiskBounds.maxX,
        maxY: detectedRiskBounds.maxY
      }
    : {
        minX: 0,
        minY: 0,
        maxX: Math.max(1, imageData.width - 1),
        maxY: Math.max(1, imageData.height - 1)
      };

  return {
    iso2: iso2.toUpperCase(),
    sampleStepPx: DEFAULT_SAMPLE_STEP_AUTO,
    colorTolerance: DEFAULT_COLOR_TOLERANCE_AUTO,
    controlPoints: [
      { pixel: [bounds.minX, bounds.minY], geo: [countryBoundingBox.minLng, countryBoundingBox.maxLat] },
      { pixel: [bounds.maxX, bounds.minY], geo: [countryBoundingBox.maxLng, countryBoundingBox.maxLat] },
      { pixel: [bounds.maxX, bounds.maxY], geo: [countryBoundingBox.maxLng, countryBoundingBox.minLat] },
      { pixel: [bounds.minX, bounds.maxY], geo: [countryBoundingBox.minLng, countryBoundingBox.minLat] }
    ]
  };
}

async function fetchImageBuffer(url: string): Promise<Buffer> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "User-Agent": SCRAPER_USER_AGENT
      },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching image ${url}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } finally {
    clearTimeout(timeoutHandle);
  }
}

function decodeImageToRgba(buffer: Buffer): RgbaImageDataLike {
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;

  if (isPng) {
    const decodedPng = PNG.sync.read(buffer);
    return {
      width: decodedPng.width,
      height: decodedPng.height,
      data: decodedPng.data
    };
  }

  const isJpeg = buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8;
  if (isJpeg) {
    const decodedJpeg = jpeg.decode(buffer, {
      useTArray: true,
      tolerantDecoding: true
    });
    if (!decodedJpeg || !decodedJpeg.width || !decodedJpeg.height || !decodedJpeg.data) {
      throw new Error("Unable to decode JPEG image");
    }

    return {
      width: decodedJpeg.width,
      height: decodedJpeg.height,
      data: decodedJpeg.data
    };
  }

  throw new Error("Unsupported image format for zone map");
}

function getCacheKey(parts: string[]): string {
  return createHash("sha1").update(parts.join("|")).digest("hex");
}

function centroidFromRiskCellFeature(feature: RiskCellFeature): Point2D {
  const ring = feature.geometry.coordinates[0];
  if (!ring || ring.length < 4) {
    return [0, 0];
  }

  const first = ring[0];
  const second = ring[1];
  const third = ring[2];
  const fourth = ring[3];

  if (!first || !second || !third || !fourth) {
    return [0, 0];
  }

  return [
    ((first[0] ?? 0) + (second[0] ?? 0) + (third[0] ?? 0) + (fourth[0] ?? 0)) / 4,
    ((first[1] ?? 0) + (second[1] ?? 0) + (third[1] ?? 0) + (fourth[1] ?? 0)) / 4
  ];
}

interface InsideCountryCellsExtraction {
  featuresInsideCountry: RiskCellFeature[];
  insideWeights: RiskWeightsByLevel;
}

function collectInsideCountryCells(
  rawCells: RiskCellFeatureCollection,
  countryGeometry: CountryGeometry
): InsideCountryCellsExtraction {
  const featuresInsideCountry: RiskCellFeature[] = [];
  const insideWeights = createEmptyRiskWeightsByLevel();

  for (const feature of rawCells.features) {
    const centroid = centroidFromRiskCellFeature(feature);
    if (!isPointInsideCountryGeometry(centroid, countryGeometry)) {
      continue;
    }

    featuresInsideCountry.push(feature);
    insideWeights[feature.properties.risk_level] += 1;
  }

  return {
    featuresInsideCountry,
    insideWeights
  };
}

function thinFeatures(features: RiskCellFeature[], maxFeatures: number): RiskCellFeature[] {
  if (features.length <= maxFeatures) {
    return features;
  }

  // Last-resort safeguard when adaptive sampling still exceeds the payload budget.
  const stride = Math.ceil(features.length / maxFeatures);
  return features.filter((_, index) => index % stride === 0);
}

function toMultiPolygonCoordinates(geometry: CountryGeometry): number[][][][] {
  if (geometry.type === "Polygon") {
    return [geometry.coordinates as unknown as number[][][]];
  }

  return geometry.coordinates as unknown as number[][][][];
}

function mergeCountryGeometries(
  primaryGeometry: CountryGeometry,
  extensionGeometries: CountryGeometry[]
): CountryGeometry {
  const mergedCoordinates = [
    ...toMultiPolygonCoordinates(primaryGeometry),
    ...extensionGeometries.flatMap((geometry) => toMultiPolygonCoordinates(geometry))
  ];

  if (mergedCoordinates.length === 1) {
    return {
      type: "Polygon",
      coordinates: mergedCoordinates[0] ?? []
    };
  }

  return {
    type: "MultiPolygon",
    coordinates: mergedCoordinates
  };
}

async function loadCountryGeometry(iso2: string): Promise<CountryGeometry | null> {
  const geometryByIso2 = await loadWorldGeometryByIso2();
  const normalizedIso2 = iso2.toUpperCase();
  const primaryGeometry = geometryByIso2.get(normalizedIso2);
  if (!primaryGeometry) {
    return null;
  }

  const extensionIso2Codes = GEOMETRY_EXTENSIONS_BY_ISO2[normalizedIso2] ?? [];
  if (extensionIso2Codes.length === 0) {
    return primaryGeometry;
  }

  const extensionGeometries = extensionIso2Codes
    .map((extensionIso2) => geometryByIso2.get(extensionIso2))
    .filter((geometry): geometry is CountryGeometry => Boolean(geometry));
  if (extensionGeometries.length === 0) {
    return primaryGeometry;
  }

  return mergeCountryGeometries(primaryGeometry, extensionGeometries);
}

function resolveSampleStepOverride(requestedStep: number | null): number | undefined {
  if (requestedStep === null) {
    return undefined;
  }

  if (!Number.isFinite(requestedStep) || requestedStep <= 0) {
    return undefined;
  }

  return Math.max(1, Math.floor(requestedStep));
}

export async function inferPreciseCountryRiskFromZoneMap(options: {
  iso2: string;
  zoneMapImageUrl: string;
  sampleStepOverride?: number | null;
}): Promise<PreciseCountryRiskResult | null> {
  const iso2 = options.iso2.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(iso2)) {
    return null;
  }

  if (!/^https?:\/\//i.test(options.zoneMapImageUrl)) {
    return null;
  }

  const sampleStepOverride = resolveSampleStepOverride(options.sampleStepOverride ?? null);
  const riskCacheKey = getCacheKey([
    "risk",
    iso2,
    options.zoneMapImageUrl,
    sampleStepOverride ? String(sampleStepOverride) : "default"
  ]);
  const now = Date.now();
  const cachedRisk = preciseRiskCache.get(riskCacheKey);
  if (cachedRisk && cachedRisk.expiresAt > now) {
    return cachedRisk.result;
  }

  const countryGeometry = await loadCountryGeometry(iso2);
  if (!countryGeometry) {
    return null;
  }

  const countryBoundingBox = computeGeometryBoundingBox(countryGeometry);
  if (!countryBoundingBox) {
    return null;
  }

  const imageBuffer = await fetchImageBuffer(options.zoneMapImageUrl);
  const imageData = decodeImageToRgba(imageBuffer);

  const manualCalibration = await loadCalibrationFromFile(iso2);
  const calibration = manualCalibration ?? buildAutoBoundingBoxCalibration(iso2, imageData, countryBoundingBox);
  if (sampleStepOverride) {
    calibration.sampleStepPx = sampleStepOverride;
  }

  const extractedSamples = extractRiskSamplesFromImage(imageData, calibration);

  const insideWeights = createEmptyRiskWeightsByLevel();
  let insideMatchedSamplesCount = 0;
  for (const sample of extractedSamples.samples) {
    if (!isPointInsideCountryGeometry(sample.geoCenter, countryGeometry)) {
      continue;
    }

    insideWeights[sample.riskLevel] += sample.weight;
    insideMatchedSamplesCount += 1;
  }

  const dominantInsideRisk = resolveDominantRiskLevelFromWeights(insideWeights, "least_severe");
  const dominantRiskLevel = dominantInsideRisk ?? extractedSamples.dominantRiskLevel;
  const insideWeightTotal =
    insideWeights.normal +
    insideWeights.vigilance_renforcee +
    insideWeights.deconseille_sauf_raison +
    insideWeights.formellement_deconseille;
  const totalWeight =
    extractedSamples.riskWeightByLevel.normal +
    extractedSamples.riskWeightByLevel.vigilance_renforcee +
    extractedSamples.riskWeightByLevel.deconseille_sauf_raison +
    extractedSamples.riskWeightByLevel.formellement_deconseille;

  const result: PreciseCountryRiskResult = {
    iso2,
    dominantRiskLevel,
    riskWeightsByLevel: insideWeightTotal > 0 ? insideWeights : extractedSamples.riskWeightByLevel,
    insideMatchedSamplesCount,
    totalMatchedSamplesCount: extractedSamples.samples.length,
    unmatchedSamplesCount: extractedSamples.unmatchedSamplesCount,
    insideCoverageRatio: totalWeight > 0 ? insideWeightTotal / totalWeight : 0,
    calibrationMode: manualCalibration ? "manual" : "auto_bbox",
    calibration
  };

  preciseRiskCache.set(riskCacheKey, {
    expiresAt: now + PRECISION_CACHE_TTL_MS,
    result
  });

  return result;
}

export async function getPreciseCountryZoneCells(options: {
  iso2: string;
  zoneMapImageUrl: string;
  sampleStepOverride?: number | null;
  maxFeatures?: number;
}): Promise<PreciseCountryZoneCellsResult | null> {
  const iso2 = options.iso2.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(iso2)) {
    return null;
  }

  if (!/^https?:\/\//i.test(options.zoneMapImageUrl)) {
    return null;
  }

  const sampleStepOverride = resolveSampleStepOverride(options.sampleStepOverride ?? null);
  const maxFeatures = Math.max(500, options.maxFeatures ?? DEFAULT_MAX_FEATURES);
  const cacheKey = getCacheKey([
    "zones",
    iso2,
    options.zoneMapImageUrl,
    sampleStepOverride ? String(sampleStepOverride) : "default",
    String(maxFeatures)
  ]);
  const now = Date.now();
  const cachedCells = preciseZoneCellsCache.get(cacheKey);
  if (cachedCells && cachedCells.expiresAt > now) {
    return cachedCells.result;
  }

  const countryGeometry = await loadCountryGeometry(iso2);
  if (!countryGeometry) {
    return null;
  }

  const countryBoundingBox = computeGeometryBoundingBox(countryGeometry);
  if (!countryBoundingBox) {
    return null;
  }

  const imageBuffer = await fetchImageBuffer(options.zoneMapImageUrl);
  const imageData = decodeImageToRgba(imageBuffer);

  const manualCalibration = await loadCalibrationFromFile(iso2);
  const calibration = manualCalibration ?? buildAutoBoundingBoxCalibration(iso2, imageData, countryBoundingBox);
  if (sampleStepOverride) {
    calibration.sampleStepPx = sampleStepOverride;
  }

  let effectiveCalibration = calibration;
  let rawCells = buildRiskCellFeatureCollection(imageData, effectiveCalibration);
  let { featuresInsideCountry, insideWeights } = collectInsideCountryCells(rawCells, countryGeometry);

  if (!sampleStepOverride && featuresInsideCountry.length > maxFeatures) {
    let guard = 0;
    while (featuresInsideCountry.length > maxFeatures && guard < 8) {
      const currentSampleStep = Math.max(
        1,
        Math.floor(effectiveCalibration.sampleStepPx ?? DEFAULT_SAMPLE_STEP_AUTO)
      );
      if (currentSampleStep >= MAX_ADAPTIVE_SAMPLE_STEP) {
        break;
      }

      const cellRatio = featuresInsideCountry.length / maxFeatures;
      const growthFactor = cellRatio >= 5 ? 1.8 : cellRatio >= 3 ? 1.6 : cellRatio >= 2 ? 1.45 : 1.3;
      const nextSampleStep = Math.min(
        MAX_ADAPTIVE_SAMPLE_STEP,
        Math.max(currentSampleStep + 1, Math.ceil(currentSampleStep * growthFactor))
      );

      if (nextSampleStep <= currentSampleStep) {
        break;
      }

      effectiveCalibration = {
        ...effectiveCalibration,
        sampleStepPx: nextSampleStep
      };
      rawCells = buildRiskCellFeatureCollection(imageData, effectiveCalibration);
      ({ featuresInsideCountry, insideWeights } = collectInsideCountryCells(rawCells, countryGeometry));
      guard += 1;
    }
  }

  const dominantRiskLevel = resolveDominantRiskLevelFromWeights(insideWeights, "least_severe");
  const displayedFeatures =
    featuresInsideCountry.length > maxFeatures
      ? thinFeatures(featuresInsideCountry, maxFeatures)
      : featuresInsideCountry;
  const result: PreciseCountryZoneCellsResult = {
    iso2,
    dominantRiskLevel,
    riskWeightsByLevel: insideWeights,
    insideMatchedCellsCount: featuresInsideCountry.length,
    totalCellsCount: rawCells.features.length,
    calibrationMode: manualCalibration ? "manual" : "auto_bbox",
    calibration: effectiveCalibration,
    zonesGeoJson: {
      type: "FeatureCollection",
      features: displayedFeatures
    }
  };

  preciseZoneCellsCache.set(cacheKey, {
    key: cacheKey,
    expiresAt: now + PRECISION_CACHE_TTL_MS,
    result
  });

  return result;
}
