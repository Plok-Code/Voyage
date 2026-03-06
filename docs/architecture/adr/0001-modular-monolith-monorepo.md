# 0001 - Modular monolith en monorepo

- Date: 2026-02-19
- Statut: accepted

## Contexte
Le projet démarre avec un périmètre large (voyage, sécurité, santé, transport, expatriation)
et doit évoluer rapidement sans explosion de complexité opérationnelle.

## Décision
Adopter un monorepo avec architecture "modular monolith":
- `apps/web` pour l'application publique,
- `packages/*` pour domaines, UI partagée, contrats API et configs,
- séparation stricte des modules métier et de leurs frontières.

## Conséquences
Positives:
- démarrage rapide,
- cohérence du code,
- partage facile des types et composants,
- coût d'exploitation bas.

Risques:
- risque de couplage si frontières non respectées.

Mesures:
- conventions d'import,
- ADR obligatoires pour décisions structurantes,
- linting des dépendances.
