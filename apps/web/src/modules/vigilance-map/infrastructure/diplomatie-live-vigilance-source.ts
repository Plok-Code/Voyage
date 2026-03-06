import { decode } from "he";

import type { RiskLevel, VigilanceCountry, VigilanceZoneRisk } from "@pays/domain";

import type { VigilanceCountryReference } from "../domain/vigilance-map-geometry";
import { getDiplomatieCountryReferences } from "./diplomatie-map-features";
import { inferPreciseCountryRiskFromZoneMap } from "./zone-map-precision";
import {
  buildRobotsPolicy,
  createStrictRobotsFallbackPolicy,
  type RobotsPolicy
} from "./robots-txt";

const DIPLOMATIE_BASE_URL = "https://www.diplomatie.gouv.fr";
const DIPLOMATIE_ROBOTS_TXT_URL = `${DIPLOMATIE_BASE_URL}/robots.txt`;
const DIPLOMATIE_COUNTRY_FEED_URL = `${DIPLOMATIE_BASE_URL}/spip.php?page=backend_fcv&lang=fr`;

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

const LIVE_DATA_CACHE_TTL_MS = readPositiveIntegerEnv("VIGILANCE_CACHE_TTL_MS", 5 * 60 * 1000);
const ROBOTS_POLICY_CACHE_TTL_MS = readPositiveIntegerEnv("VIGILANCE_ROBOTS_CACHE_TTL_MS", 12 * 60 * 60 * 1000);
const FETCH_TIMEOUT_MS = readPositiveIntegerEnv("VIGILANCE_FETCH_TIMEOUT_MS", 25_000);
const MAX_CONCURRENT_FETCHES = readPositiveIntegerEnv("VIGILANCE_FETCH_CONCURRENCY", 4);
const MAX_INCREMENTAL_COUNTRIES = readPositiveIntegerEnv("VIGILANCE_INCREMENTAL_COUNTRIES_MAX", 30);
const INCREMENTAL_FALLBACK_COUNTRIES = readPositiveIntegerEnv("VIGILANCE_INCREMENTAL_FALLBACK_COUNT", 8);
const VIGILANCE_TEXT_WINDOW_LENGTH = 3600;
const SCRAPER_USER_AGENT =
  process.env.VIGILANCE_SCRAPER_USER_AGENT?.trim() ||
  "PaysPlatformBot/1.0 (+https://www.diplomatie.gouv.fr)";
const MIN_REQUEST_DELAY_MS = readPositiveIntegerEnv("VIGILANCE_MIN_REQUEST_DELAY_MS", 1_000);
const ENABLE_IMAGE_PRECISION = (() => {
  const rawValue = process.env.VIGILANCE_IMAGE_PRECISION_ENABLED;
  if (!rawValue) {
    return true;
  }

  const normalizedValue = rawValue.trim().toLowerCase();
  return normalizedValue !== "0" && normalizedValue !== "false" && normalizedValue !== "no";
})();
const IMAGE_PRECISION_MIN_COVERAGE_PERCENT = readPositiveIntegerEnv(
  "VIGILANCE_IMAGE_PRECISION_MIN_COVERAGE_PERCENT",
  5
);
const IMAGE_PRECISION_SAMPLE_STEP_OVERRIDE = (() => {
  const rawValue = process.env.VIGILANCE_IMAGE_PRECISION_SAMPLE_STEP;
  if (!rawValue) {
    return null;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return null;
  }

  return Math.floor(parsedValue);
})();
const FIRST_RESPONSE_TIMEOUT_MS = readPositiveIntegerEnv("VIGILANCE_FIRST_RESPONSE_TIMEOUT_MS", 2_500);

const RISK_LEVEL_SEVERITY: Record<RiskLevel, number> = {
  normal: 0,
  vigilance_renforcee: 1,
  deconseille_sauf_raison: 2,
  formellement_deconseille: 3
};
const RISK_LEVELS: RiskLevel[] = [
  "normal",
  "vigilance_renforcee",
  "deconseille_sauf_raison",
  "formellement_deconseille"
];

type RefreshMode = "full" | "incremental";
type CountryReferences = VigilanceCountryReference[];

interface LiveDatasetCache {
  generatedAt: string;
  expiresAt: number;
  countries: VigilanceCountry[];
}

interface CountryPageSnapshot {
  nameFr: string | null;
  lastUpdated: string | null;
  riskLevel: RiskLevel;
  zoneRisks: VigilanceZoneRisk[];
  hasMixedRisks: boolean;
  zoneMapImageUrl: string | null;
}

interface CountryFetchResult {
  iso2: string;
  status: "ok" | "failed" | "blocked_by_robots";
  snapshot: CountryPageSnapshot | null;
}

interface RobotsPolicyCache {
  fetchedAt: string;
  expiresAt: number;
  policy: RobotsPolicy;
}

interface IncrementalTargetsResult {
  references: CountryReferences;
  feedCandidatesCount: number;
  feedFetchedAt: string | null;
}

interface LiveBuildResult {
  dataset: LiveDatasetCache;
  report: LiveVigilanceRefreshReport;
}

export interface LiveVigilanceRefreshReport {
  generatedAt: string;
  mode: RefreshMode;
  targetCountriesCount: number;
  refreshedCountriesCount: number;
  failedCountriesCount: number;
  skippedByRobotsCount: number;
  countriesCount: number;
  durationMs: number;
  robotsFetchedAt: string;
  robotsCrawlDelayMs: number;
  feedCandidatesCount: number;
  feedFetchedAt: string | null;
}

export interface LiveVigilanceStatus {
  hasCachedDataset: boolean;
  generatedAt: string | null;
  expiresAt: string | null;
  countriesCount: number;
  isRefreshing: boolean;
  lastRefreshReport: LiveVigilanceRefreshReport | null;
}

