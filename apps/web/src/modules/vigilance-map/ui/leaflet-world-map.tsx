"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import L from "leaflet";

import type { VigilanceCountry } from "@pays/domain";
import { RISK_LEVEL_LABEL_FR } from "@pays/domain";

import type { VigilanceMapMarkerFeature } from "../domain/vigilance-map-geometry";
import {
  type RiskFilter,
  riskLevelFillColor,
  riskLevelFillOpacity,
  riskLevelStrokeColor
} from "./leaflet-risk-colors";
import { resolveIso2FromNaturalEarthFeature, WORLD_COUNTRIES_GEOJSON_PATH } from "./leaflet-world-geojson";

interface LeafletWorldMapProps {
  countries: VigilanceCountry[];
  markers: VigilanceMapMarkerFeature[];
  riskFilter: RiskFilter;
  selectedIso2: string | null;
  selectedCountry: VigilanceCountry | null;
  focusIso2: string | null;
  onSelectCountry: (country: VigilanceCountry) => void;
}

interface NaturalEarthFeatureCollection {
  type: "FeatureCollection";
  features: Array<GeoJSON.Feature<GeoJSON.Geometry, Record<string, unknown>>>;
}

interface PreciseZonesApiResponse {
  data?: {
    zones_geojson?: GeoJSON.FeatureCollection<GeoJSON.Geometry, Record<string, unknown>>;
    stats?: {
      inside_matched_cells_count?: number;
    };
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function countryMatchesFilter(country: VigilanceCountry, riskFilter: RiskFilter): boolean {
  return riskFilter === "all" || country.riskLevel === riskFilter;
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

function buildCountryStyle(
  country: VigilanceCountry | null,
  riskFilter: RiskFilter,
  selectedIso2: string | null,
  iso2: string
): L.PathOptions {
  if (!country) {
    return {
      color: "#8ba0c7",
      weight: 0.45,
      opacity: 0.65,
      fillColor: "#dfe7f4",
      fillOpacity: 0.35
    };
  }

  const isVisible = countryMatchesFilter(country, riskFilter);
  const isSelected = selectedIso2 === iso2;
  const baseFillOpacity = riskLevelFillOpacity(country.riskLevel);

  return {
    color: riskLevelStrokeColor(country.riskLevel),
    weight: isSelected ? 1.5 : 0.75,
    opacity: isVisible ? 0.9 : 0.35,
    fillColor: riskLevelFillColor(country.riskLevel),
    fillOpacity: isVisible ? (isSelected ? Math.min(0.92, baseFillOpacity + 0.2) : baseFillOpacity) : 0.1,
    dashArray:
      country.hasMixedRisks
        ? "4 2"
        : country.riskLevel === "deconseille_sauf_raison"
          ? "2 3"
          : undefined
  };
}

function buildTooltipHtml(country: VigilanceCountry): string {
  const countryName = escapeHtml(country.nameFr);
  const riskLabel = escapeHtml(RISK_LEVEL_LABEL_FR[country.riskLevel]);
  const updatedAt = escapeHtml(country.lastUpdated);
  const mixedRiskLabel = country.hasMixedRisks ? "<div><em>Zones mixtes</em></div>" : "";
  return `
    <div class="map-tooltip-content">
      <strong>${countryName}</strong>
      <div>${riskLabel}</div>
      ${mixedRiskLabel}
      <div>Maj: ${updatedAt}</div>
    </div>
  `;
}

export function LeafletWorldMap({
  countries,
  markers,
  riskFilter,
  selectedIso2,
  selectedCountry,
  focusIso2,
  onSelectCountry
}: LeafletWorldMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const worldLayerRef = useRef<L.GeoJSON | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const preciseZonesLayerRef = useRef<L.GeoJSON | null>(null);
  const boundsByIso2Ref = useRef<Map<string, L.LatLngBounds>>(new Map());
  const mappedIso2Ref = useRef<Set<string>>(new Set());
  const onSelectCountryRef = useRef(onSelectCountry);
  const [precisionStatus, setPrecisionStatus] = useState<string>("");

  const countriesByIso2 = useMemo(() => {
    return new Map(countries.map((country) => [country.iso2, country]));
  }, [countries]);

  useEffect(() => {
    onSelectCountryRef.current = onSelectCountry;
  }, [onSelectCountry]);

  useEffect(() => {
    if (mapRef.current || !mapContainerRef.current) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      worldCopyJump: true,
      zoomSnap: 0.25,
      minZoom: 2,
      maxZoom: 8
    });
    map.setView([20, 0], 2.25);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 8,
      minZoom: 2
    }).addTo(map);

    mapRef.current = map;

    const initialBoundsByIso2 = boundsByIso2Ref.current;
    const initialMappedIso2 = mappedIso2Ref.current;

    return () => {
      map.remove();
      mapRef.current = null;
      worldLayerRef.current = null;
      markerLayerRef.current = null;
      preciseZonesLayerRef.current = null;
      initialBoundsByIso2.clear();
      initialMappedIso2.clear();
    };
  }, []);

  useEffect(() => {
    const mapInstance = mapRef.current;
    if (!mapInstance || worldLayerRef.current) {
      return;
    }

    let isCancelled = false;

    async function loadWorldLayer(): Promise<void> {
      const response = await fetch(WORLD_COUNTRIES_GEOJSON_PATH, {
        cache: "force-cache"
      });
      if (!response.ok) {
        throw new Error(`Failed to load ${WORLD_COUNTRIES_GEOJSON_PATH}`);
      }

      const featureCollection = (await response.json()) as NaturalEarthFeatureCollection;
      if (isCancelled) {
        return;
      }

      const worldLayer = L.geoJSON(featureCollection as unknown as GeoJSON.GeoJsonObject, {
        style: (feature): L.PathOptions => {
          const properties = feature?.properties;
          const iso2 = resolveIso2FromNaturalEarthFeature(properties);
          if (!iso2) {
            return buildCountryStyle(null, riskFilter, selectedIso2, "");
          }

          const country = countriesByIso2.get(iso2) ?? null;
          return buildCountryStyle(country, riskFilter, selectedIso2, iso2);
        },
        onEachFeature: (feature, layer) => {
          const iso2 = resolveIso2FromNaturalEarthFeature(feature.properties);
          if (!iso2) {
            return;
          }

          mappedIso2Ref.current.add(iso2);

          if ("getBounds" in layer && typeof layer.getBounds === "function") {
            const layerBounds = layer.getBounds();
            const existingBounds = boundsByIso2Ref.current.get(iso2);
            if (!existingBounds) {
              boundsByIso2Ref.current.set(iso2, layerBounds);
            } else {
              existingBounds.extend(layerBounds);
            }
          }

          const country = countriesByIso2.get(iso2);
          if (!country) {
            return;
          }

          if (layer instanceof L.Path) {
            layer.on("mouseover", () => {
              layer.setStyle({
                weight: 1.2
              });
            });
            layer.on("mouseout", () => {
              layer.setStyle(buildCountryStyle(country, riskFilter, selectedIso2, iso2));
            });
          }

          layer.bindTooltip(buildTooltipHtml(country), {
            sticky: true,
            direction: "top",
            opacity: 0.95,
            className: "vigilance-country-tooltip"
          });

          layer.on("click", () => {
            onSelectCountryRef.current(country);
          });
        }
      });

      const targetMap = mapInstance;
      if (!targetMap) {
        return;
      }

      worldLayer.addTo(targetMap);
      worldLayerRef.current = worldLayer;
    }

    void loadWorldLayer();

    return () => {
      isCancelled = true;
    };
  }, [countriesByIso2, riskFilter, selectedIso2]);

  useEffect(() => {
    const worldLayer = worldLayerRef.current;
    if (!worldLayer) {
      return;
    }

    worldLayer.eachLayer((layer) => {
      if (!(layer instanceof L.Path)) {
        return;
      }

      const feature = (layer as L.Path & { feature?: GeoJSON.Feature }).feature;
      const iso2 = resolveIso2FromNaturalEarthFeature(feature?.properties);
      if (!iso2) {
        return;
      }

      const country = countriesByIso2.get(iso2) ?? null;
      layer.setStyle(buildCountryStyle(country, riskFilter, selectedIso2, iso2));

      if (country) {
        layer.unbindTooltip();
        layer.bindTooltip(buildTooltipHtml(country), {
          sticky: true,
          direction: "top",
          opacity: 0.95,
          className: "vigilance-country-tooltip"
        });
      }
    });
  }, [countriesByIso2, riskFilter, selectedIso2]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    if (markerLayerRef.current) {
      markerLayerRef.current.remove();
      markerLayerRef.current = null;
    }

    const markerLayer = L.layerGroup();
    for (const markerFeature of markers) {
      const country = countriesByIso2.get(markerFeature.iso2);
      if (!country) {
        continue;
      }

      if (mappedIso2Ref.current.has(country.iso2)) {
        continue;
      }

      if (!countryMatchesFilter(country, riskFilter)) {
        continue;
      }

      const isSelected = selectedIso2 === country.iso2;
      const marker = L.circleMarker(markerFeature.latLng, {
        radius: isSelected ? 6 : 4.5,
        color: riskLevelStrokeColor(country.riskLevel),
        weight: isSelected ? 1.8 : 1.1,
        opacity: 0.95,
        fillColor: riskLevelFillColor(country.riskLevel),
        fillOpacity: Math.min(0.95, riskLevelFillOpacity(country.riskLevel) + 0.2)
      });

      marker.bindTooltip(buildTooltipHtml(country), {
        sticky: true,
        direction: "top",
        opacity: 0.95,
        className: "vigilance-country-tooltip"
      });
      marker.on("click", () => {
        onSelectCountryRef.current(country);
      });
      markerLayer.addLayer(marker);
    }

    markerLayer.addTo(map);
    markerLayerRef.current = markerLayer;
  }, [countriesByIso2, markers, riskFilter, selectedIso2]);

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    if (preciseZonesLayerRef.current) {
      preciseZonesLayerRef.current.remove();
      preciseZonesLayerRef.current = null;
    }

    const activeCountry = selectedCountry;
    if (activeCountry === null || !activeCountry.zoneMapImageUrl) {
      setPrecisionStatus(activeCountry ? "Aucune carte de zones detaillee pour ce pays." : "");
      return;
    }
    const activeCountryIso2 = activeCountry.iso2;

    const abortController = new AbortController();

    async function loadPreciseZones(): Promise<void> {
      try {
        setPrecisionStatus("Chargement des zones detaillees...");

        async function fetchZonesForDensity(density: "ultra" | "balanced"): Promise<Response> {
          return fetch(
            `/api/v1/vigilance-map/zones?lang=fr&iso2=${encodeURIComponent(activeCountryIso2)}&density=${density}`,
            {
              signal: abortController.signal,
              cache: "default"
            }
          );
        }

        let response = await fetchZonesForDensity("ultra");
        let resolvedDensity: "ultra" | "balanced" = "ultra";
        if (!response.ok) {
          response = await fetchZonesForDensity("balanced");
          resolvedDensity = "balanced";
        }

        if (!response.ok) {
          setPrecisionStatus("Impossible de charger les zones detaillees.");
          return;
        }

        const payload = (await response.json()) as PreciseZonesApiResponse;
        const zonesGeoJson = payload.data?.zones_geojson;
        if (!zonesGeoJson || zonesGeoJson.type !== "FeatureCollection") {
          setPrecisionStatus("Aucune zone georeferencee exploitable.");
          return;
        }

        const zonesLayer = L.geoJSON(zonesGeoJson as GeoJSON.GeoJsonObject, {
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
          onEachFeature: (feature, layer) => {
            const riskLevel = parseRiskLevel(
              typeof feature.properties?.risk_level === "string" ? feature.properties.risk_level : null
            );
            const tooltipText = riskLevel ? RISK_LEVEL_LABEL_FR[riskLevel] : "Niveau inconnu";
            layer.bindTooltip(tooltipText, {
              sticky: true,
              direction: "top",
              opacity: 0.95,
              className: "vigilance-country-tooltip"
            });
          }
        });

        const liveMap = mapRef.current;
        if (!liveMap) {
          return;
        }

        zonesLayer.addTo(liveMap);
        preciseZonesLayerRef.current = zonesLayer;

        const zonesBounds = zonesLayer.getBounds();
        if (zonesBounds.isValid()) {
          liveMap.fitBounds(zonesBounds.pad(0.1), {
            animate: true,
            maxZoom: 7
          });
        }

        const matchedCells = payload.data?.stats?.inside_matched_cells_count ?? 0;
        setPrecisionStatus(
          matchedCells > 0
            ? `Zones detaillees affichees (${matchedCells} cellules, mode ${resolvedDensity}).`
            : "Carte detaillee chargee."
        );
      } catch {
        if (abortController.signal.aborted) {
          return;
        }
        setPrecisionStatus("Erreur pendant le chargement des zones detaillees.");
      }
    }

    void loadPreciseZones();

    return () => {
      abortController.abort();
    };
  }, [selectedCountry]);

  useEffect(() => {
    if (!focusIso2) {
      return;
    }

    const map = mapRef.current;
    if (!map) {
      return;
    }

    const countryBounds = boundsByIso2Ref.current.get(focusIso2);
    if (countryBounds && countryBounds.isValid()) {
      map.fitBounds(countryBounds.pad(0.2), {
        maxZoom: 5,
        animate: true
      });
      return;
    }

    const markerFeature = markers.find((marker) => marker.iso2 === focusIso2);
    if (markerFeature) {
      map.setView(markerFeature.latLng, 5, {
        animate: true
      });
    }
  }, [focusIso2, markers]);

  return (
    <div className="leaflet-map-surface" role="img" aria-label="Carte mondiale de vigilance interactive">
      <div ref={mapContainerRef} className="leaflet-map" />
      {precisionStatus.length > 0 && <p className="leaflet-precision-status">{precisionStatus}</p>}
    </div>
  );
}
