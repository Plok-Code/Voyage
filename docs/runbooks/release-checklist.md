# Release Checklist

## Avant release
- Vérifier changements API (breaking/non-breaking).
- Exécuter lint, typecheck, tests unitaires et e2e.
- Vérifier score accessibilité des pages critiques.
- Vérifier cache headers (`ETag`, `Cache-Control`) sur endpoints publics.

## Validation fonctionnelle
- Carte de vigilance: hover/click/filtre.
- Liens SEO: pages pays accessibles sans JS.
- Fallback: image statique ou liste HTML si JS désactivé.

## Après release
- Contrôler erreurs 4xx/5xx et temps de réponse.
- Contrôler taux de cache hit CDN.
- Vérifier que les datasets sont à jour.
