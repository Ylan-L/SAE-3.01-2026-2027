document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("form-recherche");
  const selectCommune = document.getElementById("commune-select");
  const selectCulture = document.getElementById("culture-select");
  const selectHorizon = document.getElementById("horizon-select");
  const zoneResultat = document.getElementById("resultat-direct");

  function formaterFourchette(lignes, champ, unite = "", decimales = 1) {
    const valeurs = lignes
      .map(l => l[champ])
      .filter(v => v !== null && v !== undefined && !Number.isNaN(Number(v)))
      .map(Number);

    if (!valeurs.length) return "Non renseigné";
    const min = Math.min(...valeurs).toFixed(decimales);
    const max = Math.max(...valeurs).toFixed(decimales);
    return min === max ? `${min}${unite}` : `${min} à ${max}${unite}`;
  }

  async function rechercherEtAfficher() {
    const codeCommune = selectCommune.value;
    const idCulture = selectCulture.value;
    const modeHorizon = selectHorizon.value;

    if (!codeCommune || !idCulture) {
      zoneResultat.innerHTML = `<p>Sélectionnez une commune et une culture pour lancer la recherche.</p>`;
      return;
    }

    zoneResultat.innerHTML = `<p>Recherche des données en cours...</p>`;

    try {
      const url = `/api/projection?commune=${encodeURIComponent(codeCommune)}&culture=${encodeURIComponent(idCulture)}`;
      const resp = await fetch(url);
      const data = await resp.json();

      if (!resp.ok) {
        zoneResultat.innerHTML = `
          <div class="main-verdict">
            <div><small>Retour base de données</small><strong>Aucune donnée disponible</strong></div>
            <p>${data.erreur || "Aucune projection trouvée pour cette commune et cette culture."}</p>
          </div>
        `;
        return;
      }

      let lignes = data;
      if (modeHorizon === "futur") {
        const filtrées = data.filter(l => Number(l.annee_fin) >= 2040);
        if (filtrées.length) lignes = filtrées;
      } else if (modeHorizon === "passe") {
        const filtrées = data.filter(l => Number(l.annee_fin) <= 2025);
        if (filtrées.length) lignes = filtrées;
      }

      const ref = lignes[0];
      const modeles = [...new Set(lignes.map(l => l.modele).filter(Boolean))].join(", ");
      const gelTexte = formaterFourchette(lignes, "jours_gel", " jours/an", 1);
      const stressTexte = formaterFourchette(lignes, "jours_stress_thermique", " jours/an", 1);
      const eauTexte = formaterFourchette(lignes, "bilan_hydrique_mm", " mm", 1);
      const gddTexte = formaterFourchette(lignes, "gdd_saison_cj", " °C·j", 0);

      const valsGel = lignes.map(l => Number(l.jours_gel)).filter(v => !Number.isNaN(v));
      const maxGel = valsGel.length ? Math.max(...valsGel) : null;
      let verdict = "Données disponibles";
      if (maxGel !== null) {
        verdict = maxGel <= 15 ? "Viable" : maxGel <= 35 ? "À surveiller" : "À risque";
      }

      zoneResultat.innerHTML = `
        <div class="result-header">
          <div>
            <h2>${ref.culture} — ${ref.nom_commune} (${ref.code_insee})</h2>
            <p>Horizon : <strong>${ref.horizon}</strong> · Modèle(s) : <strong>${modeles || "N/A"}</strong></p>
          </div>
        </div>

        <div class="main-verdict">
          <div><small>Verdict indicatif</small><strong>${verdict}</strong></div>
          <p>Jours de gel : <strong>${gelTexte}</strong> (calculé sur ${ref.nb_annees_calculees} ans).</p>
        </div>

        <div class="indicator-row">
          <article>
            <strong>Jours de gel</strong>
            <p>${gelTexte}</p>
          </article>
          <article>
            <strong>Stress thermique</strong>
            <p>${stressTexte}</p>
          </article>
          <article>
            <strong>Bilan hydrique</strong>
            <p>${eauTexte}</p>
          </article>
          <article>
            <strong>Somme de températures (GDD)</strong>
            <p>${gddTexte}</p>
          </article>
        </div>
      `;
    } catch (err) {
      console.error(err);
      zoneResultat.innerHTML = `<p>Erreur de communication avec le serveur.</p>`;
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
      : `<option value="">Aucune commune en base</option>`;

    selectCulture.innerHTML = cultures.length
      ? cultures.map(k => `<option value="${k.id_culture}">${k.nom}</option>`).join("")
      : `<option value="">Aucune culture en base</option>`;

    // Lancer une première recherche automatiquement dès l'arrivée sur le site
    await rechercherEtAfficher();
  } catch (err) {
    console.error(err);
    zoneResultat.innerHTML = `<p>Impossible de charger les listes depuis la base de données.</p>`;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    rechercherEtAfficher();
  });

  selectCommune.addEventListener("change", rechercherEtAfficher);
  selectCulture.addEventListener("change", rechercherEtAfficher);
  selectHorizon.addEventListener("change", rechercherEtAfficher);
});