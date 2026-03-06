# @pays/web

Application web publique orientee voyageurs.

## Principes
- Rendu SEO-first (pages et liens HTML exploitables sans JS).
- Progressive enhancement pour interactions avancees.
- Accessibilite WCAG AA minimum.

## Modules actifs
- `vigilance-map`: flux de reference complet.
- autres modules: scaffold initial (`countries`, `health`, `transport`, etc.).

## Carte monde
- Rendu principal: Leaflet + fond OpenStreetMap.
- Couche pays: Natural Earth (`public/data/ne_110m_admin_0_countries.geojson`).
- Detail par pays: lien vers la carte officielle des zones (`zone_map_image_url`) extraite de France Diplomatie.
- Precision avancee: pipeline image->geo (calibration projective + micro-cellules colorees) pour afficher les zones locales sur la carte interactive.

## Variables d'environnement
- `USE_MOCK_DATA=true|false`: force l'usage du repository statique (`true`) ou API (`false`).
- `VIGILANCE_API_BASE_URL`: base URL de l'API vigilance (obligatoire quand `USE_MOCK_DATA=false`).
- `VIGILANCE_REFRESH_TOKEN`: token requis pour declencher un refresh manuel/cron sur `/api/v1/vigilance-map/refresh`.
- `VIGILANCE_CACHE_TTL_MS`: duree de validite du cache API live (defaut: `300000`).
- `VIGILANCE_ROBOTS_CACHE_TTL_MS`: duree de cache de `robots.txt` (defaut: `43200000`).
- `VIGILANCE_FETCH_TIMEOUT_MS`: timeout reseau du scraper (defaut: `25000`).
- `VIGILANCE_FETCH_CONCURRENCY`: nombre de workers scraper (defaut: `4`).
- `VIGILANCE_MIN_REQUEST_DELAY_MS`: delai minimal entre requetes vers diplomatie.gouv.fr (defaut: `1000`).
- `VIGILANCE_INCREMENTAL_COUNTRIES_MAX`: nb max de pays refreshes en mode incremental (defaut: `30`).
- `VIGILANCE_INCREMENTAL_FALLBACK_COUNT`: nb de pays relus en fallback incremental (defaut: `8`).
- `VIGILANCE_SCRAPER_USER_AGENT`: user-agent dedie au scraping responsable.
- `VIGILANCE_IMAGE_PRECISION_ENABLED=true|false`: active l'inference de niveau dominant par surface image georeferencee (defaut: `true`).
- `VIGILANCE_IMAGE_PRECISION_SAMPLE_STEP`: pas d'echantillonnage override (1 = ultra fin, plus lent).
- `VIGILANCE_IMAGE_PRECISION_MIN_COVERAGE_PERCENT`: couverture minimale pour accepter l'override image du niveau pays (defaut: `5`).
- `VIGILANCE_IMAGE_FETCH_TIMEOUT_MS`: timeout de telechargement d'image de zone (defaut: `25000`).
- `VIGILANCE_ZONE_PRECISION_CACHE_TTL_MS`: cache interne du pipeline de precision (defaut: `1800000`).
- `VIGILANCE_FIRST_RESPONSE_TIMEOUT_MS`: delai max de blocage initial avant fallback bootstrap et refresh en arriere-plan (defaut: `2500`).

## API vigilance
- `GET /api/v1/vigilance-map?lang=fr`: API publique vigilance (avec ETag + cache CDN).
- `GET /api/v1/vigilance-map?lang=fr&include_status=1`: inclut le statut runtime du crawler dans `meta.status`.
- `GET /api/v1/vigilance-map/zones?lang=fr&iso2=IN&density=balanced`: renvoie les micro-zones georeferencees (GeoJSON) pour overlay precis.
- Parametres `/zones`:
  - `iso2`: code pays ISO2 obligatoire.
  - `density`: `coarse|balanced|ultra` (volume de cellules).
  - `sample_step`: override numerique explicite (prioritaire sur `density`).
- Champs optionnels retournes par pays:
  - `zone_risks`: zones textuelles extraites de la section "Zones de vigilance".
  - `has_mixed_risks`: vrai si plusieurs niveaux coexistent dans un meme pays.
  - `zone_map_image_url`: URL de la carte officielle publiee sur diplomatie.gouv.fr.
- `POST /api/v1/vigilance-map/refresh`: force un refresh (cron). Auth par:
  - `Authorization: Bearer <VIGILANCE_REFRESH_TOKEN>` ou
  - header `x-vigilance-refresh-token` ou
  - query `?token=...`
- `?full=1` sur `/refresh`: force un crawl complet.

## Automatisation du refresh
- Workflow: `.github/workflows/vigilance-refresh.yml`.
- Frequence par defaut: toutes les 15 minutes.
- Secrets GitHub attendus:
  - `VIGILANCE_REFRESH_URL` (ex: `https://ton-domaine.tld/api/v1/vigilance-map/refresh`)
  - `VIGILANCE_REFRESH_TOKEN` (optionnel hors production, requis en production)
- Refresh manuel:
  - via GitHub Actions `workflow_dispatch`
  - ou appel direct: `POST /api/v1/vigilance-map/refresh?full=1`
