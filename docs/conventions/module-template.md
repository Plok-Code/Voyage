# Module Template

## Arborescence recommandée
```text
src/modules/<module>/
  domain/
  application/
  infrastructure/
  ui/
  index.ts
```

## Checklist création module
1. Définir le modèle métier (`domain`).
2. Écrire les cas d'usage (`application`).
3. Brancher les adaptateurs externes (`infrastructure`).
4. Implémenter les composants (`ui`).
5. Exposer uniquement l'API publique dans `index.ts`.
6. Ajouter tests unitaires et tests d'intégration minimum.
7. Mettre à jour la documentation/ADR si décision structurante.
