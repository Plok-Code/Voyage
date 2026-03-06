# System Overview

## Objectif produit
Construire une plateforme web publique de référence pour les voyageurs:
- conseils officiels par destination,
- niveau de vigilance cartographié et filtrable,
- informations pratiques (santé, visa, transport, sécurité),
- alertes et mises à jour ouvertes via API.

## Principes d'architecture
1. API-first et data-driven.
2. Accessibilité native (WCAG AA) dès la conception.
3. Progressive enhancement (HTML lisible sans JS).
4. SEO robuste (les pages et liens restent indexables sans carte interactive).
5. Modular monolith au départ, extraction possible vers microservices si nécessaire.

## Architecture logique (cible)

### Presentation layer
- `apps/web`: rendu UI (SSR/SSG/ISR), navigation, recherche, carte interactive.

### Application layer
- Cas d'usage orchestrés par module:
  - récupérer les données de vigilance,
  - agréger les données pays depuis APIs ouvertes,
  - construire les vues et payloads API publics.

### Domain layer
- Modèles métier stables:
  - `Country`,
  - `VigilanceStatus`,
  - `TravelAdvice`,
  - `TravelAlert`,
  - `HealthRequirement`,
  - `VisaRequirement`.

### Infrastructure layer
- Clients externes (APIs ouvertes, géodonnées, CMS).
- Cache (ETag, CDN, cache applicatif).
- Observabilité (logs, métriques, traces).

## Bounded contexts
- `vigilance-map`: niveaux de risque, légende, filtres, rendu carte.
- `countries`: référentiel pays, iso2/iso3, libellés localisés.
- `travel-advice`: contenu officiel par destination.
- `health`: vaccins, risques sanitaires, assurance.
- `transport`: mobilité, frontières, aérien/rail.
- `alerts`: alertes temps réel et historique.
- `user-profile` (optionnel): préférences, favoris, abonnements.

Chaque contexte doit:
- exposer une API interne claire,
- encapsuler ses règles métier,
- interdire l'accès direct à ses détails internes depuis d'autres contextes.

## Flux de données principal
1. Un collecteur lit les sources ouvertes et le CMS.
2. Les données sont normalisées dans des contrats internes.
3. Le backend publie des endpoints publics (`/api/...`) versionnés.
4. Le front consomme ces endpoints et rend des composants accessibles.

## Caches et performance
- CDN en front des APIs publiques.
- `ETag` + `If-None-Match` sur les endpoints data.
- Payloads compacts (TopoJSON simplifié, pagination pour listes lourdes).
- Chargement différé des composants coûteux (carte, analytics).

## Sécurité et conformité
- API publique en lecture seule par défaut.
- Limitation de débit au niveau CDN.
- Journalisation des erreurs sans fuite de données sensibles.
- Attribution explicite des sources de géodonnées.
