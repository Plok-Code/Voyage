# Coding Standards

## Langage et outillage
- TypeScript strict obligatoire.
- Aucun `any` sans justification commentée.
- Fonctions courtes, nommage explicite, zéro logique métier dans les composants "dumb".

## Nommage
- Fichiers: `kebab-case.ts`.
- Composants React: `PascalCase.tsx`.
- Fonctions/variables: `camelCase`.
- Types/interfaces: `PascalCase`.
- Constantes globales: `UPPER_SNAKE_CASE`.

## Imports
- Toujours importer via API publique d'un module (`index.ts`).
- Interdiction des imports relatifs profonds inter-modules.
- Utiliser les alias TypeScript (`@/modules/...`, `@pays/...`) quand disponibles.

## Patterns
- Domain logic dans `domain/` et `application/`, pas dans `ui/`.
- Mapper explicitement les DTO API vers types métier.
- Valider les données externes à l'entrée (zod recommandé).

## Error handling
- Les erreurs externes sont transformées en erreurs métier explicites.
- Les messages côté UI restent orientés utilisateur.
- Aucune fuite de stack ou de secrets dans les réponses API.

## Comments et docs
- Commentaires uniquement pour expliquer un choix non évident.
- Toute décision structurante doit avoir un ADR.
