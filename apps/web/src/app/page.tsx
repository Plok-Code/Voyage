import { getVigilanceMapViewModel } from "@/modules/vigilance-map/application/get-vigilance-map-view-model";
import { getDiplomatieMapGeometry } from "@/modules/vigilance-map/infrastructure/diplomatie-map-features";
import { createLiveVigilanceMapRepository } from "@/modules/vigilance-map/infrastructure/live-vigilance-map-repository";
import { createStaticVigilanceMapRepository } from "@/modules/vigilance-map/infrastructure/static-vigilance-map-repository";
import { VigilanceMapSection } from "@/modules/vigilance-map/ui/vigilance-map-section";
import { PageShell } from "@/shared/components/page-shell";
import { MODULE_ROADMAP } from "@/shared/lib/module-roadmap";

export default async function HomePage() {
  const repository =
    process.env.USE_MOCK_DATA === "true"
      ? createStaticVigilanceMapRepository()
      : createLiveVigilanceMapRepository();
  const viewModel = await getVigilanceMapViewModel(repository, "fr");
  const geometry = getDiplomatieMapGeometry();

  return (
    <PageShell>
      {/* Section Carte de Vigilance */}
      <VigilanceMapSection countries={viewModel.countries} geometry={geometry} />

      {/* Section Roadmap */}
      <section className="roadmap-section" aria-labelledby="roadmap-title">
        <h2 id="roadmap-title">Feuille de route des modules</h2>
        <div className="roadmap-grid">
          {MODULE_ROADMAP.map((item) => (
            <div key={item.module} className="roadmap-card">
              <p className={`status status-${item.status}`}>
                {item.status === "ready" ? "Prêt" : 
                 item.status === "scaffolded" ? "En développement" : "Planifié"}
              </p>
              <h3>{item.module}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
