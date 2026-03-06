import type { RiskLevel } from "@pays/domain";

type Point2D = readonly [number, number];
type HomographyMatrix = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number
];

export interface RgbaImageDataLike {
  width: number;
  height: number;
  data: ArrayLike<number>;
}

export interface ZoneCalibrationControlPoint {
  pixel: Point2D;
  geo: Point2D;
}

export interface ZoneImageCalibration {
  iso2: string;
  controlPoints: ZoneCalibrationControlPoint[];
  sampleStepPx?: number;
  colorTolerance?: number;
}

export interface ProjectiveTransform {
  matrix: readonly number[];
  mapPixelToGeo: (pixel: Point2D) => Point2D;
}

export interface RiskSample {
  riskLevel: RiskLevel;
  pixelCenter: Point2D;
  geoCenter: Point2D;
  weight: number;
}

export interface RiskExtractionResult {
  samples: RiskSample[];
  riskWeightByLevel: Record<RiskLevel, number>;
  dominantRiskLevel: RiskLevel | null;
  unmatchedSamplesCount: number;
}

export interface RiskCellFeature {
  type: "Feature";
  properties: {
    risk_level: RiskLevel;
  };
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
}

export interface RiskCellFeatureCollection {
  type: "FeatureCollection";
  features: RiskCellFeature[];
}

const RISK_LEVELS_ASC: RiskLevel[] = [
  "normal",
  "vigilance_renforcee",
  "deconseille_sauf_raison",
  "formellement_deconseille"
];

const RISK_PALETTE_RGB: Record<RiskLevel, readonly [number, number, number]> = {
  // Palette proche des cartes France Diplomatie
  normal: [183, 206, 102],
  vigilance_renforcee: [236, 228, 160],
  deconseille_sauf_raison: [241, 167, 70],
  formellement_deconseille: [230, 24, 31]
};

const DEFAULT_COLOR_TOLERANCE = 64;

interface HslColor {
  hue: number;
  saturation: number;
  lightness: number;
}

function rgbToHsl(rgb: readonly [number, number, number]): HslColor {
  const red = rgb[0] / 255;
  const green = rgb[1] / 255;
  const blue = rgb[2] / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const chroma = max - min;
  const lightness = (max + min) / 2;
  const saturation =
    chroma === 0 ? 0 : chroma / (1 - Math.abs(2 * lightness - 1));

  if (chroma === 0) {
    return {
      hue: 0,
      saturation,
      lightness
    };
  }

  let huePrime = 0;
  if (max === red) {
    huePrime = ((green - blue) / chroma) % 6;
  } else if (max === green) {
    huePrime = (blue - red) / chroma + 2;
  } else {
    huePrime = (red - green) / chroma + 4;
  }

  const hue = (huePrime * 60 + 360) % 360;
  return {
    hue,
    saturation,
    lightness
  };
}

function circularHueDistance(leftHue: number, rightHue: number): number {
  const delta = Math.abs(leftHue - rightHue);
  return Math.min(delta, 360 - delta);
}

function inferRiskLevelFromHue(hue: number): RiskLevel {
  if (hue >= 340 || hue < 15) {
    return "formellement_deconseille";
  }

  if (hue < 42) {
    return "deconseille_sauf_raison";
  }

  if (hue < 66) {
    return "vigilance_renforcee";
  }

  return "normal";
}

const RISK_PALETTE_HSL: Record<RiskLevel, HslColor> = {
  normal: rgbToHsl(RISK_PALETTE_RGB.normal),
  vigilance_renforcee: rgbToHsl(RISK_PALETTE_RGB.vigilance_renforcee),
  deconseille_sauf_raison: rgbToHsl(RISK_PALETTE_RGB.deconseille_sauf_raison),
  formellement_deconseille: rgbToHsl(RISK_PALETTE_RGB.formellement_deconseille)
};

function assertFiniteNumber(value: number, message: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(message);
  }
}

function buildNormalEquationSystem(
  matrixA: number[][],
  vectorB: number[]
): {
  matrix: number[][];
  vector: number[];
} {
  const rows = matrixA.length;
  const cols = matrixA[0]?.length ?? 0;
  const normalMatrix = Array.from({ length: cols }, () => Array(cols).fill(0));
  const normalVector = Array(cols).fill(0);

  for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
    const row = matrixA[rowIndex];
    const bValue = vectorB[rowIndex] ?? 0;
    if (!row) {
      continue;
    }

    for (let colLeft = 0; colLeft < cols; colLeft += 1) {
      const rowValueLeft = row[colLeft] ?? 0;
      normalVector[colLeft] += rowValueLeft * bValue;

      for (let colRight = 0; colRight < cols; colRight += 1) {
        const rowValueRight = row[colRight] ?? 0;
        const normalMatrixRow = normalMatrix[colLeft];
        if (!normalMatrixRow) {
          continue;
        }
        normalMatrixRow[colRight] += rowValueLeft * rowValueRight;
      }
    }
  }

  return {
    matrix: normalMatrix,
    vector: normalVector
  };
}

