export interface VigilanceMapPathFeature {
  iso2: string;
  path: string;
  nameFr: string;
  adviceUrl: string;
}

export interface VigilanceMapMarkerFeature {
  iso2: string;
  latLng: [number, number];
  nameFr: string;
  adviceUrl: string;
}

export interface VigilanceMapProjection {
  centralMeridian: number;
  bbox: {
    xMin: number;
    yMin: number;
    xMax: number;
    yMax: number;
  };
}

export interface VigilanceMapGeometry {
  width: number;
  height: number;
  projection: VigilanceMapProjection;
  paths: VigilanceMapPathFeature[];
  markers: VigilanceMapMarkerFeature[];
}

export interface VigilanceCountryReference {
  iso2: string;
  nameFr: string;
  adviceUrl: string;
}
