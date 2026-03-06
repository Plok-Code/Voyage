# Module Boundaries

## Règle d'or
Un module ne peut dépendre que:
- de son propre code,
- des packages partagés (`packages/*`),
- des interfaces publiques d'autres modules.

Il ne peut jamais importer des fichiers internes d'un autre module.

## Structure d'un module
Exemple: `apps/web/src/modules/vigilance-map`
- `domain/`: types métier, invariants, règles de validation.
- `application/`: use-cases et orchestration.
- `infrastructure/`: appels API, mappers, adaptateurs.
- `ui/`: composants React de la feature.
- `index.ts`: exports publics uniquement.

## Direction des dépendances
Autorisé:
- `ui -> application`
- `application -> domain`
- `infrastructure -> domain`
- `ui -> shared`

Interdit:
- `domain -> ui`
- `domain -> infrastructure`
- `module A -> module B/internal/*`

## Contrats entre modules
- Toutes les interactions inter-modules passent par:
  - types partagés `packages/domain`,
  - contrats API `packages/api-contracts`,
  - fonctions exportées explicitement par `index.ts`.

## Contrôle technique recommandé
- ESLint boundaries/no-restricted-imports.
- CI bloquante sur import illégal.
