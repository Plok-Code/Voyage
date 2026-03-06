# 🌍 Pays Platform - Charte Graphique & Design System

> **Concept créatif** : "L'aventure apaisée"  
> Une identité qui évoque le voyage avec légèreté et rêverie (montgolfières), l'internationalité (globe terrestre), et la modernité connectée (néons subtils).

---

## 1. 🎨 PALETTE DE COULEURS

### Couleurs Primaires

| Token | Hex | RGB | Utilisation |
|-------|-----|-----|-------------|
| `--sky-dawn` | `#7B8CDE` | 123, 140, 222 | Ciel crépusculaire, hero backgrounds |
| `--sky-mid` | `#5B6BB8` | 91, 107, 184 | Actions primaires, boutons principaux |
| `--sky-deep` | `#3A4780` | 58, 71, 128 | Textes importants, hover states |

### Couleurs Secondaires (Montgolfière / Pastel)

| Token | Hex | RGB | Utilisation |
|-------|-----|-----|-------------|
| `--balloon-lavender` | `#B8A9C9` | 184, 169, 201 | Accents doux, backgrounds alternatifs |
| `--balloon-blush` | `#E8B4B8` | 232, 180, 184 | Badges spéciaux, highlights |
| `--balloon-cream` | `#F5E6D3` | 245, 230, 211 | Backgrounds chauds, cartes |
| `--balloon-sage` | `#A8C5B5` | 168, 197, 181 | Succès, validations positives |

### Couleurs de Niveaux de Risque (Revus)

| Niveau | Couleur | Hex | Style |
|--------|---------|-----|-------|
| **Normal** | Vert Sauge | `#7CB342` | Badge plein, sans motif |
| **Vigilance** | Or Rose | `#E6A845` | Badge avec motif rayures subtiles |
| **Déconseillé** | Corail | `#E86A56` | Badge avec motif diagonal |
| **Formellement** | Rubis | `#C62828` | Badge avec motif croisé + icône ⚠️ |

### Couleurs Neutres

| Token | Hex | Utilisation |
|-------|-----|-------------|
| `--cloud-white` | `#FAFBFF` | Background principal |
| `--cloud-soft` | `#F0F4F8` | Surfaces secondaires |
| `--cloud-border` | `#D8E0ED` | Bordures, séparateurs |
| `--ink-primary` | `#1A1F36` | Texte principal |
| `--ink-secondary` | `#4A5568` | Texte secondaire |
| `--ink-muted` | `#718096` | Placeholders, métadonnées |

### Dégradés (Gradients)

```css
/* Dégradé Hero - Ciel voyageur */
--gradient-hero: linear-gradient(135deg, #7B8CDE 0%, #B8A9C9 50%, #E8B4B8 100%);

/* Dégradé Journée - Ciel clair */
--gradient-day: linear-gradient(180deg, #EEF2FF 0%, #F5E6D3 100%);

/* Dégradé Carte - Surface élégante */
--gradient-card: linear-gradient(145deg, #FFFFFF 0%, #FAFBFF 100%);

/* Dégradé Accent - Lueur chaude */
--gradient-glow: linear-gradient(90deg, #E8B4B8 0%, #F5E6D3 50%, #A8C5B5 100%);
```

---

## 2. 🔤 TYPOGRAPHIE

### Police Principale : **"Outfit"**

Police moderne géométrique, ronde et amicale. Évoque l'accessibilité du voyage.

```css
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');
```

| Élément | Police | Taille | Poids | Line-height | Letter-spacing |
|---------|--------|--------|-------|-------------|----------------|
| H1 Hero | Outfit | 48px / 3rem | 700 | 1.1 | -0.02em |
| H2 Section | Outfit | 32px / 2rem | 600 | 1.2 | -0.01em |
| H3 Card | Outfit | 24px / 1.5rem | 600 | 1.3 | 0 |
| H4 Titre | Outfit | 20px / 1.25rem | 500 | 1.4 | 0 |
| Body | Outfit | 16px / 1rem | 400 | 1.6 | 0 |
| Body Small | Outfit | 14px / 0.875rem | 400 | 1.5 | 0 |
| Caption | Outfit | 12px / 0.75rem | 500 | 1.4 | 0.02em |
| Button | Outfit | 14px / 0.875rem | 600 | 1 | 0.01em |
| Nav Link | Outfit | 14px / 0.875rem | 500 | 1 | 0.01em |

