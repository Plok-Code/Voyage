"use client";

import { useMemo, useState } from "react";

import dynamic from "next/dynamic";

import type { RiskLevel, VigilanceCountry } from "@pays/domain";
import { RISK_LEVEL_LABEL_FR } from "@pays/domain";
import { RiskBadge } from "@pays/ui";

import type { VigilanceMapGeometry } from "../domain/vigilance-map-geometry";
import { RISK_LEVEL_ORDER, type RiskFilter } from "./leaflet-risk-colors";

const LeafletWorldMap = dynamic(
  () => import("./leaflet-world-map").then((module) => module.LeafletWorldMap),
  {
    ssr: false,
    loading: () => (
      <div className="leaflet-map-surface" aria-label="Chargement carte mondiale">
        <div className="leaflet-map map-loading">Chargement de la carte...</div>
      </div>
    )
  }
);

export interface VigilanceMapSectionProps {
  countries: VigilanceCountry[];
  geometry: VigilanceMapGeometry;
}

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function isCountryVisibleForFilter(country: VigilanceCountry, riskFilter: RiskFilter): boolean {
  return riskFilter === "all" || country.riskLevel === riskFilter;
}

export function VigilanceMapSection({ countries, geometry }: VigilanceMapSectionProps) {
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [focusIso2, setFocusIso2] = useState<string | null>(null);
  const [selectedIso2, setSelectedIso2] = useState<string | null>(null);

  const countriesByIso2 = useMemo(() => {
    return new Map(countries.map((country) => [country.iso2, country]));
  }, [countries]);

  const selectedCountry = useMemo(() => {
    if (!selectedIso2) {
      return null;
    }

    return countriesByIso2.get(selectedIso2) ?? null;
  }, [countriesByIso2, selectedIso2]);

  const filteredCountries = useMemo(() => {
    const normalizedQuery = normalizeSearch(searchQuery);
    return countries.filter((country) => {
      if (!isCountryVisibleForFilter(country, riskFilter)) {
        return false;
      }

      if (normalizedQuery.length === 0) {
        return true;
      }

      return normalizeSearch(country.nameFr).includes(normalizedQuery);
    });
  }, [countries, riskFilter, searchQuery]);

  const countriesByRiskLevel = useMemo(() => {
    const groupedCountries = new Map<RiskLevel, VigilanceCountry[]>(
      RISK_LEVEL_ORDER.map((riskLevel) => [riskLevel, []])
    );

    for (const country of filteredCountries) {
      const bucket = groupedCountries.get(country.riskLevel);
      if (bucket) {
        bucket.push(country);
      }
    }

    for (const riskLevel of RISK_LEVEL_ORDER) {
      const bucket = groupedCountries.get(riskLevel);
      if (bucket) {
        bucket.sort((leftCountry, rightCountry) => leftCountry.nameFr.localeCompare(rightCountry.nameFr, "fr"));
      }
    }

    return groupedCountries;
  }, [filteredCountries]);

  const searchMatch = useMemo(() => {
    const normalizedQuery = normalizeSearch(searchQuery);
    if (normalizedQuery.length === 0) {
      return null;
    }

    return (
      countries.find((country) => {
        if (!isCountryVisibleForFilter(country, riskFilter)) {
          return false;
        }

        return normalizeSearch(country.nameFr).includes(normalizedQuery);
      }) ?? null
    );
  }, [countries, riskFilter, searchQuery]);

  function handleSelectCountry(country: VigilanceCountry): void {
    setSelectedIso2(country.iso2);
  }

  function focusMatchedCountry(): void {
    if (!searchMatch) {
      return;
    }

    setSelectedIso2(searchMatch.iso2);
    setFocusIso2(searchMatch.iso2);
  }

  return (
    <section aria-labelledby="vigilance-title" className="panel">
      <header className="panel-header">
        <h2 id="vigilance-title">Carte de vigilance mondiale interactive</h2>
        <p>
          Cliquez un pays pour voir le detail. Le mode zones precises est optionnel et plus lourd a charger.
        </p>
      </header>

      <div className="risk-controls" role="group" aria-label="Filtrer par niveau de vigilance">
        <button
          type="button"
          className={`filter-button ${riskFilter === "all" ? "is-active" : ""}`}
          onClick={() => setRiskFilter("all")}
          aria-pressed={riskFilter === "all"}
        >
          Tous
        </button>
        {RISK_LEVEL_ORDER.map((riskLevel) => (
          <button
            key={riskLevel}
            type="button"
            className={`filter-button ${riskFilter === riskLevel ? "is-active" : ""}`}
            onClick={() => setRiskFilter(riskLevel)}
            aria-pressed={riskFilter === riskLevel}
          >
            {RISK_LEVEL_LABEL_FR[riskLevel]}
          </button>
        ))}
      </div>

      <label htmlFor="country-search" className="country-search-label">
        Rechercher et centrer un pays
      </label>
      <div className="search-row">
        <input
          id="country-search"
          className="input"
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Ex: Inde, Mali, Japon"
        />
        <button type="button" className="btn btn-primary" onClick={focusMatchedCountry} disabled={!searchMatch}>
          Centrer
        </button>
      </div>

      <div className="world-map-layout">
        <LeafletWorldMap
          countries={countries}
          markers={geometry.markers}
          riskFilter={riskFilter}
          selectedIso2={selectedIso2}
          selectedCountry={selectedCountry}
          focusIso2={focusIso2}
          onSelectCountry={handleSelectCountry}
        />

        <aside className="country-detail-panel" aria-live="polite">
          {selectedCountry ? (
            <>
              <h3 className="country-detail-title">{selectedCountry.nameFr}</h3>
              <div className="country-detail-meta">
                <RiskBadge level={selectedCountry.riskLevel} />
                <span>{RISK_LEVEL_LABEL_FR[selectedCountry.riskLevel]}</span>
              </div>
              <p className="country-detail-updated">Mise a jour: {selectedCountry.lastUpdated}</p>
              {selectedCountry.hasMixedRisks && (
                <p className="country-detail-warning">Niveaux de vigilance mixtes selon les zones.</p>
              )}
              <div className="country-detail-actions">
                <a href={selectedCountry.adviceUrl} className="btn btn-primary btn-sm">
                  Voir le conseil complet
                </a>
                {selectedCountry.zoneMapImageUrl && (
                  <a href={selectedCountry.zoneMapImageUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    Carte officielle des zones
                  </a>
                )}
              </div>
              {selectedCountry.zoneMapImageUrl && (
                <figure className="zone-map-preview">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedCountry.zoneMapImageUrl}
                    alt={`Carte officielle des zones pour ${selectedCountry.nameFr}`}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              )}
              {selectedCountry.zoneRisks && selectedCountry.zoneRisks.length > 0 && (
                <ul className="zone-risk-list">
                  {selectedCountry.zoneRisks.slice(0, 8).map((zoneRisk) => (
                    <li key={`${selectedCountry.iso2}-${zoneRisk.label}`}>
                      <strong>{zoneRisk.label}</strong> - {RISK_LEVEL_LABEL_FR[zoneRisk.riskLevel]}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <h3 className="country-detail-title">Detail pays</h3>
              <p>Selectionnez un pays sur la carte pour afficher son niveau et son detail.</p>
            </>
          )}
        </aside>
      </div>

      <p className="map-attribution-note">
        Fond de carte: OpenStreetMap. Geodata: Natural Earth. Source vigilance: France Diplomatie.
      </p>

      <div className="country-groups" aria-live="polite">
        {RISK_LEVEL_ORDER.map((riskLevel) => {
          const groupedCountries = countriesByRiskLevel.get(riskLevel);
          if (!groupedCountries || groupedCountries.length === 0) {
            return null;
          }

          return (
            <section key={riskLevel} className="country-group" aria-labelledby={`country-group-${riskLevel}`}>
              <h3 id={`country-group-${riskLevel}`} className="country-group-title">
                {RISK_LEVEL_LABEL_FR[riskLevel]} ({groupedCountries.length})
              </h3>
              <ul className="country-list">
                {groupedCountries.map((country) => (
                  <li key={country.iso2} className="country-list-item">
                    <a href={country.adviceUrl} className="country-link">
                      <span>{country.nameFr}</span>
                      <RiskBadge level={country.riskLevel} />
                      {country.hasMixedRisks && <span className="last-updated">Zones mixtes</span>}
                      <span className="last-updated">Maj: {country.lastUpdated}</span>
                    </a>
                    {country.zoneMapImageUrl && (
                      <a href={country.zoneMapImageUrl} target="_blank" rel="noreferrer" className="country-link">
                        Voir la carte officielle des zones
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
