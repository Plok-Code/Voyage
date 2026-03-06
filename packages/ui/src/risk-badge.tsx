import type { RiskLevel } from "@pays/domain";
import { RISK_LEVEL_LABEL_FR } from "@pays/domain";

const riskLevelClassNames: Record<RiskLevel, string> = {
  normal: "risk-badge risk-badge-normal",
  vigilance_renforcee: "risk-badge risk-badge-vigilance",
  deconseille_sauf_raison: "risk-badge risk-badge-deconseille",
  formellement_deconseille: "risk-badge risk-badge-formellement"
};

const riskLevelIcons: Record<RiskLevel, string> = {
  normal: "/images/icon-safe.png",
  vigilance_renforcee: "/images/icon-caution.png",
  deconseille_sauf_raison: "/images/icon-warning.png",
  formellement_deconseille: "/images/icon-danger.png"
};

export interface RiskBadgeProps {
  level: RiskLevel;
}

export function RiskBadge({ level }: RiskBadgeProps) {
  // Texte abrégé pour les badges dans les listes
  const shortLabels: Record<RiskLevel, string> = {
    normal: "Normal",
    vigilance_renforcee: "Vigilance",
    deconseille_sauf_raison: "Déconseillé",
    formellement_deconseille: "Formellement"
  };

  return (
    <span className={riskLevelClassNames[level]}>
      <img 
        src={riskLevelIcons[level]} 
        alt={shortLabels[level]}
        width={16}
        height={16}
        className="risk-icon"
        style={{ 
          width: '16px', 
          height: '16px', 
          borderRadius: '50%',
          display: 'inline-block',
          verticalAlign: 'middle',
          marginRight: '4px'
        }}
      />
      {shortLabels[level]}
    </span>
  );
}
