import { describe, expect, it } from "vitest";

import {
  buildProjectiveTransform,
  buildRiskCellFeatureCollection,
  classifyRiskLevelFromRgb,
  extractRiskSamplesFromImage,
  type RgbaImageDataLike,
  type ZoneImageCalibration
} from "../src/modules/vigilance-map/infrastructure/zone-georeference";

function createSolidRgbaImageData(
  width: number,
  height: number,
  pixelColorResolver: (x: number, y: number) => readonly [number, number, number, number]
): RgbaImageDataLike {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const color = pixelColorResolver(x, y);
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = color[3];
    }
  }

  return {
    width,
    height,
    data
  };
}

function createIdentityLikeCalibration(): ZoneImageCalibration {
  return {
    iso2: "ZZ",
    sampleStepPx: 1,
    controlPoints: [
      { pixel: [0, 0], geo: [0, 0] },
      { pixel: [4, 0], geo: [4, 0] },
      { pixel: [4, 4], geo: [4, 4] },
      { pixel: [0, 4], geo: [0, 4] }
    ]
  };
}

describe("buildProjectiveTransform", () => {
  it("maps the center of a calibrated rectangle to expected geo coordinates", () => {
    const transform = buildProjectiveTransform([
      { pixel: [0, 0], geo: [10, 50] },
      { pixel: [100, 0], geo: [20, 50] },
      { pixel: [100, 100], geo: [20, 40] },
      { pixel: [0, 100], geo: [10, 40] }
    ]);

    const center = transform.mapPixelToGeo([50, 50]);
    expect(center[0]).toBeCloseTo(15, 6);
    expect(center[1]).toBeCloseTo(45, 6);
  });
});

describe("classifyRiskLevelFromRgb", () => {
  it("classifies colors close to official palette", () => {
    expect(classifyRiskLevelFromRgb([180, 205, 105])).toBe("normal");
    expect(classifyRiskLevelFromRgb([236, 226, 164])).toBe("vigilance_renforcee");
    expect(classifyRiskLevelFromRgb([238, 164, 72])).toBe("deconseille_sauf_raison");
    expect(classifyRiskLevelFromRgb([228, 30, 35])).toBe("formellement_deconseille");
  });

  it("returns null when color is outside tolerance", () => {
    expect(classifyRiskLevelFromRgb([80, 80, 210], 20)).toBeNull();
  });

  it("keeps warm zones distinct from green under compression noise", () => {
    expect(classifyRiskLevelFromRgb([158, 191, 92])).toBe("normal");
    expect(classifyRiskLevelFromRgb([230, 208, 112])).toBe("vigilance_renforcee");
    expect(classifyRiskLevelFromRgb([221, 148, 61])).toBe("deconseille_sauf_raison");
    expect(classifyRiskLevelFromRgb([204, 53, 49])).toBe("formellement_deconseille");
  });

  it("keeps yellow border pixels from being collapsed to normal green", () => {
    expect(classifyRiskLevelFromRgb([220, 232, 146])).toBe("vigilance_renforcee");
    expect(classifyRiskLevelFromRgb([227, 237, 152])).toBe("vigilance_renforcee");
  });
});

describe("extractRiskSamplesFromImage", () => {
  it("computes dominant risk using sampled surface", () => {
    const imageData = createSolidRgbaImageData(4, 4, (_x, y) => {
      if (y < 3) {
        return [236, 228, 160, 255];
      }

      return [230, 24, 31, 255];
    });

    const result = extractRiskSamplesFromImage(imageData, createIdentityLikeCalibration());

    expect(result.dominantRiskLevel).toBe("vigilance_renforcee");
    expect(result.riskWeightByLevel.vigilance_renforcee).toBeGreaterThan(
      result.riskWeightByLevel.formellement_deconseille
    );
    expect(result.unmatchedSamplesCount).toBe(0);
  });

  it("uses least severe tie-break on equal sampled surface", () => {
    const imageData = createSolidRgbaImageData(2, 2, (_x, y) => {
      if (y === 0) {
        return [236, 228, 160, 255];
      }

      return [230, 24, 31, 255];
    });

    const result = extractRiskSamplesFromImage(imageData, createIdentityLikeCalibration());
    expect(result.dominantRiskLevel).toBe("vigilance_renforcee");
  });
});

describe("buildRiskCellFeatureCollection", () => {
  it("builds geojson cells with mapped coordinates", () => {
    const imageData = createSolidRgbaImageData(2, 2, () => [236, 228, 160, 255]);
    const collection = buildRiskCellFeatureCollection(imageData, createIdentityLikeCalibration());

    expect(collection.type).toBe("FeatureCollection");
    expect(collection.features.length).toBe(4);
    expect(collection.features[0]?.properties.risk_level).toBe("vigilance_renforcee");
    expect(collection.features[0]?.geometry.type).toBe("Polygon");
  });
});
