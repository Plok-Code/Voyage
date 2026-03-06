const COMMENT_SEPARATOR = "#";

interface RobotsDirective {
  type: "allow" | "disallow";
  pattern: string;
}

interface RobotsGroup {
  userAgents: string[];
  directives: RobotsDirective[];
  crawlDelaySeconds: number | null;
}

export interface RobotsPolicy {
  crawlDelayMs: number;
  isPathAllowed: (pathOrUrl: string) => boolean;
}

interface ParsedRobotsTxt {
  groups: RobotsGroup[];
}

function stripComments(line: string): string {
  const commentIndex = line.indexOf(COMMENT_SEPARATOR);
  const normalizedLine = commentIndex === -1 ? line : line.slice(0, commentIndex);
  return normalizedLine.trim();
}

function normalizePath(pathOrUrl: string): string {
  try {
    if (/^https?:\/\//i.test(pathOrUrl)) {
      return new URL(pathOrUrl).pathname || "/";
    }
  } catch {
    return "/";
  }

  if (pathOrUrl.startsWith("/")) {
    return pathOrUrl;
  }

  return `/${pathOrUrl}`;
}

function wildcardPatternToRegex(pattern: string): RegExp {
  const hasEndAnchor = pattern.endsWith("$");
  const patternWithoutAnchor = hasEndAnchor ? pattern.slice(0, -1) : pattern;
  const escapedPattern = patternWithoutAnchor
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  const suffix = hasEndAnchor ? "$" : "";
  return new RegExp(`^${escapedPattern}${suffix}`);
}

function getPatternSpecificity(pattern: string): number {
  return pattern.replace(/\*/g, "").replace(/\$/g, "").length;
}

function getDirectiveMatchLength(pattern: string, path: string): number | null {
  if (pattern.trim() === "") {
    return 0;
  }

  const normalizedPattern = pattern.startsWith("/") ? pattern : `/${pattern}`;
  const regex = wildcardPatternToRegex(normalizedPattern);
  if (!regex.test(path)) {
    return null;
  }

  return getPatternSpecificity(normalizedPattern);
}

export function parseRobotsTxt(content: string): ParsedRobotsTxt {
  const groups: RobotsGroup[] = [];
  const lines = content.split(/\r?\n/);
  let currentGroup: RobotsGroup | null = null;
  let hasSeenRuleInCurrentGroup = false;

  for (const rawLine of lines) {
    const line = stripComments(rawLine);
    if (line.length === 0) {
      continue;
    }

    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) {
      continue;
    }

    const field = line.slice(0, separatorIndex).trim().toLowerCase();
    const value = line.slice(separatorIndex + 1).trim();

    if (field === "user-agent") {
      if (currentGroup === null || hasSeenRuleInCurrentGroup) {
        currentGroup = {
          userAgents: [],
          directives: [],
          crawlDelaySeconds: null
        };
        groups.push(currentGroup);
        hasSeenRuleInCurrentGroup = false;
      }

      currentGroup.userAgents.push(value.toLowerCase());
      continue;
    }

    if (currentGroup === null) {
      continue;
    }

    if (field === "allow" || field === "disallow") {
      currentGroup.directives.push({
        type: field,
        pattern: value
      });
      hasSeenRuleInCurrentGroup = true;
      continue;
    }

    if (field === "crawl-delay") {
      const parsedDelay = Number.parseFloat(value.replace(",", "."));
      if (Number.isFinite(parsedDelay) && parsedDelay >= 0) {
        currentGroup.crawlDelaySeconds = parsedDelay;
      }
      hasSeenRuleInCurrentGroup = true;
    }
  }

  return { groups };
}

function getUserAgentMatchScore(targetUserAgent: string, candidateUserAgent: string): number {
  if (candidateUserAgent === "*") {
    return 0;
  }

  if (targetUserAgent.startsWith(candidateUserAgent)) {
    return candidateUserAgent.length;
  }

  return -1;
}

function selectMatchingGroups(parsed: ParsedRobotsTxt, userAgent: string): RobotsGroup[] {
  const normalizedUserAgent = userAgent.trim().toLowerCase();
  let bestScore = -1;
  const selectedGroups: RobotsGroup[] = [];

  for (const group of parsed.groups) {
    let groupScore = -1;
    for (const candidateUserAgent of group.userAgents) {
      const score = getUserAgentMatchScore(normalizedUserAgent, candidateUserAgent);
      groupScore = Math.max(groupScore, score);
    }

    if (groupScore < 0) {
      continue;
    }

    if (groupScore > bestScore) {
      bestScore = groupScore;
      selectedGroups.length = 0;
      selectedGroups.push(group);
      continue;
    }

    if (groupScore === bestScore) {
      selectedGroups.push(group);
    }
  }

  return selectedGroups;
}

function buildAllowChecker(directives: RobotsDirective[]): (pathOrUrl: string) => boolean {
  return (pathOrUrl: string): boolean => {
    const path = normalizePath(pathOrUrl);
    let selectedDirective: { type: RobotsDirective["type"]; specificity: number } | null = null;

    for (const directive of directives) {
      const matchLength = getDirectiveMatchLength(directive.pattern, path);
      if (matchLength === null) {
        continue;
      }

      if (selectedDirective === null || matchLength > selectedDirective.specificity) {
        selectedDirective = {
          type: directive.type,
          specificity: matchLength
        };
        continue;
      }

      if (matchLength === selectedDirective.specificity && directive.type === "allow") {
        selectedDirective = {
          type: directive.type,
          specificity: matchLength
        };
      }
    }

    if (selectedDirective === null) {
      return true;
    }

    return selectedDirective.type === "allow";
  };
}

export function buildRobotsPolicy(
  robotsTxtContent: string,
  userAgent: string,
  minDelayMs: number
): RobotsPolicy {
  const parsedRobotsTxt = parseRobotsTxt(robotsTxtContent);
  const matchingGroups = selectMatchingGroups(parsedRobotsTxt, userAgent);

  if (matchingGroups.length === 0) {
    return {
      crawlDelayMs: Math.max(0, minDelayMs),
      isPathAllowed: () => true
    };
  }

  const allDirectives = matchingGroups.flatMap((group) => group.directives);
  const crawlDelayMs = matchingGroups
    .map((group) => group.crawlDelaySeconds)
    .filter((value): value is number => value !== null)
    .reduce((maxDelay, value) => Math.max(maxDelay, Math.ceil(value * 1000)), 0);

  return {
    crawlDelayMs: Math.max(minDelayMs, crawlDelayMs),
    isPathAllowed: buildAllowChecker(allDirectives)
  };
}

export function createStrictRobotsFallbackPolicy(minDelayMs: number): RobotsPolicy {
  return {
    crawlDelayMs: Math.max(0, minDelayMs),
    isPathAllowed: () => false
  };
}
