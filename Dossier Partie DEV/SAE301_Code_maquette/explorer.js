const $ = (s, r = document) => r.querySelector(s);

async function getJSON(url) {
  const r = await fetch(url);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.erreur || "Erreur");
  return data;
}

// Menu cultures et communes : lus dans la base, plus écrits en dur
async function chargerListes() {
  const cultures = await getJSON("/api/cultures");
  const sel = $("#culture");
  sel.replaceChildren(...cultures.map(c => new Option(c.nom, c.id_culture)));
  const communes = await getJSON("/api/communes");
  $("#communes").replaceChildren(
    ...communes.map(c => new Option(`${c.nom} · ${c.code_insee}`, `${c.nom} · ${c.code_insee}`))
  );
}

function setGel(titre, plage, texte) {
  const carte = $(".verdict-card");
  $(".verdict strong", carte).textContent = titre;
  const range = $(".range", carte);
  range.replaceChildren();
  const s = document.createElement("strong");
  s.textContent = plage;
  range.append(s);
  $(".interpretation", carte).textContent = texte;
}

async function afficherGel() {
  const code = $("#commune").value.split("·").pop().trim();
  const culture = $("#culture").value;
  try {
    const lignes = await getJSON(`/api/gel?commune=${encodeURIComponent(code)}&culture=${encodeURIComponent(culture)}`);
    const debuts = [...new Set(lignes.map(l => l.annee_debut))].sort();
    const ref = debuts[0], fut = debuts[debuts.length - 1];
    const modeles = [...new Set(lignes.map(l => l.modele))];
    // écart futur - référence, un par modèle
    const ecarts = modeles.map(m => {
      const a = lignes.find(l => l.modele === m && l.annee_debut === ref);
      const b = lignes.find(l => l.modele === m && l.annee_debut === fut);
      return a && b ? b.jours_gel - a.jours_gel : null;
    }).filter(e => e !== null);
    const min = Math.min(...ecarts), max = Math.max(...ecarts);
    const f = n => (n > 0 ? "+" : "") + n.toFixed(1).replace(".", ",");
    const tendance = max < 0 ? "En diminution" : min > 0 ? "En augmentation" : "Incertain";
    const plage = ecarts.length > 1 ? `${f(min)} à ${f(max)} jours/an` : `${f(min)} jours/an`;
    setGel(tendance, plage,
      `Jours de gel par an, 2021-2050 comparé à 1991-2020 (${modeles.length} modèle(s) : ${modeles.join(", ")}). ` +
      `Projection, pas prévision : les modèles peuvent sous-estimer le gel.`);
  } catch (e) {
    setGel("Données indisponibles", "—", e.message);
  }
}

chargerListes().then(afficherGel);
$(".primary-button[href='#resultats']").addEventListener("click", afficherGel);