### Police Secondaire : **"Space Grotesk"**

Pour les données, statistiques, codes pays. Donne un côté technique/informatif.

```css
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600&display=swap');
```

| Élément | Police | Utilisation |
|---------|--------|-------------|
| Code pays | Space Grotesk | FR, US, JP... |
| Statistiques | Space Grotesk | "2.5M voyageurs" |
| Date mise à jour | Space Grotesk | "MAJ: 2024-01-15" |
| Données techniques | Space Grotesk | API, versions |

---

## 3. 🎭 COMPOSANTS UI

### 3.1 Boutons

```
┌─────────────────────────────────────────┐
│  PRIMARY BUTTON                          │
│  • Background: --sky-mid                 │
│  • Text: white                           │
│  • Padding: 12px 24px                    │
│  • Border-radius: 999px (pill shape)     │
│  • Font-weight: 600                      │
│  • Shadow: 0 4px 14px rgba(91,107,184,0.3)│
│  • Hover: --sky-deep + translateY(-1px)  │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  SECONDARY BUTTON                        │
│  • Background: transparent               │
│  • Border: 2px solid --sky-mid          │
│  • Text: --sky-mid                       │
│  • Border-radius: 999px                  │
│  • Hover: background --sky-mid/10       │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  GHOST BUTTON                            │
│  • Background: transparent               │
│  • Text: --ink-secondary                 │
│  • Hover: background --cloud-soft       │
│  • Border-radius: 8px                    │
└─────────────────────────────────────────┘
```

### 3.2 Cartes (Cards)

```
┌──────────────────────────────────────────────┐
│ 🗺️  COUNTRY CARD                              │
├──────────────────────────────────────────────┤
│ • Background: --gradient-card                 │
│ • Border: 1px solid --cloud-border            │
│ • Border-radius: 16px                         │
│ • Padding: 20px                               │
│ • Shadow: 0 2px 8px rgba(26,31,54,0.06)       │
│ • Hover shadow: 0 8px 24px rgba(26,31,54,0.1) │
│ • Hover transform: translateY(-2px)           │
│                                               │
│ [Flag]  France                    [Badge]    │
│         Dernière mise à jour: 15/01/24       │
└──────────────────────────────────────────────┘
```

### 3.3 Badges de Risque (Revisités)

```
┌─────────────────────────────────────────┐
│  NORMAL                                │
│  • Background: #E8F5E9                 │
│  • Border: #7CB342                     │
│  • Text: #33691E                       │
│  • Icon: ✓ checkmark vert              │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  VIGILANCE RENFORCÉE                   │
│  • Background: #FFF3E0                 │
│  • Border: #E6A845                     │
│  • Text: #E65100                       │
│  • Motif: rayures horizontales subtiles│
│  • Icon: ⚡ éclair                     │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  DÉCONSEILLÉ                           │
│  • Background: #FFEBEE                 │
│  • Border: #E86A56                     │
│  • Text: #C62828                       │
│  • Motif: diagonales                   │
│  • Icon: ⚠️ triangle                   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  FORMELLEMENT DÉCONSEILLÉ              │
│  • Background: #FFEBEE                 │
│  • Border: #C62828 (2px)               │
│  • Text: #B71C1C                       │
│  • Motif: croisé + pulse animation     │
│  • Icon: 🚫 interdit                   │
└─────────────────────────────────────────┘
```

### 3.4 Formulaires

```
┌─────────────────────────────────────────┐
│  INPUT FIELD                            │
│  • Background: white                    │
│  • Border: 1px solid --cloud-border     │
│  • Border-radius: 12px                  │
│  • Padding: 12px 16px                   │
│  • Focus: border --sky-mid              │
│  • Focus: shadow 0 0 0 3px rgba(91,107,184,0.15) │
│  • Placeholder: --ink-muted             │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  SEARCH BAR (Spéciale)                  │
│  • Border-radius: 999px                 │
│  • Shadow: 0 4px 20px rgba(0,0,0,0.08)  │
│  • Icon loupe à gauche                  │
│  • Placeholder: "Rechercher un pays..." │
│  • Focus: shadow coloré (gradient)      │
└─────────────────────────────────────────┘
```

---

## 4. 🖼️ ÉLÉMENTS GRAPHIQUES

### 4.1 Illustrations Style

