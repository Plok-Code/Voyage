# Repository Structure

## Vue d'ensemble
```text
apps/
  web/                      # Application publique
packages/
  domain/                   # Types et invariants metier partages
  api-contracts/            # Schémas et DTO publics
  api-client/               # Client typé pour APIs publiques
  ui/                       # Composants UI partagés
  config-eslint/            # Point central des règles lint
  config-typescript/        # Base TS commune
docs/
  architecture/             # Cible système + ADR
  conventions/              # Standards d'équipe
  runbooks/                 # Checklists d'exploitation/release
```

## Règle de croissance
- Ajouter un nouveau domaine fonctionnel dans `apps/web/src/modules/<module>`.
- Exposer uniquement via `index.ts`.
- Ajouter les contrats cross-module dans `packages/*` si partagés.
