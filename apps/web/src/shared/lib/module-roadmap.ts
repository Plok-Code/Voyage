export interface RoadmapItem {
  module: string;
  status: "ready" | "scaffolded" | "planned";
  description: string;
}

export const MODULE_ROADMAP: RoadmapItem[] = [
  {
    module: "vigilance-map",
    status: "ready",
    description: "Source de verite, API publique, filtre par niveau, liste accessible."
  },
  {
    module: "countries",
    status: "scaffolded",
    description: "Referentiel pays (iso2/iso3, labels, geodonnees)."
  },
  {
    module: "travel-advice",
    status: "scaffolded",
    description: "Conseils officiels par destination avec historique des mises a jour."
  },
  {
    module: "health",
    status: "scaffolded",
    description: "Vaccination, risques sanitaires, assurance et structures de soin."
  },
  {
    module: "transport",
    status: "scaffolded",
    description: "Frontieres, acces, contraintes de transport, disruptions."
  },
  {
    module: "alerts",
    status: "scaffolded",
    description: "Alertes temps reel et abonnement a des flux par pays."
  },
  {
    module: "user-profile",
    status: "planned",
    description: "Preferences utilisateur, favoris et notifications personnalisees."
  }
];
