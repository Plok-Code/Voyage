import { afterEach, describe, expect, it } from "vitest";

import { createVigilanceMapRepository } from "../src/modules/vigilance-map/infrastructure/create-vigilance-map-repository";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("createVigilanceMapRepository", () => {
  it("uses mock repository when USE_MOCK_DATA is true", async () => {
    process.env.USE_MOCK_DATA = "true";
    delete process.env.VIGILANCE_API_BASE_URL;

    const repository = createVigilanceMapRepository();
    const countries = await repository.listCountries("fr");

    expect(countries.length).toBeGreaterThan(0);
    expect(countries[0]?.nameFr).toBeDefined();
  });

  it("falls back to mock repository when API base URL is missing", async () => {
    process.env.USE_MOCK_DATA = "false";
    delete process.env.VIGILANCE_API_BASE_URL;

    const repository = createVigilanceMapRepository();
    const countries = await repository.listCountries("fr");

    expect(countries.length).toBeGreaterThan(0);
    expect(countries[0]?.nameFr).toBeDefined();
  });
});
