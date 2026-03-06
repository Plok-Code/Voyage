# Testing Strategy

## Pyramide de tests
1. Unit tests (domain/application): majorité des tests.
2. Integration tests (API clients, mappers, routes).
3. E2E tests (parcours critiques utilisateur).

## Couverture cible
- Domain/application: >= 85%.
- UI critique et API publique: >= 70%.
- Les seuils sont des garde-fous, pas l'unique indicateur qualité.

## Parcours E2E minimaux
- Consulter carte de vigilance.
- Filtrer par niveau de risque.
- Ouvrir une page conseils pays.
- Utiliser la liste alternative accessible.

## Règles
- Un bug corrigé doit embarquer un test de non-régression.
- Les fixtures de données API sont versionnées.
- Les snapshots visuels ne remplacent pas les assertions métier.
