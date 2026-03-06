import type {
  VigilanceCountryReference,
  VigilanceMapGeometry,
  VigilanceMapMarkerFeature,
  VigilanceMapPathFeature
} from "../domain/vigilance-map-geometry";
import rawGeometry from "./datasets/diplomatie-world-map.json";

interface RawGeometryShape {
  iso2: string;
  name_fr: string;
  advice_url: string;
}

interface RawPathShape extends RawGeometryShape {
  path: string;
}

interface RawMarkerShape extends RawGeometryShape {
  lat_lng: number[];
}

interface RawGeometryDataset {
  width: number;
  height: number;
  projection: {
    central_meridian: number;
    bbox: {
      x_min: number;
      y_min: number;
      x_max: number;
      y_max: number;
    };
  };
  paths: RawPathShape[];
  markers: RawMarkerShape[];
}

const geometryDataset: RawGeometryDataset = rawGeometry;

function toLatLng(value: number[]): [number, number] {
  const latitude = value[0];
  const longitude = value[1];

  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return [0, 0];
  }

  return [latitude, longitude];
}

function toPathFeature(rawPath: RawPathShape): VigilanceMapPathFeature {
  return {
    iso2: rawPath.iso2,
    path: rawPath.path,
    nameFr: rawPath.name_fr,
    adviceUrl: rawPath.advice_url
  };
}

function toMarkerFeature(rawMarker: RawMarkerShape): VigilanceMapMarkerFeature {
  return {
    iso2: rawMarker.iso2,
    latLng: toLatLng(rawMarker.lat_lng),
    nameFr: rawMarker.name_fr,
    adviceUrl: rawMarker.advice_url
  };
}

const DIPLOMATIE_MAP_GEOMETRY: VigilanceMapGeometry = {
  width: geometryDataset.width,
  height: geometryDataset.height,
  projection: {
    centralMeridian: geometryDataset.projection.central_meridian,
    bbox: {
      xMin: geometryDataset.projection.bbox.x_min,
      yMin: geometryDataset.projection.bbox.y_min,
      xMax: geometryDataset.projection.bbox.x_max,
      yMax: geometryDataset.projection.bbox.y_max
    }
  },
  paths: geometryDataset.paths.map(toPathFeature),
  markers: geometryDataset.markers.map(toMarkerFeature)
};

function buildCountryReferences(): VigilanceCountryReference[] {
  const countriesByIso2 = new Map<string, VigilanceCountryReference>();

  for (const pathFeature of DIPLOMATIE_MAP_GEOMETRY.paths) {
    countriesByIso2.set(pathFeature.iso2, {
      iso2: pathFeature.iso2,
      nameFr: pathFeature.nameFr,
      adviceUrl: pathFeature.adviceUrl
    });
  }

  for (const markerFeature of DIPLOMATIE_MAP_GEOMETRY.markers) {
    if (!countriesByIso2.has(markerFeature.iso2)) {
      countriesByIso2.set(markerFeature.iso2, {
        iso2: markerFeature.iso2,
        nameFr: markerFeature.nameFr,
        adviceUrl: markerFeature.adviceUrl
      });
    }
  }

  return Array.from(countriesByIso2.values());
}

const DIPLOMATIE_COUNTRY_REFERENCES = buildCountryReferences();

export function getDiplomatieMapGeometry(): VigilanceMapGeometry {
  return DIPLOMATIE_MAP_GEOMETRY;
}

export function getDiplomatieCountryReferences(): VigilanceCountryReference[] {
  return DIPLOMATIE_COUNTRY_REFERENCES;
}
