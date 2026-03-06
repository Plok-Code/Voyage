# Accessibility Standards

## Niveau cible
- WCAG 2.2 AA minimum.

## Exigences globales
- Navigation clavier complète.
- Focus visible sur tous les éléments interactifs.
- Contraste texte et composants conforme AA.
- Alternative textuelle pour toute information visuelle critique.

## Carte de vigilance
- Ne jamais coder l'information uniquement par couleur.
- Utiliser motifs, labels et légende explicite.
- Proposer une liste des pays par niveau, exploitable sans carte.
- Tooltips accessibles et lisibles par lecteurs d'écran.

## Process qualité
- Audit axe/Lighthouse en CI.
- Tests manuels clavier à chaque release.
- Critère bloquant: aucune régression sur les parcours de base.
