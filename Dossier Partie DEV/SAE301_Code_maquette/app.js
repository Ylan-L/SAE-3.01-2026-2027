document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("form-recherche");
  const selectCommune = document.getElementById("commune-select");
  const selectCulture = document.getElementById("culture-select");
  const zoneResultat = document.getElementById("resultat-direct");

  async function chargerResultat() {
    const codeCommune = selectCommune.value;
    const idCulture = selectCulture.value;

    if (!codeCommune || !idCulture) {
      zoneResultat.innerHTML = `<p>Choisissez une commune et une culture.</p>`;
      return;
    }

    zoneResultat.innerHTML = `<p>Chargement des données...</p>`;

    try {
      const url = `/api/gel?commune=${encodeURIComponent(codeCommune)}&culture=${encodeURIComponent(idCulture)}`;
      const resp = await fetch(url);
      const data = await resp.json();

      if (!resp.ok || !Array.isArray(data) || data.length === 0) {
        zoneResultat.innerHTML = `
          <div class="main-verdict">
            <div><small>Retour base de données</small><strong>Aucune donnée disponible</strong></div>
            <p>${(data && data.erreur) || "Aucune donnée enregistrée pour cette combinaison commune / culture."}</p>
          </div>
        `;
        return;
      }

      const ref = data[0];
      const ligne2050 = data.find(l => Number(l.annee_debut) >= 2020) || data[data.length - 1];
      const gel2050 = ligne2050 && ligne2050.jours_gel !== null ? Number(ligne2050.jours_gel) : null;

      let verdict = "À surveiller";
      if (gel2050 !== null) {
        verdict = gel2050 <= 15 ? "Viable" : "À risque";
      }

      const lignesHtml = data.map(l => `
        <tr>
          <td><strong>${l.horizon}</strong></td>
          <td>${l.modele}</td>
          <td><strong>${l.jours_gel !== null ? Number(l.jours_gel).toFixed(1) + " jours/an" : "—"}</strong></td>
          <td>${l.nb_annees_calculees} ans</td>
        </tr>
      `).join("");

      zoneResultat.innerHTML = `
        <div class="result-header">
          <div>
            <p class="kicker">Résultat en direct</p>
            <h2>${ref.culture} — ${ref.nom_commune} (${codeCommune})</h2>
          </div>
        </div>

        <div class="main-verdict">
          <div><small>Verdict indicatif (${ligne2050.horizon})</small><strong>${verdict}</strong></div>
          <p>Jours de gel projetés : <strong>${gel2050 !== null ? gel2050.toFixed(1) + " jours/an" : "—"}</strong> (modèle ${ligne2050.modele}).</p>
        </div>

        <article class="evo-card">
          <h3>Détail par horizon et modèle (source : base MariaDB)</h3>
          <table class="cmp">
            <thead>
              <tr>
                <th>Horizon</th>
                <th>Modèle</th>
                <th>Jours de gel</th>
                <th>Période calculée</th>
              </tr>
            </thead>
            <tbody>
              ${lignesHtml}
            </tbody>
          </table>
        </article>
      `;
    } catch (err) {
      console.error(err);
      zoneResultat.innerHTML = `<p>Erreur lors de la récupération des données.</p>`;
    }
  }

  try {
    const [resCommunes, resCultures] = await Promise.all([
      fetch("/api/communes"),
      fetch("/api/cultures")
    ]);

    const communes = resCommunes.ok ? await resCommunes.json() : [];
    const cultures = resCultures.ok ? await resCultures.json() : [];

    selectCommune.innerHTML = communes.length
      ? communes.map(c => `<option value="${c.code_insee}">${c.nom} (${c.code_insee})</option>`).join("")
      : `<option value="">Aucune commune</option>`;

    selectCulture.innerHTML = cultures.length
      ? cultures.map(k => `<option value="${k.id_culture}">${k.nom}</option>`).join("")
      : `<option value="">Aucune culture</option>`;

    // Sélection par défaut : Reims (51454) et Vigne (id 9) si présents
    if (communes.some(c => c.code_insee === "51454")) {
      selectCommune.value = "51454";
    }
    if (cultures.some(k => Number(k.id_culture) === 9)) {
      selectCulture.value = "9";
    }

    await chargerResultat();
  } catch (err) {
    console.error(err);
    zoneResultat.innerHTML = `<p>Impossible de charger la liste des communes et cultures.</p>`;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    chargerResultat();
  });
  selectCommune.addEventListener("change", chargerResultat);
  selectCulture.addEventListener("change", chargerResultat);
});