**Style général** : Illustrations vectorielles plates avec:
- Formes organiques et arrondies
- Dégradés subtils dans les formes
- Lignes épurées, pas de contours durs
- Inspiration montgolfière : enveloppes rondes, paniers en osier stylisés

**Éléments récurrents** :
- 🎈 Montgolfières minimalistes (silhouettes, pas trop détaillées)
- 🌍 Globe terrestre stylisé (grille de latitude/longitude fine)
- ☁️ Nuages organiques, formes arrondies
- ✈️ Petits avions en trail (ligne pointillée)

### 4.2 Icônes

**Bibliothèque** : **Phosphor Icons** (style "Duotone")

```javascript
import { 
  Globe, 
  Airplane, 
  MapPin, 
  Warning, 
  ShieldCheck,
  FirstAid,
  Train,
  Info,
  MagnifyingGlass
} from '@phosphor-icons/react';
```

| Usage | Icône | Taille |
|-------|-------|--------|
| Navigation | Globe | 24px |
| Recherche | MagnifyingGlass | 20px |
| Santé | FirstAid | 20px |
| Transport | Train | 20px |
| Alertes | Warning | 20px |
| Sécurité | ShieldCheck | 20px |

### 4.3 Patterns de Fond

```css
/* Pattern Montgolfière - Subtil */
--pattern-balloon: url("data:image/svg+xml,...");

/* Pattern Carte du monde - Très transparent */
--pattern-world: url("data:image/svg+xml,...");

/* Pattern Nuages */
--pattern-clouds: radial-gradient(ellipse at 20% 30%, rgba(255,255,255,0.4) 0%, transparent 50%),
                  radial-gradient(ellipse at 80% 70%, rgba(255,255,255,0.3) 0%, transparent 40%);
```

---

## 5. 📐 GRILLE & ESPACEMENT

### Système de Grille

- **Container max-width** : 1200px
- **Grid** : 12 colonnes
- **Gutter** : 24px (desktop), 16px (mobile)
- **Breakpoints** :
  - Mobile : < 640px
  - Tablet : 640px - 1024px
  - Desktop : > 1024px

### Échelle d'Espacement (8px base)

```
--space-1: 4px   (0.25rem)
--space-2: 8px   (0.5rem)
--space-3: 12px  (0.75rem)
--space-4: 16px  (1rem)
--space-5: 24px  (1.5rem)
--space-6: 32px  (2rem)
--space-7: 48px  (3rem)
--space-8: 64px  (4rem)
--space-9: 96px  (6rem)
```

---

## 6. 🎬 ANIMATIONS & MICRO-INTERACTIONS

### Timing

```css
--ease-default: cubic-bezier(0.4, 0, 0.2, 1);
--ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
--ease-smooth: cubic-bezier(0.25, 0.1, 0.25, 1);

--duration-fast: 150ms;
--duration-normal: 250ms;
--duration-slow: 350ms;
```

### Animations Clés

```css
/* Hover cards */
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 32px rgba(26,31,54,0.12);
  transition: all var(--duration-normal) var(--ease-smooth);
}

/* Pulse pour alertes critiques */
@keyframes pulse-critical {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

/* Float pour éléments décoratifs (montgolfières) */
@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-10px) rotate(1deg); }
}

/* Fade in up pour contenu */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Shimmer pour loading states */
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
```

---

## 7. 🏗️ ARCHITECTURE VISUELLE

### 7.1 Layout Global

```
┌─────────────────────────────────────────────────────────────┐
│  HEADER                                                     │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  🎈 Pays Platform          [🌐] [Recherche 🔍] [👤] │   │
│  │       └── Logo: Montgolfière stylisée + typographie │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  HERO SECTION                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │   "Voyagez informé,                                │   │
│  │    explorez en confiance"                         │   │
│  │                                                     │   │
│  │        [🎈 illustration montgolfière]               │   │
│  │                                                     │   │
│  │   [Rechercher un pays]                             │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  CONTENT                                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  🗺️ Carte de Vigilance                              │   │
│  │                                                     │   │
│  │  [Carte SVG interactive]    [Liste pays]           │   │
│  │                              • France [Badge]       │   │
│  │                              • Japon  [Badge]       │   │
│  │                              • ...                  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │  🏥 Santé   │ │ 🚆 Transport│ │  ⚠️ Alertes │           │
│  │             │ │             │ │             │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  FOOTER                                                     │
│  Sources officielles | API | Contact | Mentions légales    │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Hero Section Détaillée

```
Background: --gradient-hero
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    ☁️       ☁️                              │
│                           ┌─────┐                          │
│      "Voyagez              │ 🎈 │  ← Montgolfière flottante │
│       informé"            │     │     animation float       │
│                           └─────┘                          │
│       ─────────────────                                     │
│                                                             │
│    ┌───────────────────────────────────────┐               │
│    │  🔍  Rechercher un pays...            │               │
│    └───────────────────────────────────────┘               │
│                                                             │
│    🌍 +250 pays couverts  ✓ Données officielles            │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. 📱 RESPONSIVE DESIGN

