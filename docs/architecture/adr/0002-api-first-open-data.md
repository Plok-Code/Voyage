# 0002 - API-first et stratégie open data

- Date: 2026-02-19
- Statut: accepted

## Contexte
Le site doit agréger plusieurs sources ouvertes et rester réutilisable par des tiers.
La carte de vigilance et les pages pays doivent partager la même source de vérité.

## Décision
Adopter une stratégie API-first:
- définir les schémas et contrats de données avant les composants UI,
- exposer des endpoints publics versionnés (`/api/v1/...`),
- implémenter `ETag` et cache CDN sur les endpoints peu volatils.

## Conséquences
Positives:
- cohérence front/back,
- réutilisabilité de la donnée,
- meilleure maintenabilité.

Contraintes:
- discipline de versionning et compatibilité rétroactive.
