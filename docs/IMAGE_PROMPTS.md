# Prompts IA pour Pays Platform

## 🎨 Style visuel global

**Style recherché** : Illustration vectorielle plate, couleurs chaudes pastel, atmosphère rêveuse de voyage, dégradés ciel coucher de soleil.

---

## 1. Hero Background Illustration

### Prompt Midjourney v6 / DALL-E 3

```
A dreamy hot air balloon floating in a sunset sky, flat vector illustration style, warm pastel colors -- lavender pink sky gradient transitioning to soft orange and peach, fluffy stylized clouds, the balloon has a vintage wicker basket, geometric patterns on the balloon envelope in cream and dusty rose, mountains silhouette in the far background in deep purple, whimsical travel poster aesthetic, clean lines, no text, 16:9 aspect ratio, studio ghibli inspired color palette --ar 16:9 --style raw --v 6
```

**Utilisation** : Background de la section hero

---

## 2. Logo Illustration

### Prompt

```
Minimalist hot air balloon with a globe world map inside the envelope, flat design, vector style, color palette: lavender #B8A9C9, dusty rose #E8B4B8, deep blue #3A4780, the balloon envelope shows continents in subtle cream lines, wicker basket in warm tan, isolated on white background, clean geometric shapes, travel agency logo style, modern and friendly --ar 1:1 --v 6
```

**Utilisation** : Logo principal, favicon

---

## 3. World Map with Landmarks

### Prompt

```
Flat vector world map with famous landmarks popping up, Eiffel Tower, Big Ben, Statue of Liberty, Pyramids, pagoda, styled as paper cutouts, warm sunset gradient background from peach to lavender, airplane flying with dotted trail, stylized clouds, travel poster aesthetic, cream and terracotta color palette, whimsical and inviting, no text --ar 16:9 --v 6
```

**Utilisation** : Section carte ou about

---

## 4. Traveler Silhouette

### Prompt

```
Silhouette of a solo traveler with backpack looking at a giant glowing globe planet rising on the horizon, fantasy travel illustration, warm golden hour lighting, desert canyon landscape with rock formations in foreground, magical atmosphere, vector art style, colors: burnt orange, dusty pink, deep purple, gold accents, inspirational wanderlust mood --ar 3:2 --v 6
```

**Utilisation** : Section "À propos" ou inspiration

---

## 5. Japan Landscape (pour section Asie)

### Prompt

```
Japanese pagoda Chureito with Mount Fuji in background, cherry blossom trees in foreground pink petals falling, sunset sky in gradient of coral pink to lavender, traditional Japanese woodblock print style mixed with modern flat vector, travel poster aesthetic, warm inviting colors, no text --ar 16:9 --v 6
```

**Utilisation** : Card section destinations Asie

---

## 6. Safety/Vigilance Icon Set

### Prompt

```
Set of 4 flat icons for travel safety levels: 1) Green shield with checkmark for safe, 2) Yellow triangle with exclamation for caution, 3) Orange warning sign for warning, 4) Red stop hand for danger. Style: rounded corners, thick outlines, pastel fill colors, friendly modern look, consistent style, isolated on white background --ar 4:1 --v 6
```

**Utilisation** : Remplacer les badges de risque actuels

---

## 7. Pattern Clouds

### Prompt

```
Seamless pattern of stylized fluffy clouds, flat vector style, various cloud shapes, soft pastel colors: lavender, blush pink, peach, cream, on light blue gradient background, whimsical and dreamy, suitable for website background, tileable --ar 1:1 --v 6
```

**Utilisation** : Background subtil des sections

---

## 8. Hot Air Balloons Sky

### Prompt

```
Multiple colorful hot air balloons floating in a dreamy sky, various sizes creating depth, flat illustration style, balloons in colors: dusty rose, lavender, peach, cream, mint green, stylized clouds, birds flying, sunset gradient sky from orange to purple, whimsical travel vibes, wide composition --ar 21:9 --v 6
```

**Utilisation** : Header background ou footer

---

## 9. Passport & Documents Illustration

### Prompt

```
Flat lay illustration of travel documents: passport, boarding pass, map, camera, sunglasses, arranged aesthetically, flat vector style, warm color palette: terracotta, cream, dusty pink, sage green, travel preparation theme, cozy wanderlust mood, no text --ar 4:3 --v 6
```

**Utilisation** : Section conseils voyage

---

## 10. World Monuments Collage

### Prompt

```
Collage of world famous landmarks arranged in an arc: Eiffel Tower, Colosseum, Sydney Opera House, Taj Mahal, Machu Picchu, Pyramids, stylized flat vector illustration, unified warm color palette: coral, gold, lavender, teal accents, clouds and airplane connecting them, travel around the world theme, friendly and inviting --ar 16:9 --v 6
```

**Utilisation** : Section footer ou world coverage

---

## 🛠️ Outils recommandés

### Gratuits
- **Microsoft Copilot (DALL-E 3)** : 15 images/jour gratuites
- **Leonardo.ai** : Génération gratuite quotidienne
- **Playground AI** : Version gratuite disponible

### Payants
- **Midjourney** : $10/mois - Meilleure qualité artistique
- **Adobe Firefly** : Intégré à Creative Cloud

### Optimisation
Pour les images web :
- Format : WebP ou PNG
- Taille hero : 1920x1080px minimum
- Compression : TinyPNG ou Squoosh
- Lazy loading pour performance

---

## 📁 Structure recommandée

```
public/
├── images/
│   ├── hero-bg.jpg           (Hot air balloon sunset)
│   ├── logo.svg              (Balloon + globe)
│   ├── world-map.jpg         (Map with landmarks)
│   ├── traveler-globe.jpg    (Traveler silhouette)
│   ├── japan-pagoda.jpg      (Japan section)
│   ├── pattern-clouds.png    (Seamless pattern)
│   ├── balloons-sky.jpg      (Multiple balloons)
│   ├── travel-documents.jpg  (Conseils section)
│   └── monuments-collage.jpg (Footer)
└── icons/
    ├── safety-levels.svg     (4 safety icons)
    └── ...
```
