# Pays Platform

Plateforme web publique orientée voyageurs: vigilance, conseils pays, santé, transport,
alertes et informations pratiques pour touristes, expatriés et professionnels.

## Objectifs
- Centraliser des données voyage issues de sources ouvertes.
- Exposer une API publique versionnée et réutilisable.
- Offrir une expérience accessible, responsive et SEO-friendly.

## Stack cible
- Monorepo `pnpm` + orchestration `turbo`.
- App web dans `apps/web`.
- Packages partagés dans `packages/*`.

## Structure
- `apps/web`: application web publique.
- `packages/domain`: types et règles de domaine partagés.
- `packages/api-contracts`: schémas et contrats API.
- `packages/api-client`: client API typé.
- `packages/ui`: composants UI partagés.
- `docs/architecture`: architecture et ADR.
- `docs/conventions`: standards de code, API, tests, accessibilité.

## Démarrage
```bash
corepack pnpm install
corepack pnpm dev
```

## Documentation
- Architecture: `docs/architecture/README.md`
- Conventions: `docs/conventions/`
- Runbooks: `docs/runbooks/`
