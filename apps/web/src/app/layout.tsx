import type { Metadata } from "next";

import "leaflet/dist/leaflet.css";

import "./globals.css";

export const metadata: Metadata = {
  title: "Pays Platform — Information voyage & vigilance",
  description: "Plateforme data-driven de conseils aux voyageurs. +250 pays couverts avec données officielles en temps réel.",
  keywords: ["voyage", "vigilance", "conseils aux voyageurs", "France Diplomatie", "pays"],
  authors: [{ name: "Pays Platform" }],
  openGraph: {
    title: "Pays Platform — Information voyage & vigilance",
    description: "Plateforme data-driven de conseils aux voyageurs. +250 pays couverts avec données officielles en temps réel.",
    type: "website",
    locale: "fr_FR",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
