Ce dossier hebergera les datasets statiques de fallback (MVP) servis en assets publics.
La source de verite cible reste l'API `/api/v1/...` alimentee par scraping responsable (robots.txt respecte)
et, a terme, par CMS/sources ouvertes.

Geo-data actuellement versionnee:
- `ne_110m_admin_0_countries.geojson` (Natural Earth) pour la carte monde Leaflet.

Geo-data precision zone (nouveau):
- `zone-calibrations/*.json` (a creer) : points de controle image -> geo pour chaque carte pays.
- sortie cible (a generer): `zone-grids/*.geojson` avec micro-cellules colorees (vert/jaune/orange/rouge)
  derivees de l'image officielle via calibration projective.
