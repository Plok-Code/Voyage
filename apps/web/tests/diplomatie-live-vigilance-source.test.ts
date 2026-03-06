import { describe, expect, it } from "vitest";

import {
  extractZoneDetailsFromHtml,
  inferCountryRiskLevelFromZoneRisks,
  inferRiskLevelFromHtml
} from "../src/modules/vigilance-map/infrastructure/diplomatie-live-vigilance-source";

describe("inferRiskLevelFromHtml", () => {
  it("returns formellement_deconseille when the vigilance section contains red zones", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <h4>Zones formellement d&eacute;conseill&eacute;es (en rouge sur la carte)</h4>
      </section>
    `;

    expect(inferRiskLevelFromHtml(html)).toBe("formellement_deconseille");
  });

  it("returns deconseille_sauf_raison for orange-only vigilance sections", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <h4>Zones d&eacute;conseill&eacute;es sauf raison imp&eacute;rative</h4>
      </section>
    `;

    expect(inferRiskLevelFromHtml(html)).toBe("deconseille_sauf_raison");
  });

  it("returns normal when the vigilance section has no explicit risk marker", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <p>Consultez la carte pour les details.</p>
      </section>
    `;

    expect(inferRiskLevelFromHtml(html)).toBe("normal");
  });

  it("detects formellement_deconseille from free text inside vigilance section", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <p>Il est formellement d&eacute;conseill&eacute; de se rendre dans cette zone.</p>
      </section>
    `;

    expect(inferRiskLevelFromHtml(html)).toBe("formellement_deconseille");
  });

  it("detects normal when the section explicitly says the country is among safest destinations", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <p>Ce pays est parmi les pays les plus s&ucirc;rs.</p>
      </section>
    `;

    expect(inferRiskLevelFromHtml(html)).toBe("normal");
  });

  it("does not promote risk level from unrelated 'deconseille' text outside zones headings", () => {
    const html = `
      <p>Il est deconseille de voyager la nuit.</p>
      <p>Aucune rubrique zones de vigilance n'est presente.</p>
    `;

    expect(inferRiskLevelFromHtml(html)).toBe("normal");
  });
});

describe("extractZoneDetailsFromHtml", () => {
  it("extracts mixed zone levels from list-based vigilance sections", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <ul>
          <li>Il est recommande de faire preuve d'une grande vigilance dans les centres urbains.</li>
          <li>La zone frontiere est deconseillee sauf raison imperative.</li>
        </ul>
      </section>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);

    expect(zoneDetails.zoneRisks).toEqual([
      {
        label: "Il est recommande de faire preuve d'une grande vigilance dans les centres urbains",
        riskLevel: "vigilance_renforcee"
      },
      {
        label: "La zone frontiere est deconseillee sauf raison imperative",
        riskLevel: "deconseille_sauf_raison"
      }
    ]);
    expect(zoneDetails.hasMixedRisks).toBe(true);
  });

  it("extracts zone map image URL from the vigilance section", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <figure>
          <a href="IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg">
            <img src="local/cache-vignettes/L680xH517/sample.jpg" alt="">
          </a>
        </figure>
      </section>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);

    expect(zoneDetails.zoneMapImageUrl).toBe(
      "https://www.diplomatie.gouv.fr/IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg"
    );
  });

  it("prefers image candidates located in vigilance context over unrelated visuals", () => {
    const html = `
      <header>
        <img src="/IMG/jpg/20260101_logo-fcv_clebadbad.jpg" alt="Logo du site">
      </header>
      <section>
        <h3>Zones de vigilance</h3>
        <figure>
          <img src="/IMG/jpg/20260209_inde-fcv_cle07fb22.jpg" alt="Carte des zones de vigilance">
        </figure>
      </section>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);

    expect(zoneDetails.zoneMapImageUrl).toBe(
      "https://www.diplomatie.gouv.fr/IMG/jpg/20260209_inde-fcv_cle07fb22.jpg"
    );
  });

  it("parses list-based zone section like Papouasie and flags mixed levels", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <ul>
          <li>Il est recommande de faire preuve d'une grande vigilance dans l'ensemble des centres urbains.</li>
          <li>Compte tenu de la situation securitaire dans les Highlands, il est fortement deconseille de s'y rendre sauf raison imperative.</li>
        </ul>
        <figure>
          <a href="IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg">
            <img src="local/cache-vignettes/L680xH517/sample.jpg" alt="">
          </a>
        </figure>
      </section>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);
    const detectedRiskLevels = new Set(zoneDetails.zoneRisks.map((zoneRisk) => zoneRisk.riskLevel));

    expect(detectedRiskLevels.has("vigilance_renforcee")).toBe(true);
    expect(detectedRiskLevels.has("deconseille_sauf_raison")).toBe(true);
    expect(zoneDetails.hasMixedRisks).toBe(true);
    expect(zoneDetails.zoneMapImageUrl).toBe(
      "https://www.diplomatie.gouv.fr/IMG/jpg/20250418_papouasie-nouv-guinee-fcv_cle81e7d1.jpg"
    );
  });

  it("extracts per-zone levels from heading blocks with paragraph text", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <h4>Jammu-Cachemire</h4>
        <p>Il est formellement deconseille de se rendre dans cette zone.</p>
        <h4>Frontiere indo-birmane</h4>
        <p>Il est fortement deconseille de se rendre dans cette zone.</p>
        <h4>Delhi et grandes villes</h4>
        <p>Il est recommande de faire preuve d'une grande vigilance.</p>
        <h4>Sud de l'Inde</h4>
        <p>Il est recommande d'eviter les deplacements non essentiels la nuit.</p>
      </section>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);

    expect(zoneDetails.zoneRisks).toEqual(
      expect.arrayContaining([
        {
          label: "Jammu-Cachemire",
          riskLevel: "formellement_deconseille"
        },
        {
          label: "Frontiere indo-birmane",
          riskLevel: "deconseille_sauf_raison"
        },
        {
          label: "Delhi et grandes villes",
          riskLevel: "vigilance_renforcee"
        },
        {
          label: "Sud de l'Inde",
          riskLevel: "vigilance_renforcee"
        }
      ])
    );
    expect(zoneDetails.hasMixedRisks).toBe(true);
  });

  it("falls back to global page image extraction when vigilance section is missing", () => {
    const html = `
      <html>
        <body>
          <main>
            <p>Informations pratiques.</p>
            <a href="IMG/jpg/20260209_inde-fcv_cle07fb22.jpg" class="spip_in">
              <img src="local/cache-vignettes/L680xH761/20260209_inde-fcv-thumb.jpg" alt="">
            </a>
          </main>
        </body>
      </html>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);

    expect(zoneDetails.zoneMapImageUrl).toBe(
      "https://www.diplomatie.gouv.fr/IMG/jpg/20260209_inde-fcv_cle07fb22.jpg"
    );
  });
});

describe("inferCountryRiskLevelFromZoneRisks", () => {
  it("uses majority risk level across extracted zones", () => {
    const riskLevel = inferCountryRiskLevelFromZoneRisks([
      { label: "Zone 1", riskLevel: "vigilance_renforcee" },
      { label: "Zone 2", riskLevel: "vigilance_renforcee" },
      { label: "Zone 3", riskLevel: "deconseille_sauf_raison" },
      { label: "Zone 4", riskLevel: "formellement_deconseille" }
    ]);

    expect(riskLevel).toBe("vigilance_renforcee");
  });

  it("breaks ties using least severe level", () => {
    const riskLevel = inferCountryRiskLevelFromZoneRisks([
      { label: "Zone 1", riskLevel: "vigilance_renforcee" },
      { label: "Zone 2", riskLevel: "formellement_deconseille" }
    ]);

    expect(riskLevel).toBe("vigilance_renforcee");
  });

  it("classifies India-like mixed vigilance zones as vigilance_renforcee", () => {
    const html = `
      <section>
        <h3>Zones de vigilance</h3>
        <h4>Jammu-Cachemire et zones frontalieres avec le Pakistan</h4>
        <p>Il est formellement deconseille de se rendre dans cette vallee.</p>
        <p>Il est par ailleurs deconseille de se rendre a proximite de la frontiere.</p>

        <h4>Frontiere Indo-birmane</h4>
        <p>Il est fortement deconseille de se rendre dans cette zone.</p>

        <h4>Ladakh et Himalaya</h4>
        <p>Il est recommande d'eviter les zones a proximite immediate de la frontiere.</p>
        <p>Le trajet depuis Srinagar est formellement deconseille.</p>
        <p>Il est recommande d'observer un repos a l'arrivee.</p>
        <p>Il est vivement conseille de faire appel a des agences reconnues.</p>

        <h4>Etats du nord-est</h4>
        <p>Il est important de se renseigner precisement avant tout deplacement.</p>

        <h4>Regions touchees par les mouvements naxalites</h4>
        <p>Il est recommande de se renseigner precisement sur les risques encourus.</p>

        <h4>Quartiers a eviter a New Delhi</h4>
        <p>Eviter les reservations dans ces quartiers devenus dangereux.</p>
      </section>
    `;

    const zoneDetails = extractZoneDetailsFromHtml(html);
    const riskLevel = inferCountryRiskLevelFromZoneRisks(zoneDetails.zoneRisks);

    expect(riskLevel).toBe("vigilance_renforcee");
  });
});
