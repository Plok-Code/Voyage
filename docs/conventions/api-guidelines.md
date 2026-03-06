# API Guidelines

## Principes
- REST JSON, versionnée (`/api/v1/...`).
- Contrats documentés et testés.
- Compatibilité ascendante sur les versions mineures.

## Schéma commun de réponse
Réponse succès:
```json
{
  "data": {},
  "meta": {
    "generated_at": "2026-02-19T10:00:00Z"
  }
}
```

Réponse erreur:
```json
{
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "Country not found"
  }
}
```

## Versionning
- Breaking change -> nouvelle version majeure (`/api/v2`).
- Ajout de champ optionnel -> mineure.
- Suppression de champ: déprécation annoncée puis retrait planifié.

## Cache
- `ETag` obligatoire sur endpoints de référence.
- `Cache-Control` adapté par type de donnée.
- Utiliser `stale-while-revalidate` sur données rarement modifiées.

## Localisation
- Paramètre `lang` explicite (`fr`, `en`) avec fallback défini.
- Champs textuels localisés séparés des identifiants stables (iso2, ids).