### Mobile First

```css
/* Mobile (< 640px) */
- Single column layout
- Hero: texte centré, illustration masquée ou réduite
- Navigation: hamburger menu
- Cartes: full width avec swipe horizontal si besoin
- Badges: version compacte (icône seule si nécessaire)

/* Tablet (640px - 1024px) */
- 2 colonnes pour les grilles
- Hero: texte + illustration côte à côte

/* Desktop (> 1024px) */
- 3-4 colonnes pour les grilles
- Hero: composition complète
- Sidebar fixe pour navigation contextuelle
```

---

## 9. ♿ ACCESSIBILITÉ

### Contrastes

- Texte normal : ratio minimum 4.5:1
- Texte grand (18px+) : ratio minimum 3:1
- UI components : ratio minimum 3:1

### Focus States

```css
:focus-visible {
  outline: 3px solid var(--sky-mid);
  outline-offset: 2px;
  border-radius: 4px;
}

/* Pour les boutons */
button:focus-visible {
  box-shadow: 0 0 0 3px rgba(91, 107, 184, 0.3);
}
```

### Réduction de mouvement

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 10. 🎯 IDENTITÉ DE MARQUE

### Logo

**Concept** : Une montgolfière stylisée où l'enveloppe forme subtilement un globe terrestre.

```
Version complète:
┌────────────────────────────┐
│       🎈                  │
│      /  \                 │
│     / 🌍 \   Pays Platform │
│    /______\               │
│      |  |                 │
│      ════                 │
└────────────────────────────┘

Version icône (favicon, app icon):
┌──────────┐
│    🎈   │
│   /🌍\  │
│   \__/  │
└──────────┘
```

