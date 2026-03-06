# Guide d'Implémentation - Design System Pays Platform

## 🚀 Démarrage Rapide

### 1. Installation des polices

Ajoutez dans votre `layout.tsx` ou `layout.html` :

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600&display=swap" rel="stylesheet">
```

### 2. Installation des icônes

```bash
npm install @phosphor-icons/react
```

### 3. Copie des fichiers CSS

Copiez les fichiers suivants dans votre projet :

```
docs/design-system/
├── colors.css          # Variables de couleurs
├── typography.css      # Styles typographiques
├── spacing.css         # Espacements et grille
├── shadows.css         # Ombres et animations
├── components.css      # Composants UI
└── globals-new.css     # Fichier global complet
```

### 4. Mise à jour de globals.css

Remplacez votre `globals.css` actuel par `globals-new.css` (ou importez les modules séparément).

---

## 🎨 Utilisation des Composants

### Boutons

```tsx
// Bouton primaire
<button className="btn btn-primary">
  Rechercher
</button>

// Bouton secondaire
<button className="btn btn-secondary">
  En savoir plus
</button>

// Bouton avec icône
<button className="btn btn-primary">
  <MagnifyingGlass weight="bold" />
  Rechercher
</button>
```

### Cartes

```tsx
// Carte standard
<div className="card">
  <h3 className="card-title">Titre</h3>
  <p>Contenu...</p>
</div>

// Carte cliquable
<div className="card card-interactive" onClick={handleClick}>
  <div className="card-header">
    <h3 className="card-title">France</h3>
    <p className="card-subtitle">Europe</p>
  </div>
  <div className="card-body">
    Contenu détaillé...
  </div>
</div>
```

### Badges de Risque

```tsx
// Badge normal
<span className="badge badge-normal">Normal</span>

// Badge vigilance
<span className="badge badge-vigilance">Vigilance renforcée</span>

// Badge déconseillé
<span className="badge badge-deconseille">Déconseillé</span>

// Badge formellement déconseillé
<span className="badge badge-formellement">Formellement déconseillé</span>
```

### Formulaires

```tsx
// Input standard
<input 
  type="text" 
  className="input" 
  placeholder="Nom du pays..."
/>

// Barre de recherche
<div className="input-wrapper">
  <MagnifyingGlass className="input-icon" />
  <input 
    type="search" 
    className="input input-search" 
    placeholder="Rechercher un pays..."
  />
</div>
```

---

## 🏗️ Structure de Page Recommandée

```tsx
export default function Page() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="py-4">
        <div className="container flex justify-between items-center">
          <Logo />
          <NavLinks />
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-16 lg:py-24">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto">
            <h1 className="text-display text-primary mb-6">
              Voyagez informé, explorez en confiance
            </h1>
            <p className="text-h5 text-secondary mb-8">
              +250 pays couverts avec données officielles en temps réel
            </p>
            <div className="input-wrapper max-w-md mx-auto">
              <MagnifyingGlass className="input-icon" />
              <input 
                type="search" 
                className="input input-search" 
                placeholder="Rechercher un pays..."
              />
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <main className="py-12">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Cards... */}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 bg-soft">
        <div className="container">
          {/* Footer content */}
        </div>
      </footer>
    </div>
  );
}
```

---

## 🎭 Animations

### Classes d'animation disponibles

```css
/* Flottement (pour éléments décoratifs) */
.animate-float
.animate-float-delayed

/* Pulse (pour alertes) */
.animate-pulse

/* Fade in */
.animate-fade-in
.animate-fade-in-up

/* Spin (loader) */
.animate-spin
```

### Exemple d'utilisation

```tsx
// Montgolfière flottante
<img 
  src="/balloon.svg" 
  className="animate-float"
  alt="Montgolfière"
/>

// Badge d'alerte qui pulse
<span className="badge badge-formellement animate-pulse">
  Alerte
