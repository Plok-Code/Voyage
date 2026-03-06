# Contributing

## Prérequis
- Node.js 20.11+
- pnpm 9+

## Workflow
1. Créer une branche `feature/<scope>-<topic>`.
2. Implémenter avec respect des conventions (`docs/conventions/`).
3. Exécuter:
```bash
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
```
4. Ouvrir une PR avec contexte, impacts et plan de test.

## Obligations
- Toute modification structurante -> ADR.
- Toute évolution API -> mise à jour des contrats.
- Toute feature UI critique -> vérification accessibilité.
