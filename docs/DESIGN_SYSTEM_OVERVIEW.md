# 🎨 Vue d'ensemble du Design System

## Fichiers créés

```
docs/
├── DESIGN_SYSTEM.md                    # Charte graphique complète
├── DESIGN_SYSTEM_OVERVIEW.md           # Ce fichier
└── design-system/
    ├── IMPLEMENTATION_GUIDE.md         # Guide d'implémentation
    ├── colors.css                      # Palette de couleurs
    ├── typography.css                  # Typographie
    ├── spacing.css                     # Espacements & Grille
    ├── shadows.css                     # Ombres & Animations
    ├── components.css                  # Composants UI
    ├── globals-new.css                 # Styles globaux complets
    ├── logo.svg                        # Logo officiel
    └── illustration-hero.svg           # Illustration Hero
```

## 🎯 Concept Créatif

**"L'aventure apaisée"**

Une identité visuelle qui fusionne :
- 🎈 **Légèreté** des montgolfières (pastel, rêverie)
- 🌍 **Internationalité** du voyage (globe terrestre)
- ✨ **Modernité** connectée (néons subtils)

## 🖌️ Palette de Couleurs

### Primaires (Ciel)
| Couleur | Hex | Usage |
|---------|-----|-------|
| Sky Dawn | `#7B8CDE` | Hero, accents |
| Sky Mid | `#5B6BB8` | Actions primaires |
| Sky Deep | `#3A4780` | Textes importants |

### Secondaires (Montgolfière)
| Couleur | Hex | Usage |
|---------|-----|-------|
| Lavender | `#B8A9C9` | Accents doux |
| Blush | `#E8B4B8` | Highlights |
| Cream | `#F5E6D3` | Backgrounds chauds |
| Sage | `#A8C5B5` | Succès |

### Risques (Niveaux de vigilance)
| Niveau | Couleur | Style |
|--------|---------|-------|
| Normal | `#7CB342` | Vert clair |
| Vigilance | `#E6A845` | Or + rayures |
| Déconseillé | `#E86A56` | Corail + diagonales |
| Formellement | `#C62828` | Rubis + croisé |

## 🔤 Typographie

- **Principale** : Outfit (Google Fonts)
- **Secondaire** : Space Grotesk (données techniques)
- **Icônes** : Phosphor Icons

## 🏗️ Composants Clés

| Composant | Classes CSS |
|-----------|-------------|
| Bouton Primaire | `btn btn-primary` |
| Bouton Secondaire | `btn btn-secondary` |
| Carte | `card` / `card-interactive` |
| Badge Normal | `badge badge-normal` |
| Badge Vigilance | `badge badge-vigilance` |
| Input | `input` |
| Search | `input input-search` |

## 📐 Grille & Layout

- **Container max** : 1200px
- **Gutter** : 24px
- **Breakpoints** : 640px, 768px, 1024px, 1280px

## 🎬 Animations

| Animation | Usage |
|-----------|-------|
| `animate-float` | Éléments décoratifs |
| `animate-pulse` | Alertes critiques |
| `animate-fade-in-up` | Apparition contenu |

## 🚀 Prochaines Étapes

1. **Remplacer globals.css** par `design-system/globals-new.css`
2. **Installer Phosphor Icons** : `npm install @phosphor-icons/react`
3. **Copier les assets** (logo.svg, illustration-hero.svg) dans `/public`
4. **Tester** les composants sur la page d'accueil
5. **Créer** les composants React correspondants

## 📱 Aperçu Visuel

```
┌─────────────────────────────────────────────────────────────┐
│  [🎈] Pays Platform              [Rechercher 🔍]  [👤]     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌─────────────────────────────────────────────────────┐  │
│   │                                                     │  │
│   │    "Voyagez informé,                              │  │
│   │     explorez en confiance"                        │  │
│   │                                                     │  │
│   │         [🔍 Rechercher un pays...]                 │  │
│   │                                                     │  │
│   └─────────────────────────────────────────────────────┘  │
│                                                             │
│   ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│   │  🇫🇷 France   │ │  🇯🇵 Japon    │ │  🇧🇷 Brésil   │      │
│   │  [Normal]    │ │  [Vigilance] │ │  [Normal]    │      │
│   └──────────────┘ └──────────────┘ └──────────────┘      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## 🎨 Assets à Créer (si besoin)

- [ ] Favicon multi-résolution
- [ ] Open Graph image (1200x630)
- [ ] Variantes du logo (dark mode)
- [ ] Illustrations additionnelles

---

*Design System créé le 19 février 2026*
