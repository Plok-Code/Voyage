import type { PropsWithChildren } from "react";
import Image from "next/image";

export function PageShell({ children }: PropsWithChildren) {
  return (
    <div className="site-shell">
      {/* Skip Link */}
      <a href="#main-content" className="skip-link">
        Aller au contenu principal
      </a>

      {/* Header */}
      <header className="site-header">
        <div className="site-header-content">
          {/* Logo Badge */}
          <div className="site-logo">
            <Image 
              src="/images/logo.svg" 
              alt="Pays Platform"
              width={48}
              height={48}
              className="site-logo-icon"
              priority
            />
            <span style={{ 
              fontFamily: 'Outfit', 
              fontWeight: 700, 
              fontSize: '1.5rem',
              background: 'linear-gradient(135deg, #2D3561, #FF6B6B)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Pays Platform
            </span>
          </div>

          {/* Kicker manuscrit */}
          <span className="site-kicker">Voyagez l&apos;esprit tranquille</span>

          {/* Title */}
          <h1 className="site-title">Explorez le monde en toute securite</h1>

          {/* Subtitle */}
          <p className="site-subtitle">
            Plus de 250 destinations analysees avec les donnees officielles de France Diplomatie. 
            Preparez votre voyage en toute confiance.
          </p>
        </div>
      </header>

      {/* Main */}
      <main id="main-content" className="site-content">
        <div className="container">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="site-footer-content">
          <p>
            &copy; {new Date().getFullYear()} Pays Platform — Fait avec 💙 pour les voyageurs
          </p>
          <p style={{ marginTop: '8px', fontSize: '0.75rem' }}>
            Donnees fournies par France Diplomatie • Conseils aux voyageurs
          </p>
        </div>
      </footer>
    </div>
  );
}
