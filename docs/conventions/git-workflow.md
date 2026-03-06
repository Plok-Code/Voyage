# Git Workflow

## Branching
- `main`: branche stable et déployable.
- `feature/<scope>-<topic>` pour les développements.
- `hotfix/<topic>` pour corrections urgentes.

## Commits
- Convention: Conventional Commits.
- Exemples:
  - `feat(vigilance-map): add risk filter legend`
  - `fix(api): handle missing iso2 mapping`
  - `docs(architecture): add module boundary rules`

## Pull requests
- Petite taille, objectif unique.
- Checklist obligatoire:
  - tests passants,
  - docs mises à jour si besoin,
  - impact accessibilité évalué,
  - impact API/versionning évalué.

## Merge
- Squash merge autorisé pour garder un historique lisible.
- Aucune PR sans revue sur modules sensibles (API publique, sécurité, accessibilité).