</span>
```

---

## 📱 Responsive Design

### Breakpoints

```css
/* Mobile */    < 640px
/* Tablet */    640px - 1024px
/* Desktop */   > 1024px
```

### Utilisation avec Tailwind (si applicable)

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
  {/* Responsive grid */}
</div>
```

---

## 🎯 Personnalisation

### Modifier une couleur

```css
:root {
  --sky-mid: #YOUR_COLOR;
  --sky-mid-rgb: R, G, B; /* N'oubliez pas de mettre à jour le RGB aussi */
}
```

### Ajouter un nouveau composant

```css
.my-component {
  /* Utilisez toujours les variables CSS */
  background: var(--cloud-white);
  color: var(--ink-primary);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  
  /* Transitions cohérentes */
  transition: var(--transition-all);
}

.my-component:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}
```

---

## ♿ Accessibilité

### Focus visible

Tous les éléments interactifs ont un style de focus par défaut :

```css
*:focus-visible {
  outline: 3px solid var(--sky-mid);
  outline-offset: 2px;
}
```

### Réduction de mouvement

Les animations respectent `prefers-reduced-motion` :

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Contraste

- Texte normal : ratio minimum 4.5:1
- Texte grand : ratio minimum 3:1
- Composants UI : ratio minimum 3:1

---

## 🖼️ Assets

### Logo

Utilisez `logo.svg` pour :
- Favicon (convertir en .ico)
- Logo header
- Logo footer
- App icon (PWA)

### Illustration Hero

Utilisez `illustration-hero.svg` pour :
- Section hero de la page d'accueil
- Background décoratif

### Utilisation des SVG

```tsx
// En tant que composant React
import Logo from './logo.svg';

function Header() {
  return <Logo width={40} height={40} />;
}

// Ou en image
<img src="/logo.svg" alt="Pays Platform" width="40" height="40" />
```

---

## 🔄 Migration depuis l'ancien design

### Changements majeurs

| Ancien | Nouveau |
|--------|---------|
| `--bg: #f5f7fb` | `--cloud-white: #FAFBFF` |
| `--surface: #ffffff` | `--gradient-card` |
| `--ink: #13213a` | `--ink-primary: #1A1F36` |
| `--focus: #0f62fe` | `--sky-mid: #5B6BB8` |
| `--risk-normal-bg: #d8f0d8` | `--risk-normal-light: #E8F5E9` |
| `border-radius: 14px` | `--radius-lg: 14px` |

### Script de migration rapide

```bash
# Remplacements globaux (à adapter selon votre éditeur)
find . -type f -name "*.css" -o -name "*.tsx" | xargs sed -i 's/--bg:/--cloud-white:/g'
find . -type f -name "*.css" -o -name "*.tsx" | xargs sed -i 's/--ink:/--ink-primary:/g'
# etc...
```

---

## 🧪 Tests Visuels

### Checklist de validation

- [ ] Les couleurs correspondent à la palette
- [ ] La typographie utilise Outfit
- [ ] Les espacements suivent l'échelle 8px
- [ ] Les boutons ont les bonnes variantes
- [ ] Les badges de risque sont cohérents
- [ ] Les focus states sont visibles
- [ ] Les animations respectent prefers-reduced-motion
- [ ] Le design est responsive sur mobile
- [ ] Le contraste est suffisant (WCAG AA)

---

## 📚 Ressources

- **Figma** (à créer) : Composants design
- **Storybook** (recommandé) : Documentation interactive
- **Phosphor Icons** : https://phosphoricons.com
- **Google Fonts - Outfit** : https://fonts.google.com/specimen/Outfit

---

## 💡 Bonnes Pratiques

1. **Toujours utiliser les variables CSS** - Ne jamais hardcoder de couleurs ou tailles
2. **Privilégier les classes utilitaires** - Pour la cohérence et la maintenance
3. **Tester sur mobile d'abord** - Design mobile-first
4. **Vérifier l'accessibilité** - Contrastes, focus, ARIA
5. **Documenter les exceptions** - Si vous devez déroger au DS

---

*Dernière mise à jour : 2024*
