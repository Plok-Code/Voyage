"use client";

import { useEffect, useRef, useState } from "react";

import L from "leaflet";

import type { VigilanceCountry } from "@pays/domain";
import { RISK_LEVEL_LABEL_FR } from "@pays/domain";

import { riskLevelFillColor, riskLevelFillOpacity } from "./leaflet-risk-colors";

interface LeafletCountryPrecisionMapProps {
  country: VigilanceCountry | null;
}

interface PreciseZonesApiResponse {
  data?: {
    zones_geojson?: GeoJSON.FeatureCollection<
      GeoJSON.Geometry,
      {
        risk_level?: string;
      }
    >;
    stats?: {
      inside_matched_cells_count?: number;
    };
  };
}

function parseRiskLevel(
  value: string | null | undefined
): "normal" | "vigilance_renforcee" | "deconseille_sauf_raison" | "formellement_deconseille" | null {
  return value === "normal" ||
    value === "vigilance_renforcee" ||
    value === "deconseille_sauf_raison" ||
    value === "formellement_deconseille"
    ? value
    : null;
}

export function LeafletCountryPrecisionMap({ country }: LeafletCountryPrecisionMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const zonesLayerRef = useRef<L.GeoJSON | null>(null);
  const [statusText, setStatusText] = useState<string>("");

  useEffect(() => {
    if (mapRef.current || !mapContainerRef.current) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      zoomSnap: 0.25,
      minZoom: 2,
      maxZoom: 9
    });
    map.setView([20, 0], 2.25);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 9,
      minZoom: 2
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      zonesLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    if (zonesLayerRef.current) {
      zonesLayerRef.current.remove();
      zonesLayerRef.current = null;
    }

    const activeCountry = country;
    if (activeCountry === null || !activeCountry.zoneMapImageUrl) {
      setStatusText(activeCountry ? "Aucune carte de zones officielle disponible pour ce pays." : "");
      return;
    }
    const activeCountryIso2 = activeCountry.iso2;

    const abortController = new AbortController();

    async function loadCountryZones(): Promise<void> {
      try {
        setStatusText("Chargement des zones precises...");

        const response = await fetch(
          `/api/v1/vigilance-map/zones?lang=fr&iso2=${encodeURIComponent(activeCountryIso2)}&density=ultra`,
          {
            signal: abortController.signal,
            cache: "default"
          }
        );
        if (!response.ok) {
          setStatusText("Impossible de charger les zones precises pour ce pays.");
          return;
        }

        const payload = (await response.json()) as PreciseZonesApiResponse;
        const geoJson = payload.data?.zones_geojson;
        if (!geoJson || geoJson.type !== "FeatureCollection") {
          setStatusText("Aucune zone georeferencee disponible.");
          return;
        }

        const layer = L.geoJSON(geoJson as GeoJSON.GeoJsonObject, {
          style: (feature): L.PathOptions => {
            const riskLevel = parseRiskLevel(
              typeof feature?.properties?.risk_level === "string" ? feature.properties.risk_level : null
            );
            if (!riskLevel) {
              return {
                stroke: false,
                fillColor: "#dfe7f4",
                fillOpacity: 0.26
              };
            }

            return {
              stroke: false,
              fillColor: riskLevelFillColor(riskLevel),
              fillOpacity: Math.min(0.88, riskLevelFillOpacity(riskLevel) + 0.06)
            };
          },
          onEachFeature: (feature, featureLayer) => {
            const riskLevel = parseRiskLevel(
              typeof feature.properties?.risk_level === "string" ? feature.properties.risk_level : null
            );
            const tooltipText = riskLevel ? RISK_LEVEL_LABEL_FR[riskLevel] : "Niveau inconnu";
            featureLayer.bindTooltip(tooltipText, {
              sticky: true,
              direction: "top",
              opacity: 0.95,
              className: "vigilance-country-tooltip"
            });
          }
        });

        const targetMap = mapRef.current;
        if (!targetMap) {
          return;
        }

        layer.addTo(targetMap);
        zonesLayerRef.current = layer;

        const layerBounds = layer.getBounds();
        if (layerBounds.isValid()) {
          targetMap.fitBounds(layerBounds.pad(0.1), {
            animate: true,
            maxZoom: 8
          });
        }

        const matchedCells = payload.data?.stats?.inside_matched_cells_count ?? 0;
        setStatusText(
          matchedCells > 0
            ? `Zones precises chargees (${matchedCells} cellules).`
            : "Carte chargee, sans cellules exploitables."
        );
      } catch {
        if (abortController.signal.aborted) {
          return;
        }
        setStatusText("Erreur pendant le chargement des zones precises.");
      }
    }

    void loadCountryZones();

    return () => {
      abortController.abort();
    };
  }, [country]);

  if (!country) {
    return null;
  }

  return (
    <div className="country-precision-map-panel">
      <h4 className="country-precision-map-title">Carte zones precises (OpenStreetMap)</h4>
      <div className="country-precision-map-surface">
        <div ref={mapContainerRef} className="country-precision-map" />
      </div>
      <p className="country-precision-map-status">{statusText}</p>
    </div>
  );
}