function solveLinearSystem(matrix: number[][], vector: number[]): number[] {
  const size = matrix.length;
  if (size === 0 || vector.length !== size) {
    throw new Error("Invalid linear system size");
  }

  const augmented = matrix.map((row, rowIndex) => {
    if (row.length !== size) {
      throw new Error("Linear system must be square");
    }
    return [...row, vector[rowIndex] ?? 0];
  });

  for (let pivotIndex = 0; pivotIndex < size; pivotIndex += 1) {
    let maxRow = pivotIndex;
    let maxAbs = Math.abs(augmented[pivotIndex]?.[pivotIndex] ?? 0);

    for (let rowIndex = pivotIndex + 1; rowIndex < size; rowIndex += 1) {
      const candidateAbs = Math.abs(augmented[rowIndex]?.[pivotIndex] ?? 0);
      if (candidateAbs > maxAbs) {
        maxAbs = candidateAbs;
        maxRow = rowIndex;
      }
    }

    if (maxAbs < 1e-12) {
      throw new Error("Singular system while solving projective transform");
    }

    if (maxRow !== pivotIndex) {
      const tempRow = augmented[pivotIndex];
      augmented[pivotIndex] = augmented[maxRow] ?? tempRow ?? [];
      augmented[maxRow] = tempRow ?? [];
    }

    const pivotRow = augmented[pivotIndex];
    const pivotValue = pivotRow?.[pivotIndex] ?? 0;

    for (let columnIndex = pivotIndex; columnIndex <= size; columnIndex += 1) {
      if (!pivotRow) {
        continue;
      }
      pivotRow[columnIndex] = (pivotRow[columnIndex] ?? 0) / pivotValue;
    }

    for (let rowIndex = 0; rowIndex < size; rowIndex += 1) {
      if (rowIndex === pivotIndex) {
        continue;
      }

      const row = augmented[rowIndex];
      if (!row || !pivotRow) {
        continue;
      }

      const factor = row[pivotIndex] ?? 0;
      if (Math.abs(factor) < 1e-12) {
        continue;
      }

      for (let columnIndex = pivotIndex; columnIndex <= size; columnIndex += 1) {
        row[columnIndex] = (row[columnIndex] ?? 0) - factor * (pivotRow[columnIndex] ?? 0);
      }
    }
  }

  return augmented.map((row) => {
    const value = row?.[size] ?? 0;
    assertFiniteNumber(value, "Invalid value while solving projective transform");
    return value;
  });
}

function resolveDominantRiskFromWeights(
  riskWeightByLevel: Record<RiskLevel, number>,
  tieBreak: "least_severe" | "most_severe"
): RiskLevel | null {
  let maxWeight = 0;
  for (const riskLevel of RISK_LEVELS_ASC) {
    maxWeight = Math.max(maxWeight, riskWeightByLevel[riskLevel]);
  }

  if (maxWeight <= 0) {
    return null;
  }

  const tiedRiskLevels = RISK_LEVELS_ASC.filter((riskLevel) => riskWeightByLevel[riskLevel] === maxWeight);
  if (tiedRiskLevels.length === 1) {
    return tiedRiskLevels[0] ?? null;
  }

  return tieBreak === "least_severe"
    ? tiedRiskLevels[0] ?? null
    : tiedRiskLevels[tiedRiskLevels.length - 1] ?? null;
}

export function buildProjectiveTransform(
  controlPoints: ZoneCalibrationControlPoint[]
): ProjectiveTransform {
  if (controlPoints.length < 4) {
    throw new Error("At least 4 control points are required for projective transform");
  }

  const matrixA: number[][] = [];
  const vectorB: number[] = [];

  for (const controlPoint of controlPoints) {
    const [pixelX, pixelY] = controlPoint.pixel;
    const [geoLng, geoLat] = controlPoint.geo;

    matrixA.push([
      pixelX,
      pixelY,
      1,
      0,
      0,
      0,
      -geoLng * pixelX,
      -geoLng * pixelY
    ]);
    vectorB.push(geoLng);

    matrixA.push([
      0,
      0,
      0,
      pixelX,
      pixelY,
      1,
      -geoLat * pixelX,
      -geoLat * pixelY
    ]);
    vectorB.push(geoLat);
  }

  const normalSystem = buildNormalEquationSystem(matrixA, vectorB);
  const solution = solveLinearSystem(normalSystem.matrix, normalSystem.vector);
  const matrix: HomographyMatrix = [
    solution[0] ?? 0,
    solution[1] ?? 0,
    solution[2] ?? 0,
    solution[3] ?? 0,
    solution[4] ?? 0,
    solution[5] ?? 0,
    solution[6] ?? 0,
    solution[7] ?? 0,
    1
  ];

  return {
    matrix,
    mapPixelToGeo(pixel): Point2D {
      const [pixelX, pixelY] = pixel;
      const denominator = matrix[6] * pixelX + matrix[7] * pixelY + matrix[8];
      if (Math.abs(denominator) < 1e-9) {
        throw new Error("Projective transform denominator is near zero");
      }

      const geoLng = (matrix[0] * pixelX + matrix[1] * pixelY + matrix[2]) / denominator;
      const geoLat = (matrix[3] * pixelX + matrix[4] * pixelY + matrix[5]) / denominator;

      return [geoLng, geoLat];
    }
  };
}