let cachedDataset: LiveDatasetCache | null = null;
let inflightDatasetPromise: Promise<LiveBuildResult> | null = null;
let robotsPolicyCache: RobotsPolicyCache | null = null;
let inflightRobotsPolicyPromise: Promise<RobotsPolicyCache> | null = null;
let lastRefreshReport: LiveVigilanceRefreshReport | null = null;

let crawlQueue: Promise<void> = Promise.resolve();
let nextAllowedRequestAt = 0;

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

function clampIsoDate(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!isoMatch) {
    return null;
  }

  const [, year, month, day] = isoMatch;
  if (!year || !month || !day) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

function toPlainText(html: string): string {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function toSearchableText(html: string): string {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");

  const decoded = decode(withoutScripts);
  return decoded
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function readHeadingTitle(html: string): string | null {
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const headingContent = h1Match?.[1];
  if (!headingContent) {
    return null;
  }

  const plainText = toPlainText(headingContent);
  return plainText.length > 0 ? plainText : null;
}

function detectRiskLevelFromText(normalizedText: string): RiskLevel | null {
  if (
    /zones?\s+formellement\s+deconseille(?:es|e)?/.test(normalizedText) ||
    /formellement\s+deconseille(?:es|e)?/.test(normalizedText) ||
    /zone\s+rouge/.test(normalizedText)
  ) {
    return "formellement_deconseille";
  }

  if (
    /zones?\s+deconseille(?:es|e)?\s+sauf\s+raison\s+imperative/.test(normalizedText) ||
    /deconseille(?:es|e)?\s+sauf\s+raison\s+imperative/.test(normalizedText) ||
    /fortement\s+deconseille(?:es|e)?/.test(normalizedText) ||
    /zone\s+orange/.test(normalizedText)
  ) {
    return "deconseille_sauf_raison";
  }

  if (
    /zones?\s+de\s+vigilance\s+renforcee/.test(normalizedText) ||
    /vigilance\s+renforcee/.test(normalizedText) ||
    /zone\s+jaune/.test(normalizedText)
  ) {
    return "vigilance_renforcee";
  }

  if (
    /zones?\s+de\s+vigilance\s+normale/.test(normalizedText) ||
    /vigilance\s+normale/.test(normalizedText) ||
    /zone\s+verte?/.test(normalizedText) ||
    /pays\s+les?\s+plus\s+surs?/.test(normalizedText) ||
    /ensemble\s+du\s+territoire\s+est\s+place\s+en\s+vigilance\s+normale/.test(normalizedText)
  ) {
    return "normal";
  }

  return null;
}

function inferRiskLevelFromText(normalizedText: string): RiskLevel {
  return detectRiskLevelFromText(normalizedText) ?? "normal";
}

function extractVigilanceTextWindow(normalizedText: string): string {
  const anchorIndex = normalizedText.search(/zones?\s+(?:de|des)\s+vigilance/);
  if (anchorIndex === -1) {
    return normalizedText;
  }

  return normalizedText.slice(anchorIndex, anchorIndex + VIGILANCE_TEXT_WINDOW_LENGTH);
}

function extractVigilanceSectionHtml(html: string): string | null {
  const sectionMatch = html.match(
    /<h([1-6])[^>]*>\s*(?:carte\s+des?\s+)?zones?\s+(?:de|des)\s+vigilance\s*<\/h\1>([\s\S]*?)(?=<h[1-3][^>]*>|<\/article>|<\/main>|<footer|$)/i
  );

  const sectionHtml = sectionMatch?.[2];
  return sectionHtml && sectionHtml.length > 0 ? sectionHtml : null;
}

function sanitizeZoneLabel(label: string): string {
  return label
    .replace(/\s*\(en\s+(rouge|orange|jaune|vert)[^)]+\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function summarizeZoneLabelFromListItemText(plainText: string): string {
  const sentence = plainText.split(/[.;:]/, 1)[0] ?? plainText;
  const compact = sentence.replace(/\s+/g, " ").trim();
  const words = compact.split(" ").filter(Boolean);
  const shortLabel = words.slice(0, 16).join(" ");
  const hasBeenTruncated = words.length > 16;
  const candidateLabel = hasBeenTruncated ? `${shortLabel}...` : shortLabel;
  return sanitizeZoneLabel(candidateLabel);
}

function addZoneRiskEntry(
  zoneRisks: VigilanceZoneRisk[],
  seenZoneLabels: Set<string>,
  zoneLabel: string,
  riskLevel: RiskLevel
): void {
  const zoneLabelKey = zoneLabel.toLowerCase();
  if (seenZoneLabels.has(zoneLabelKey)) {
    return;
  }

  seenZoneLabels.add(zoneLabelKey);
  zoneRisks.push({
    label: zoneLabel,
    riskLevel
  });
}

function extractZoneRisksFromHeadings(
  sectionHtml: string,
  zoneRisks: VigilanceZoneRisk[],
  seenZoneLabels: Set<string>
): void {
  const headingMatches = sectionHtml.matchAll(/<h([4-6])[^>]*>([\s\S]*?)<\/h\1>/gi);
  let currentRiskLevel: RiskLevel | null = null;

  for (const headingMatch of headingMatches) {
    const rawHeadingText = headingMatch[2];
    if (!rawHeadingText) {
      continue;
    }

    const plainHeadingText = toPlainText(rawHeadingText);
    if (plainHeadingText.length === 0) {
      continue;
    }

    const normalizedHeadingText = toSearchableText(plainHeadingText);
    const headingRiskLevel = detectRiskLevelFromText(normalizedHeadingText);
    if (headingRiskLevel !== null) {
      currentRiskLevel = headingRiskLevel;
      continue;
    }

    if (currentRiskLevel === null) {
      continue;
    }

    const zoneLabel = sanitizeZoneLabel(plainHeadingText);
    if (zoneLabel.length === 0) {
      continue;
    }

    addZoneRiskEntry(zoneRisks, seenZoneLabels, zoneLabel, currentRiskLevel);
  }
}

function inferRiskLevelFromZoneBlock(normalizedText: string): RiskLevel | null {
  const detectedRiskLevel = detectRiskLevelFromText(normalizedText);
  if (detectedRiskLevel !== null) {
    return detectedRiskLevel;
  }

  if (
    /deconseille(?:es|e)?\s+(?:de|d')\s+se\s+rendre/.test(normalizedText) ||
    /deconseille(?:es|e)?\s+de\s+voyager/.test(normalizedText)
  ) {
    return "deconseille_sauf_raison";
  }

  if (
    /(?:faire\s+preuve\s+d.?une?\s+)?grande\s+vigilance/.test(normalizedText) ||
    /vigilance\s+particuliere/.test(normalizedText) ||
    /recommande(?:e|es)?\s+d.?eviter/.test(normalizedText) ||
    /recommande(?:e|es)?\s+de\s+se\s+renseigner/.test(normalizedText) ||
    /important\s+de\s+se\s+renseigner/.test(normalizedText) ||
    /vivement\s+conseille(?:e|es)?/.test(normalizedText) ||
    /(?:^|\s)eviter(?:\s|$)/.test(normalizedText)
  ) {
    return "vigilance_renforcee";
  }

  return null;
}

function getDominantRiskLevelFromCounts(
  riskCounts: Record<RiskLevel, number>,
  options: { tieBreak: "least_severe" | "most_severe" }
): RiskLevel | null {
  let maxCount = 0;
  for (const riskLevel of RISK_LEVELS) {
    maxCount = Math.max(maxCount, riskCounts[riskLevel]);
  }

  if (maxCount <= 0) {
    return null;
  }

  const tiedRiskLevels = RISK_LEVELS.filter((riskLevel) => riskCounts[riskLevel] === maxCount);
  if (tiedRiskLevels.length === 1) {
    return tiedRiskLevels[0] ?? null;
  }

  if (options.tieBreak === "least_severe") {
    return tiedRiskLevels.reduce<RiskLevel>((selectedRiskLevel, currentRiskLevel) => {
      if (RISK_LEVEL_SEVERITY[currentRiskLevel] < RISK_LEVEL_SEVERITY[selectedRiskLevel]) {
        return currentRiskLevel;
      }
      return selectedRiskLevel;
    }, tiedRiskLevels[0] ?? "normal");
  }

  return tiedRiskLevels.reduce<RiskLevel>((selectedRiskLevel, currentRiskLevel) => {
    if (RISK_LEVEL_SEVERITY[currentRiskLevel] > RISK_LEVEL_SEVERITY[selectedRiskLevel]) {
      return currentRiskLevel;
    }
    return selectedRiskLevel;
  }, tiedRiskLevels[0] ?? "normal");
}

function inferDominantRiskLevelFromPlainText(
  plainText: string,
  options: { tieBreak: "least_severe" | "most_severe" }
): RiskLevel | null {
  const riskCounts: Record<RiskLevel, number> = {
    normal: 0,
    vigilance_renforcee: 0,
    deconseille_sauf_raison: 0,
    formellement_deconseille: 0
  };

  const textChunks = plainText
    .split(/[.!?;:\n\r]+/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0);

  for (const textChunk of textChunks) {
    const detectedRiskLevel = inferRiskLevelFromZoneBlock(toSearchableText(textChunk));
    if (detectedRiskLevel !== null) {
      riskCounts[detectedRiskLevel] += 1;
    }
  }

  if (textChunks.length === 0) {
    const wholeTextRiskLevel = inferRiskLevelFromZoneBlock(toSearchableText(plainText));
    if (wholeTextRiskLevel === null) {
      return null;
    }
    riskCounts[wholeTextRiskLevel] += 1;
  }

  return getDominantRiskLevelFromCounts(riskCounts, options);
}

function extractZoneRisksFromHeadingBlocks(
  sectionHtml: string,
  zoneRisks: VigilanceZoneRisk[],
  seenZoneLabels: Set<string>
): void {
  const headingBlockMatches = sectionHtml.matchAll(
    /<h([4-6])[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[4-6][^>]*>|$)/gi
  );

  for (const headingBlockMatch of headingBlockMatches) {
    const rawHeadingText = headingBlockMatch[2];
    if (!rawHeadingText) {
      continue;
    }

    const zoneLabel = sanitizeZoneLabel(toPlainText(rawHeadingText));
    if (zoneLabel.length === 0) {
      continue;
    }

    const normalizedHeadingText = toSearchableText(zoneLabel);
    if (
      /^zones?\s+(?:formellement\s+deconseille(?:es|e)?|deconseille(?:es|e)?\s+sauf\s+raison\s+imperative|de\s+vigilance\s+renforcee|de\s+vigilance\s+normale)/.test(
        normalizedHeadingText
      )
    ) {
      continue;
    }

    const blockHtml = headingBlockMatch[3] ?? "";
    const blockPlainText = `${zoneLabel}. ${toPlainText(blockHtml)}`;
    const riskLevel = inferDominantRiskLevelFromPlainText(blockPlainText, {
      tieBreak: "least_severe"
    });
    if (riskLevel === null) {
      continue;
    }

    addZoneRiskEntry(zoneRisks, seenZoneLabels, zoneLabel, riskLevel);
  }
}

function extractZoneRisksFromListItems(
  sectionHtml: string,
  zoneRisks: VigilanceZoneRisk[],
  seenZoneLabels: Set<string>
): void {
  const listItemMatches = sectionHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi);

  for (const listItemMatch of listItemMatches) {
    const rawListItemText = listItemMatch[1];
    if (!rawListItemText) {
      continue;
    }

    const plainListItemText = toPlainText(rawListItemText);
    if (plainListItemText.length === 0) {
      continue;
    }

    const normalizedListItemText = toSearchableText(plainListItemText);
    const listItemRiskLevel = inferRiskLevelFromZoneBlock(normalizedListItemText);
    if (listItemRiskLevel === null) {
      continue;
    }

    const zoneLabel = summarizeZoneLabelFromListItemText(plainListItemText);
    if (zoneLabel.length === 0) {
      continue;
    }

    addZoneRiskEntry(zoneRisks, seenZoneLabels, zoneLabel, listItemRiskLevel);
  }
}

function toAbsoluteDiplomatieUrl(rawPath: string): string | null {
  const decodedPath = decode(rawPath).replace(/&amp;/g, "&").trim();
  if (decodedPath.length === 0 || decodedPath.startsWith("data:")) {
    return null;
  }

  if (/^https?:\/\//i.test(decodedPath)) {
    return decodedPath;
  }

  if (decodedPath.startsWith("//")) {
    return `https:${decodedPath}`;
  }

  if (decodedPath.startsWith("/")) {
    return `${DIPLOMATIE_BASE_URL}${decodedPath}`;
  }

  return `${DIPLOMATIE_BASE_URL}/${decodedPath.replace(/^[./]+/, "")}`;
}

function scoreZoneMapImageUrl(imageUrl: string, contextWindow: string | null = null): number {
  const normalizedImageUrl = imageUrl.toLowerCase();
  const normalizedContext = contextWindow?.toLowerCase() ?? "";

  let score = 0;
  if (normalizedImageUrl.includes("/img/")) {
    score += 50;
  }
  if (
    normalizedImageUrl.includes("-fcv") ||
    normalizedImageUrl.includes("_fcv") ||
    /\bfcv\b/.test(normalizedImageUrl)
  ) {
    score += 60;
  }
  if (normalizedImageUrl.includes("vigilance")) {
    score += 15;
  }
  if (normalizedImageUrl.includes("zone")) {
    score += 10;
  }
  if (normalizedImageUrl.includes("/local/cache-vignettes/")) {
    score -= 50;
  }
  if (
    normalizedImageUrl.includes("logo") ||
    normalizedImageUrl.includes("favicon") ||
    normalizedImageUrl.includes("visuel_defaut")
  ) {
    score -= 80;
  }

  if (/\/img\/jpg\/\d{8}_.+fcv/i.test(imageUrl)) {
    score += 25;
  }

  if (normalizedContext.length > 0) {
    if (
      normalizedContext.includes("zone de vigilance") ||
      normalizedContext.includes("zones de vigilance")
    ) {
      score += 45;
    }
    if (normalizedContext.includes("carte")) {
      score += 15;
    }
    if (normalizedContext.includes("fcv")) {
      score += 20;
    }
    if (
      normalizedContext.includes("logo") ||
      normalizedContext.includes("visuel_defaut") ||
      normalizedContext.includes("picto")
    ) {
      score -= 40;
    }
  }

  return score;
}

function pickZoneMapImageUrlFromHtml(html: string): string | null {
  const imageCandidates = html.matchAll(
    /(?:href|src)\s*=\s*["']([^"']+\.(?:jpe?g|png|gif)(?:\?[^"']*)?)["']/gi
  );

  let bestImageUrl: string | null = null;
  let bestImageScore = Number.NEGATIVE_INFINITY;
  const seenCandidates = new Set<string>();

  for (const imageCandidateMatch of imageCandidates) {
    const rawImagePath = imageCandidateMatch[1];
    if (!rawImagePath) {
      continue;
    }

    const normalizedImageUrl = toAbsoluteDiplomatieUrl(rawImagePath);
    if (!normalizedImageUrl) {
      continue;
    }

    const candidateKey = normalizedImageUrl.toLowerCase();
    if (seenCandidates.has(candidateKey)) {
      continue;
    }
    seenCandidates.add(candidateKey);

    const matchIndex = imageCandidateMatch.index ?? -1;
    const candidateContext =
      matchIndex >= 0
        ? html.slice(
            Math.max(0, matchIndex - 220),
            Math.min(html.length, matchIndex + (imageCandidateMatch[0]?.length ?? 0) + 280)
          )
        : null;
    const candidateScore = scoreZoneMapImageUrl(normalizedImageUrl, candidateContext);
    if (candidateScore > bestImageScore) {
      bestImageScore = candidateScore;
      bestImageUrl = normalizedImageUrl;
    }
  }

  return bestImageScore >= 10 ? bestImageUrl : null;
}

function extractZoneMapImageUrlFromSectionHtml(sectionHtml: string): string | null {
  return pickZoneMapImageUrlFromHtml(sectionHtml);
}

function extractZoneMapImageUrlFromHtml(html: string): string | null {
  return pickZoneMapImageUrlFromHtml(html);
}

function extractZoneRisksFromSectionHtml(sectionHtml: string): VigilanceZoneRisk[] {
  const zoneRisks: VigilanceZoneRisk[] = [];
  const seenZoneLabels = new Set<string>();

  extractZoneRisksFromHeadings(sectionHtml, zoneRisks, seenZoneLabels);
  extractZoneRisksFromHeadingBlocks(sectionHtml, zoneRisks, seenZoneLabels);
  extractZoneRisksFromListItems(sectionHtml, zoneRisks, seenZoneLabels);

  return zoneRisks;
}

export function inferCountryRiskLevelFromZoneRisks(zoneRisks: VigilanceZoneRisk[]): RiskLevel {
  const riskCounts: Record<RiskLevel, number> = {
    normal: 0,
    vigilance_renforcee: 0,
    deconseille_sauf_raison: 0,
    formellement_deconseille: 0
  };

  for (const zoneRisk of zoneRisks) {
    riskCounts[zoneRisk.riskLevel] += 1;
  }

  return (
    getDominantRiskLevelFromCounts(riskCounts, {
      tieBreak: "least_severe"
    }) ?? "normal"
  );
}

export function inferRiskLevelFromHtml(html: string): RiskLevel {
  const vigilanceSectionHtml = extractVigilanceSectionHtml(html);
  const normalizedText = toSearchableText(vigilanceSectionHtml ?? html);
  const vigilanceText = vigilanceSectionHtml ? normalizedText : extractVigilanceTextWindow(normalizedText);
  return inferRiskLevelFromText(vigilanceText);
}

export function extractZoneDetailsFromHtml(html: string): {
  zoneRisks: VigilanceZoneRisk[];
  hasMixedRisks: boolean;
  zoneMapImageUrl: string | null;
} {
  const vigilanceSectionHtml = extractVigilanceSectionHtml(html);
  if (!vigilanceSectionHtml) {
    return {
      zoneRisks: [],
      hasMixedRisks: false,
      zoneMapImageUrl: extractZoneMapImageUrlFromHtml(html)
    };
  }

  const zoneRisks = extractZoneRisksFromSectionHtml(vigilanceSectionHtml);
  const hasMixedRisks = new Set(zoneRisks.map((zoneRisk) => zoneRisk.riskLevel)).size > 1;
  const zoneMapImageUrl =
    extractZoneMapImageUrlFromSectionHtml(vigilanceSectionHtml) ?? extractZoneMapImageUrlFromHtml(html);

  return {
    zoneRisks,
    hasMixedRisks,
    zoneMapImageUrl
  };
}

async function parseCountryPage(iso2: string, html: string): Promise<CountryPageSnapshot> {
  const dateMatch = html.match(/<time[^>]*pubdate="([^"]+)"/i);
  const lastUpdated = clampIsoDate(dateMatch?.[1] ?? null);
  const zoneDetails = extractZoneDetailsFromHtml(html);
  let riskLevel =
    zoneDetails.zoneRisks.length > 0
      ? inferCountryRiskLevelFromZoneRisks(zoneDetails.zoneRisks)
      : inferRiskLevelFromHtml(html);

  if (ENABLE_IMAGE_PRECISION && zoneDetails.zoneMapImageUrl) {
    try {
      const preciseRiskResult = await inferPreciseCountryRiskFromZoneMap({
        iso2,
        zoneMapImageUrl: zoneDetails.zoneMapImageUrl,
        sampleStepOverride: IMAGE_PRECISION_SAMPLE_STEP_OVERRIDE
      });

      if (preciseRiskResult?.dominantRiskLevel) {
        const minimumCoverageRatio = IMAGE_PRECISION_MIN_COVERAGE_PERCENT / 100;
        const insideWeightByLevel = preciseRiskResult.riskWeightsByLevel;
        const insideWeightTotal =
          insideWeightByLevel.normal +
          insideWeightByLevel.vigilance_renforcee +
          insideWeightByLevel.deconseille_sauf_raison +
          insideWeightByLevel.formellement_deconseille;
        const dominantWeight =
          insideWeightByLevel[preciseRiskResult.dominantRiskLevel] ?? 0;
        const dominantShare = insideWeightTotal > 0 ? dominantWeight / insideWeightTotal : 0;
        const hasEnoughImageEvidence =
          preciseRiskResult.insideCoverageRatio >= minimumCoverageRatio ||
          preciseRiskResult.insideMatchedSamplesCount >= 180;

        if (
          hasEnoughImageEvidence &&
          dominantShare >= 0.35
        ) {
          riskLevel = preciseRiskResult.dominantRiskLevel;
        }
      }
    } catch {
      // Keep text-based inference if image precision pipeline fails for a country.
    }
  }

  return {
    nameFr: readHeadingTitle(html),
    lastUpdated,
    riskLevel,
    zoneRisks: zoneDetails.zoneRisks,
    hasMixedRisks: zoneDetails.hasMixedRisks,
    zoneMapImageUrl: zoneDetails.zoneMapImageUrl
  };
}

async function enqueueRequestSlot(crawlDelayMs: number): Promise<void> {
  const safeDelayMs = Math.max(MIN_REQUEST_DELAY_MS, crawlDelayMs);
  const previousTask = crawlQueue;

  const nextTask = previousTask.then(async () => {
    const waitForMs = Math.max(0, nextAllowedRequestAt - Date.now());
    if (waitForMs > 0) {
      await sleep(waitForMs);
    }
    nextAllowedRequestAt = Date.now() + safeDelayMs;
  });

  crawlQueue = nextTask.catch(() => undefined);
  await nextTask;
}

async function fetchWithTimeout(
  url: string,
  options: {
    respectCrawlDelay?: boolean;
    crawlDelayMs?: number;
    acceptHeader?: string;
  } = {}
): Promise<string> {
  if (options.respectCrawlDelay) {
    await enqueueRequestSlot(options.crawlDelayMs ?? MIN_REQUEST_DELAY_MS);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        Accept: options.acceptHeader ?? "text/html,application/xhtml+xml",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
        "User-Agent": SCRAPER_USER_AGENT
      },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching ${url}`);
    }

    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

function extractCountrySlugFromAdviceUrl(adviceUrl: string): string | null {
  const match = adviceUrl.match(/\/conseils-par-pays-destination\/([^/?#]+)\//i);
  return match?.[1]?.toLowerCase() ?? null;
}

function extractCountrySlugFromAbsoluteUrl(url: string): string | null {
  const match = url.match(/\/conseils-par-pays-destination\/([^/?#]+)\//i);
  return match?.[1]?.toLowerCase() ?? null;
}

function parseCountrySlugsFromFeed(xml: string): string[] {
  const linkMatches = xml.matchAll(/<link>([\s\S]*?)<\/link>/gi);
  const countrySlugs: string[] = [];
  const seenCountrySlugs = new Set<string>();

  for (const linkMatch of linkMatches) {
    const rawUrl = linkMatch[1];
    if (!rawUrl) {
      continue;
    }

    const decodedUrl = decode(rawUrl)
      .replace(/&amp;/g, "&")
      .trim();
    const slug = extractCountrySlugFromAbsoluteUrl(decodedUrl);
    if (!slug || seenCountrySlugs.has(slug)) {
      continue;
    }

    seenCountrySlugs.add(slug);
    countrySlugs.push(slug);
  }

  return countrySlugs;
}

async function mapWithConcurrency<TInput, TOutput>(
  items: TInput[],
  workerLimit: number,
  mapper: (item: TInput) => Promise<TOutput>
): Promise<TOutput[]> {
  const safeLimit = Math.max(1, workerLimit);
  const results: TOutput[] = new Array(items.length);
  let indexCursor = 0;

  async function runWorker(): Promise<void> {
    while (true) {
      const currentIndex = indexCursor;
      indexCursor += 1;
      if (currentIndex >= items.length) {
        return;
      }

      const currentItem = items[currentIndex];
      if (currentItem === undefined) {
        continue;
      }

      results[currentIndex] = await mapper(currentItem);
    }
  }

  await Promise.all(Array.from({ length: safeLimit }, () => runWorker()));
  return results;
}

async function fetchCountrySnapshot(
  countryReference: VigilanceCountryReference,
  crawlDelayMs: number
): Promise<CountryPageSnapshot> {
  const absoluteUrl = `${DIPLOMATIE_BASE_URL}${countryReference.adviceUrl}`;
  const html = await fetchWithTimeout(absoluteUrl, {
    respectCrawlDelay: true,
    crawlDelayMs
  });
  return parseCountryPage(countryReference.iso2, html);
}

async function fetchRobotsPolicy(): Promise<RobotsPolicyCache> {
  const now = Date.now();
  if (robotsPolicyCache && robotsPolicyCache.expiresAt > now) {
    return robotsPolicyCache;
  }

  if (!inflightRobotsPolicyPromise) {
    inflightRobotsPolicyPromise = (async () => {
      try {
        const robotsTxt = await fetchWithTimeout(DIPLOMATIE_ROBOTS_TXT_URL, {
          acceptHeader: "text/plain,text/*;q=0.9,*/*;q=0.8"
        });

        const robotsPolicy = buildRobotsPolicy(robotsTxt, SCRAPER_USER_AGENT, MIN_REQUEST_DELAY_MS);
        return {
          fetchedAt: new Date().toISOString(),
          expiresAt: Date.now() + ROBOTS_POLICY_CACHE_TTL_MS,
          policy: robotsPolicy
        } satisfies RobotsPolicyCache;
      } catch {
        if (robotsPolicyCache) {
          return robotsPolicyCache;
        }

        return {
          fetchedAt: new Date().toISOString(),
          expiresAt: Date.now() + ROBOTS_POLICY_CACHE_TTL_MS,
          policy: createStrictRobotsFallbackPolicy(MIN_REQUEST_DELAY_MS)
        } satisfies RobotsPolicyCache;
      }
    })()
      .then((policyCache) => {
        robotsPolicyCache = policyCache;
        return policyCache;
      })
      .finally(() => {
        inflightRobotsPolicyPromise = null;
      });
  }

  return inflightRobotsPolicyPromise;
}

async function fetchSnapshotsForReferences(
  countryReferences: CountryReferences,
  robotsPolicy: RobotsPolicy
): Promise<{
  snapshotsByIso2: Map<string, CountryPageSnapshot>;
  refreshedCountriesCount: number;
  failedCountriesCount: number;
  skippedByRobotsCount: number;
}> {
  const countryFetchResults = await mapWithConcurrency(
    countryReferences,
    MAX_CONCURRENT_FETCHES,
    async (countryReference): Promise<CountryFetchResult> => {
      const absoluteCountryUrl = `${DIPLOMATIE_BASE_URL}${countryReference.adviceUrl}`;
      const isAllowedByRobots = robotsPolicy.isPathAllowed(absoluteCountryUrl);
      if (!isAllowedByRobots) {
        return {
          iso2: countryReference.iso2,
          status: "blocked_by_robots",
          snapshot: null
        };
      }

      try {
        const snapshot = await fetchCountrySnapshot(countryReference, robotsPolicy.crawlDelayMs);
        return {
          iso2: countryReference.iso2,
          status: "ok",
          snapshot
        };
      } catch {
        return {
          iso2: countryReference.iso2,
          status: "failed",
          snapshot: null
        };
      }
    }
  );

  const snapshotsByIso2 = new Map<string, CountryPageSnapshot>();
  let refreshedCountriesCount = 0;
  let failedCountriesCount = 0;
  let skippedByRobotsCount = 0;

  for (const countryFetchResult of countryFetchResults) {
    if (countryFetchResult.status === "ok" && countryFetchResult.snapshot) {
      snapshotsByIso2.set(countryFetchResult.iso2, countryFetchResult.snapshot);
      refreshedCountriesCount += 1;
      continue;
    }

    if (countryFetchResult.status === "failed") {
      failedCountriesCount += 1;
      continue;
    }

    skippedByRobotsCount += 1;
  }

  return {
    snapshotsByIso2,
    refreshedCountriesCount,
    failedCountriesCount,
    skippedByRobotsCount
  };
}

function parseIsoDateToEpoch(value: string | null | undefined): number {
  if (!value) {
    return Number.NEGATIVE_INFINITY;
  }

  const epoch = Date.parse(value);
  if (Number.isNaN(epoch)) {
    return Number.NEGATIVE_INFINITY;
  }

  return epoch;
}

function selectOldestCountryReferences(
  countryReferences: CountryReferences,
  previousCountriesByIso2: Map<string, VigilanceCountry>
): CountryReferences {
  return [...countryReferences]
    .sort((leftReference, rightReference) => {
      const leftDateEpoch = parseIsoDateToEpoch(previousCountriesByIso2.get(leftReference.iso2)?.lastUpdated);
      const rightDateEpoch = parseIsoDateToEpoch(previousCountriesByIso2.get(rightReference.iso2)?.lastUpdated);
      return leftDateEpoch - rightDateEpoch;
    })
    .slice(0, INCREMENTAL_FALLBACK_COUNTRIES);
}

async function resolveIncrementalTargets(
  countryReferences: CountryReferences,
  previousCountriesByIso2: Map<string, VigilanceCountry>,
  robotsPolicy: RobotsPolicy
): Promise<IncrementalTargetsResult> {
  try {
    const isFeedAllowedByRobots = robotsPolicy.isPathAllowed(DIPLOMATIE_COUNTRY_FEED_URL);
    if (!isFeedAllowedByRobots) {
      return {
        references: selectOldestCountryReferences(countryReferences, previousCountriesByIso2),
        feedCandidatesCount: 0,
        feedFetchedAt: null
      };
    }

    const feedXml = await fetchWithTimeout(DIPLOMATIE_COUNTRY_FEED_URL, {
      respectCrawlDelay: true,
      crawlDelayMs: robotsPolicy.crawlDelayMs,
      acceptHeader: "application/rss+xml,application/xml,text/xml;q=0.9,*/*;q=0.8"
    });

    const feedCountrySlugs = parseCountrySlugsFromFeed(feedXml);
    const countryBySlug = new Map<string, (typeof countryReferences)[number]>();
    for (const countryReference of countryReferences) {
      const slug = extractCountrySlugFromAdviceUrl(countryReference.adviceUrl);
      if (slug) {
        countryBySlug.set(slug, countryReference);
      }
    }

    const incrementalTargets: (typeof countryReferences)[number][] = [];
    for (const feedCountrySlug of feedCountrySlugs) {
      const matchedCountryReference = countryBySlug.get(feedCountrySlug);
      if (!matchedCountryReference) {
        continue;
      }

      incrementalTargets.push(matchedCountryReference);
      if (incrementalTargets.length >= MAX_INCREMENTAL_COUNTRIES) {
        break;
      }
    }

    return {
      references:
        incrementalTargets.length > 0
          ? incrementalTargets
          : selectOldestCountryReferences(countryReferences, previousCountriesByIso2),
      feedCandidatesCount: feedCountrySlugs.length,
      feedFetchedAt: new Date().toISOString()
    };
  } catch {
    return {
      references: selectOldestCountryReferences(countryReferences, previousCountriesByIso2),
      feedCandidatesCount: 0,
      feedFetchedAt: null
    };
  }
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function createConservativeBootstrapCountriesFromReferences(
  countryReferences: CountryReferences
): VigilanceCountry[] {
  const bootstrapDate = todayIsoDate();

  return countryReferences.map((countryReference) => ({
    iso2: countryReference.iso2,
    nameFr: countryReference.nameFr,
    // If live scraping is unavailable on first load, default to a cautious risk level.
    riskLevel: "vigilance_renforcee",
    lastUpdated: bootstrapDate,
    adviceUrl: countryReference.adviceUrl
  }));
}

function buildCountryFromSnapshot(
  countryReference: VigilanceCountryReference,
  snapshot: CountryPageSnapshot | null,
  previousCountry: VigilanceCountry | undefined
): VigilanceCountry {
  if (!snapshot) {
    return {
      iso2: countryReference.iso2,
      nameFr: previousCountry?.nameFr ?? countryReference.nameFr,
      riskLevel: previousCountry?.riskLevel ?? "normal",
      lastUpdated: previousCountry?.lastUpdated ?? todayIsoDate(),
      adviceUrl: countryReference.adviceUrl,
      ...(previousCountry?.zoneRisks ? { zoneRisks: previousCountry.zoneRisks } : {}),
      ...(previousCountry?.hasMixedRisks === undefined
        ? {}
        : { hasMixedRisks: previousCountry.hasMixedRisks }),
      ...(previousCountry?.zoneMapImageUrl
        ? {
            zoneMapImageUrl: previousCountry.zoneMapImageUrl
          }
        : {})
    };
  }

  const zoneMapImageUrl = snapshot.zoneMapImageUrl ?? previousCountry?.zoneMapImageUrl ?? null;

  return {
    iso2: countryReference.iso2,
    nameFr: snapshot.nameFr ?? previousCountry?.nameFr ?? countryReference.nameFr,
    riskLevel: snapshot.riskLevel,
    lastUpdated: snapshot.lastUpdated ?? previousCountry?.lastUpdated ?? todayIsoDate(),
    adviceUrl: countryReference.adviceUrl,
    ...(snapshot.zoneRisks.length > 0 ? { zoneRisks: snapshot.zoneRisks } : {}),
    ...(snapshot.zoneRisks.length > 0 ? { hasMixedRisks: snapshot.hasMixedRisks } : {}),
    ...(zoneMapImageUrl ? { zoneMapImageUrl } : {})
  };
}

async function buildLiveDataset(options: { forceFull: boolean }): Promise<LiveBuildResult> {
  const refreshStartedAt = Date.now();
  const countryReferences = getDiplomatieCountryReferences();
  const previousCountriesByIso2 = new Map(
    (cachedDataset?.countries ?? []).map((country) => [country.iso2, country])
  );
  const robotsPolicyEntry = await fetchRobotsPolicy();

  const mode: RefreshMode = options.forceFull || cachedDataset === null ? "full" : "incremental";
  const incrementalTargets =
    mode === "incremental"
      ? await resolveIncrementalTargets(countryReferences, previousCountriesByIso2, robotsPolicyEntry.policy)
      : {
          references: countryReferences,
          feedCandidatesCount: 0,
          feedFetchedAt: null
        };

  const targetCountryReferences = incrementalTargets.references;

  const countrySnapshotsBatch = await fetchSnapshotsForReferences(
    targetCountryReferences,
    robotsPolicyEntry.policy
  );

  if (countrySnapshotsBatch.refreshedCountriesCount === 0 && previousCountriesByIso2.size === 0) {
    throw new Error("No country snapshot could be refreshed from live source");
  }

  const countries = countryReferences.map((countryReference) =>
    buildCountryFromSnapshot(
      countryReference,
      countrySnapshotsBatch.snapshotsByIso2.get(countryReference.iso2) ?? null,
      previousCountriesByIso2.get(countryReference.iso2)
    )
  );

  const generatedAt = new Date().toISOString();
  const dataset: LiveDatasetCache = {
    generatedAt,
    expiresAt: Date.now() + LIVE_DATA_CACHE_TTL_MS,
    countries
  };

  const report: LiveVigilanceRefreshReport = {
    generatedAt,
    mode,
    targetCountriesCount: targetCountryReferences.length,
    refreshedCountriesCount: countrySnapshotsBatch.refreshedCountriesCount,
    failedCountriesCount: countrySnapshotsBatch.failedCountriesCount,
    skippedByRobotsCount: countrySnapshotsBatch.skippedByRobotsCount,
    countriesCount: countries.length,
    durationMs: Date.now() - refreshStartedAt,
    robotsFetchedAt: robotsPolicyEntry.fetchedAt,
    robotsCrawlDelayMs: robotsPolicyEntry.policy.crawlDelayMs,
    feedCandidatesCount: incrementalTargets.feedCandidatesCount,
    feedFetchedAt: incrementalTargets.feedFetchedAt
  };

  return {
    dataset,
    report
  };
}

async function refreshDataset(options: { forceFull: boolean }): Promise<LiveBuildResult> {
  const buildResult = await buildLiveDataset(options);
  cachedDataset = buildResult.dataset;
  lastRefreshReport = buildResult.report;
  return buildResult;
}

function ensureDatasetRefresh(options: { forceFull: boolean }): Promise<LiveBuildResult> {
  if (!inflightDatasetPromise) {
    inflightDatasetPromise = refreshDataset({
      forceFull: options.forceFull
    }).finally(() => {
      inflightDatasetPromise = null;
    });
  }

  return inflightDatasetPromise;
}

export async function refreshLiveDiplomatieVigilanceDataset(
  options: { forceFull?: boolean } = {}
): Promise<LiveVigilanceRefreshReport> {
  const buildResult = await ensureDatasetRefresh({
    forceFull: options.forceFull ?? false
  });
  return buildResult.report;
}

export function getLiveDiplomatieVigilanceStatus(): LiveVigilanceStatus {
  return {
    hasCachedDataset: cachedDataset !== null,
    generatedAt: cachedDataset?.generatedAt ?? null,
    expiresAt: cachedDataset ? new Date(cachedDataset.expiresAt).toISOString() : null,
    countriesCount: cachedDataset?.countries.length ?? 0,
    isRefreshing: inflightDatasetPromise !== null,
    lastRefreshReport
  };
}

export async function getLiveDiplomatieVigilanceDataset(): Promise<{
  generatedAt: string;
  countries: VigilanceCountry[];
}> {
  const now = Date.now();
  if (cachedDataset && cachedDataset.expiresAt > now) {
    return {
      generatedAt: cachedDataset.generatedAt,
      countries: cachedDataset.countries
    };
  }

  if (cachedDataset) {
    void ensureDatasetRefresh({ forceFull: false });
    return {
      generatedAt: cachedDataset.generatedAt,
      countries: cachedDataset.countries
    };
  }

  const refreshPromise = ensureDatasetRefresh({ forceFull: true });
  const quickResult = await Promise.race([
    refreshPromise
      .then((buildResult) => ({
        generatedAt: buildResult.dataset.generatedAt,
        countries: buildResult.dataset.countries
      }))
      .catch(() => null),
    sleep(FIRST_RESPONSE_TIMEOUT_MS).then(() => null)
  ]);

  if (quickResult) {
    return quickResult;
  }

  cachedDataset = {
    generatedAt: new Date().toISOString(),
    expiresAt: Date.now() + 60_000,
    countries: createConservativeBootstrapCountriesFromReferences(getDiplomatieCountryReferences())
  };

  return {
    generatedAt: cachedDataset.generatedAt,
    countries: cachedDataset.countries
  };
}