**Couleurs du logo** :
- Enveloppe : Dégradé `--gradient-hero`
- Globe (dans l'enveloppe) : `--sky-deep`
- Panier : `--balloon-cream`
- Texte : `--ink-primary`

### Taglines

- **Principale** : "Voyagez informé, explorez en confiance"
- **Secondaire** : "Votre compagnon de voyage sécurisé"
- **Courte** : "Pays Platform - Voyagez serein"

### Ton de Voix

- **Chaleureux** mais professionnel
- **Rassurant** sans être alarmiste
- **Informatif** sans être technique
- **Inspirant** pour l'exploration

---

## 11. 🛠️ IMPLEMENTATION CSS

### Variables CSS

```css
:root {
  /* Colors */
  --sky-dawn: #7B8CDE;
  --sky-mid: #5B6BB8;
  --sky-deep: #3A4780;
  
  --balloon-lavender: #B8A9C9;
  --balloon-blush: #E8B4B8;
  --balloon-cream: #F5E6D3;
  --balloon-sage: #A8C5B5;
  
  --cloud-white: #FAFBFF;
  --cloud-soft: #F0F4F8;
  --cloud-border: #D8E0ED;
  
  --ink-primary: #1A1F36;
  --ink-secondary: #4A5568;
  --ink-muted: #718096;
  
  /* Risks */
  --risk-normal: #7CB342;
  --risk-vigilance: #E6A845;
  --risk-deconseille: #E86A56;
  --risk-formellement: #C62828;
  
  /* Gradients */
  --gradient-hero: linear-gradient(135deg, #7B8CDE 0%, #B8A9C9 50%, #E8B4B8 100%);
  --gradient-day: linear-gradient(180deg, #EEF2FF 0%, #F5E6D3 100%);
  --gradient-card: linear-gradient(145deg, #FFFFFF 0%, #FAFBFF 100%);
  
  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;
  
  /* Shadows */
  --shadow-sm: 0 2px 8px rgba(26,31,54,0.06);
  --shadow-md: 0 4px 14px rgba(26,31,54,0.08);
  --shadow-lg: 0 8px 24px rgba(26,31,54,0.12);
  --shadow-xl: 0 12px 32px rgba(26,31,54,0.14);
  
  /* Border radius */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 999px;
  
  /* Transitions */
  --ease-smooth: cubic-bezier(0.25, 0.1, 0.25, 1);
  --duration-fast: 150ms;
  --duration-normal: 250ms;
}
```

### Classes Utilitaires

```css
/* Layout */
.container { max-width: 1200px; margin: 0 auto; padding: 0 var(--space-5); }
.flex { display: flex; }
.grid { display: grid; }
.gap-4 { gap: var(--space-4); }

/* Typography */
.text-h1 { font-size: 3rem; font-weight: 700; line-height: 1.1; }
.text-h2 { font-size: 2rem; font-weight: 600; line-height: 1.2; }
.text-body { font-size: 1rem; line-height: 1.6; }
.text-small { font-size: 0.875rem; line-height: 1.5; }

/* Colors */
.text-primary { color: var(--ink-primary); }
.text-secondary { color: var(--ink-secondary); }
.text-muted { color: var(--ink-muted); }

.bg-surface { background: var(--cloud-white); }
.bg-soft { background: var(--cloud-soft); }

/* Interactive */
.btn-primary { 
  background: var(--sky-mid); 
  color: white; 
  padding: 12px 24px; 
  border-radius: var(--radius-full);
  font-weight: 600;
  transition: all var(--duration-normal) var(--ease-smooth);
}
.btn-primary:hover {
  background: var(--sky-deep);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.card {
  background: var(--gradient-card);
  border: 1px solid var(--cloud-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-sm);
  transition: all var(--duration-normal) var(--ease-smooth);
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}
```

---

## 12. 📦 ASSETS À PRODUIRE

### Illustrations (SVG)

- [ ] `hero-balloon.svg` - Montgolfière principale hero
- [ ] `globe-travel.svg` - Globe avec avion
- [ ] `pattern-clouds.svg` - Pattern de nuages
- [ ] `icon-logo.svg` - Logo icône seul
- [ ] `logo-full.svg` - Logo complet avec texte

### Icônes Custom (si besoin)

- [ ] `shield-globe.svg` - Protection internationale
- [ ] `health-passport.svg` - Santé voyage
- [ ] `alert-bell.svg` - Alertes voyage

### Images

- [ ] `og-image.png` - 1200x630 pour Open Graph
- [ ] `favicon.ico` - Multi-résolution
- [ ] `apple-touch-icon.png` - 180x180

---

## 13. 📝 EXEMPLES D'USAGE

### Page d'accueil

```jsx
<main className="min-h-screen bg-gradient-day">
  <Hero 
    title="Voyagez informé, explorez en confiance"
    subtitle="+250 pays couverts avec données officielles en temps réel"
    cta="Rechercher un pays"
    illustration={<BalloonAnimation />}
  />
  
  <Container>
    <VigilanceMapSection />
    
    <Grid cols={3} gap={6}>
      <FeatureCard 
        icon={<FirstAid />}
        title="Santé"
        description="Vaccins, risques sanitaires, recommandations médicales"
        color="--balloon-sage"
      />
      <FeatureCard 
        icon={<Train />}
        title="Transport"
        description="Infos aéroports, trains, transports locaux"
        color="--sky-mid"
      />
      <FeatureCard 
        icon={<Warning />}
        title="Alertes"
        description="Notifications en temps réel sur votre destination"
        color="--balloon-blush"
      />
    </Grid>
  </Container>
</main>
```

### Carte de Pays

```jsx
<CountryCard country={country}>
  <CountryHeader>
    <Flag code={country.iso2} />
    <CountryName>{country.nameFr}</CountryName>
    <RiskBadge level={country.riskLevel} />
  </CountryHeader>
  
  <CountryMeta>
    <MetaItem icon={<Calendar />}>
      Màj: <Date value={country.lastUpdated} />
    </MetaItem>
    <MetaItem icon={<Globe />}>
      {country.region}
    </MetaItem>
  </CountryMeta>
  
  <QuickActions>
    <Button variant="ghost" size="sm">
      Conseils voyage
    </Button>
    <Button variant="ghost" size="sm">
      Santé
    </Button>
  </QuickActions>
</CountryCard>
```

---

*Document créé pour Pays Platform - Design System v1.0*