export function classifyRiskLevelFromRgb(
  rgb: readonly [number, number, number],
  colorTolerance = DEFAULT_COLOR_TOLERANCE
): RiskLevel | null {
  const pixelHsl = rgbToHsl(rgb);
  if (pixelHsl.saturation < 0.12 || pixelHsl.lightness > 0.97 || pixelHsl.lightness < 0.04) {
    return null;
  }

  const hueRiskLevel = inferRiskLevelFromHue(pixelHsl.hue);
  const huePalette = RISK_PALETTE_RGB[hueRiskLevel];
  const hueRedDiff = rgb[0] - huePalette[0];
  const hueGreenDiff = rgb[1] - huePalette[1];
  const hueBlueDiff = rgb[2] - huePalette[2];
  const hueDistanceSquared =
    hueRedDiff * hueRedDiff + hueGreenDiff * hueGreenDiff + hueBlueDiff * hueBlueDiff;
  const hueToleranceSquared = Math.pow(colorTolerance * 1.8, 2);
  const isBorderlineGreenHue = hueRiskLevel === "normal" && pixelHsl.hue < 82;
  if (!isBorderlineGreenHue && hueDistanceSquared <= hueToleranceSquared) {
    return hueRiskLevel;
  }

  let bestRiskLevel: RiskLevel | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestDistanceSquared = Number.POSITIVE_INFINITY;
  let bestHueDistance = Number.POSITIVE_INFINITY;
  let bestSaturationDistance = Number.POSITIVE_INFINITY;

  for (const riskLevel of RISK_LEVELS_ASC) {
    const paletteColor = RISK_PALETTE_RGB[riskLevel];
    const redDiff = rgb[0] - paletteColor[0];
    const greenDiff = rgb[1] - paletteColor[1];
    const blueDiff = rgb[2] - paletteColor[2];
    const distanceSquared = redDiff * redDiff + greenDiff * greenDiff + blueDiff * blueDiff;
    const distance = Math.sqrt(distanceSquared);

    const paletteHsl = RISK_PALETTE_HSL[riskLevel];
    const hueDistance = circularHueDistance(pixelHsl.hue, paletteHsl.hue);
    const saturationDistance = Math.abs((pixelHsl.saturation - paletteHsl.saturation) * 100);
    const lightnessDistance = Math.abs((pixelHsl.lightness - paletteHsl.lightness) * 100);
    const score = distance + hueDistance * 1.35 + saturationDistance * 0.7 + lightnessDistance * 0.35;

    if (score < bestScore) {
      bestScore = score;
      bestDistanceSquared = distanceSquared;
      bestRiskLevel = riskLevel;
      bestHueDistance = hueDistance;
      bestSaturationDistance = saturationDistance;
    }
  }

  if (bestRiskLevel === null) {
    return null;
  }

  const toleranceSquared = Math.pow(colorTolerance * 1.45, 2);
  if (bestDistanceSquared > toleranceSquared) {
    const hueGate = bestHueDistance <= Math.max(20, colorTolerance * 0.55);
    const saturationGate = bestSaturationDistance <= 28;
    if (!hueGate || !saturationGate) {
      return null;
    }
  }

  // Avoid green leakage over yellow/orange/red areas when hue clearly indicates a warmer level.
  if (bestRiskLevel === "normal") {
    const forcedRiskByHue = inferRiskLevelFromHue(pixelHsl.hue);
    if (forcedRiskByHue !== "normal") {
      return forcedRiskByHue;
    }
  }

  if (bestRiskLevel === "vigilance_renforcee" && pixelHsl.hue < 36) {
    return "deconseille_sauf_raison";
  }

  if (bestRiskLevel === "deconseille_sauf_raison" && (pixelHsl.hue >= 350 || pixelHsl.hue < 12)) {
    return "formellement_deconseille";
  }

  if (pixelHsl.saturation < 0.14 && bestRiskLevel !== "formellement_deconseille") {
    return null;
  }

  return bestRiskLevel;
}

