import { describe, expect, it } from "vitest";

import { buildRobotsPolicy, createStrictRobotsFallbackPolicy } from "../src/modules/vigilance-map/infrastructure/robots-txt";

const ROBOTS_TXT = `
  User-agent: *
  Disallow: /private/
  Disallow: /local/
  Allow: /local/cache-js/
  Crawl-delay: 1

  User-agent: paysplatformbot
  Disallow: /bot-blocked/
  Crawl-delay: 2
`;

describe("buildRobotsPolicy", () => {
  it("applies the most specific user-agent group and crawl delay", () => {
    const policy = buildRobotsPolicy(ROBOTS_TXT, "PaysPlatformBot/1.0", 500);

    expect(policy.crawlDelayMs).toBe(2000);
    expect(policy.isPathAllowed("/bot-blocked/test")).toBe(false);
    expect(policy.isPathAllowed("/fr/conseils-aux-voyageurs/")).toBe(true);
  });

  it("uses longest rule match and allow precedence on tie", () => {
    const policy = buildRobotsPolicy(ROBOTS_TXT, "SomeCrawler/1.0", 500);

    expect(policy.crawlDelayMs).toBe(1000);
    expect(policy.isPathAllowed("/local/private-file.js")).toBe(false);
    expect(policy.isPathAllowed("/local/cache-js/app.js")).toBe(true);
  });
});

describe("createStrictRobotsFallbackPolicy", () => {
  it("disallows crawling when robots policy is unavailable", () => {
    const policy = createStrictRobotsFallbackPolicy(900);

    expect(policy.crawlDelayMs).toBe(900);
    expect(policy.isPathAllowed("/fr/conseils-aux-voyageurs/")).toBe(false);
  });
});
