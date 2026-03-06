Format attendu pour une calibration pays (exemple):

```json
{
  "iso2": "IN",
  "sampleStepPx": 2,
  "colorTolerance": 64,
  "controlPoints": [
    { "pixel": [0, 0], "geo": [68.0, 37.0] },
    { "pixel": [680, 0], "geo": [97.5, 37.0] },
    { "pixel": [680, 761], "geo": [97.5, 6.0] },
    { "pixel": [0, 761], "geo": [68.0, 6.0] }
  ]
}
```

Notes:
- Les 4 points ci-dessus sont un exemple de structure, pas des valeurs de production.
- En prod, il faut des points de controle exacts (au moins 4, souvent 8+) pour une precision elevee.
- Le moteur de projection est dans:
  `src/modules/vigilance-map/infrastructure/zone-georeference.ts`