export function extractRiskSamplesFromImage(
  imageData: RgbaImageDataLike,
  calibration: ZoneImageCalibration
): RiskExtractionResult {
  const step = Math.max(1, calibration.sampleStepPx ?? 2);
  const colorTolerance = Math.max(8, calibration.colorTolerance ?? DEFAULT_COLOR_TOLERANCE);
  const transform = buildProjectiveTransform(calibration.controlPoints);

  const samples: RiskSample[] = [];
  const riskWeightByLevel: Record<RiskLevel, number> = {
    normal: 0,
    vigilance_renforcee: 0,
    deconseille_sauf_raison: 0,
    formellement_deconseille: 0
  };
  let unmatchedSamplesCount = 0;

  for (let y = 0; y < imageData.height; y += step) {
    for (let x = 0; x < imageData.width; x += step) {
      const pixelX = Math.min(imageData.width - 1, x + Math.floor(step / 2));
      const pixelY = Math.min(imageData.height - 1, y + Math.floor(step / 2));
      const pixelIndex = (pixelY * imageData.width + pixelX) * 4;
      const red = imageData.data[pixelIndex] ?? 0;
      const green = imageData.data[pixelIndex + 1] ?? 0;
      const blue = imageData.data[pixelIndex + 2] ?? 0;
      const alpha = imageData.data[pixelIndex + 3] ?? 255;

      if (alpha < 20) {
        continue;
      }

      const riskLevel = classifyRiskLevelFromRgb([red, green, blue], colorTolerance);
      if (!riskLevel) {
        unmatchedSamplesCount += 1;
        continue;
      }

      const geoCenter = transform.mapPixelToGeo([pixelX + 0.5, pixelY + 0.5]);
      const weight = step * step;

      samples.push({
        riskLevel,
        pixelCenter: [pixelX + 0.5, pixelY + 0.5],
        geoCenter,
        weight
      });
      riskWeightByLevel[riskLevel] += weight;
    }
  }

  return {
    samples,
    riskWeightByLevel,
    dominantRiskLevel: resolveDominantRiskFromWeights(riskWeightByLevel, "least_severe"),
    unmatchedSamplesCount
  };
}

export function buildRiskCellFeatureCollection(
  imageData: RgbaImageDataLike,
  calibration: ZoneImageCalibration
): RiskCellFeatureCollection {
  const step = Math.max(1, calibration.sampleStepPx ?? 2);
  const colorTolerance = Math.max(8, calibration.colorTolerance ?? DEFAULT_COLOR_TOLERANCE);
  const transform = buildProjectiveTransform(calibration.controlPoints);
  const features: RiskCellFeature[] = [];

  for (let y = 0; y < imageData.height; y += step) {
    for (let x = 0; x < imageData.width; x += step) {
      const pixelX = Math.min(imageData.width - 1, x + Math.floor(step / 2));
      const pixelY = Math.min(imageData.height - 1, y + Math.floor(step / 2));
      const pixelIndex = (pixelY * imageData.width + pixelX) * 4;
      const red = imageData.data[pixelIndex] ?? 0;
      const green = imageData.data[pixelIndex + 1] ?? 0;
      const blue = imageData.data[pixelIndex + 2] ?? 0;
      const alpha = imageData.data[pixelIndex + 3] ?? 255;

      if (alpha < 20) {
        continue;
      }

      const riskLevel = classifyRiskLevelFromRgb([red, green, blue], colorTolerance);
      if (!riskLevel) {
        continue;
      }

      const left = x;
      const top = y;
      const right = Math.min(imageData.width, x + step);
      const bottom = Math.min(imageData.height, y + step);

      const geoTopLeft = transform.mapPixelToGeo([left, top]);
      const geoTopRight = transform.mapPixelToGeo([right, top]);
      const geoBottomRight = transform.mapPixelToGeo([right, bottom]);
      const geoBottomLeft = transform.mapPixelToGeo([left, bottom]);

      features.push({
        type: "Feature",
        properties: {
          risk_level: riskLevel
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [geoTopLeft[0], geoTopLeft[1]],
              [geoTopRight[0], geoTopRight[1]],
              [geoBottomRight[0], geoBottomRight[1]],
              [geoBottomLeft[0], geoBottomLeft[1]],
              [geoTopLeft[0], geoTopLeft[1]]
            ]
          ]
        }
      });
    }
  }

  return {
    type: "FeatureCollection",
    features
  };
}
