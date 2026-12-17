// evolution.js : évolution des indicateurs période après période, lue dans la base.
(async function () {
  const zone = document.getElementById("contenu");
  let proj, choix;
  try { choix = await AF.choixInitial(); proj = await AF.projection(choix.commune, choix.culture); }
  catch (e) { zone.innerHTML = '<div class="state-box"><h3>Service momentanément indisponible</h3><p>' + AF.esc(e.message) + '</p><button class="btn btn-outline" onclick="location.reload()">Réessayer</button></div>'; return; }

  const cm = proj.commune, k = proj.culture, P = proj.periodes;
  if (!P.length) {
    zone.innerHTML = '<div class="state-box"><h3>Aucune donnée pour cette combinaison</h3><p>Choisissez une autre commune ou une autre culture.</p><a class="btn btn-primary" href="explorer.html">Choisir</a></div>';
    return;
  }
  const cles = Object.keys(AF.INDICATEURS).filter(c => P.some(p => p.ind[AF.INDICATEURS[c].champ]));
  if (!cles.length) {
    zone.textContent = "Aucun indicateur exploitable pour cette sélection.";
    return;
  }
  let cle = (new URLSearchParams(location.search).get("i")) || cles[0];
  if (!cles.includes(cle)) cle = cles[0];
  const periode = proj.horizons.find(p => p.debut === choix.h) || proj.defaut;

  function phrase(c) {
    const d = AF.INDICATEURS[c], pts = P.filter(p => p.ind[d.champ]);
    if (pts.length < 2) return "Une seule période est disponible pour cet indicateur (" + AF.periodeLibelle(pts[0]) + ") : " + AF.valeurTexte(c, pts[0].ind[d.champ].moy) + ".";
    const a = pts[0], b = pts[pts.length - 1], va = a.ind[d.champ].moy, vb = b.ind[d.champ].moy;
    const sujet = { gel: "Les jours de gel", chaleur: "Les jours de stress thermique", eau: "Le bilan hydrique", maturite: "La maturité atteinte" }[c];
    const verbe = Math.abs(vb - va) < (d.unite === "mm" ? 10 : d.unite === "%" ? 2 : 0.3) ? "restent stables" : (vb > va ? "augmentent" : "diminuent");
    const accord = c === "eau" || c === "maturite" ? verbe.replace("restent", "reste").replace("augmentent", "augmente").replace("diminuent", "diminue") : verbe;
    return sujet + " " + accord + " à " + cm.nom + " pour " + k.article + " : " + AF.valeurTexte(c, va) + " sur " + AF.periodeLibelle(a) + ", " + AF.valeurTexte(c, vb) + " sur " + AF.periodeLibelle(b) + ".";
  }

  function legende(c) {
    const d = AF.INDICATEURS[c], modeles = [...new Set(P.flatMap(p => p.modeles))].sort();
    const col = ["#3f6f9a", "#b95643", "#8a6a1e", "#6a4a8a"];
    return '<div class="legend"><span><i style="background:#456329;height:6px"></i>Moyenne des modèles</span>' +
      modeles.map((m, i) => '<span><i style="background:' + col[i % 4] + ';height:3px"></i>' + AF.esc(m) + "</span>").join("") +
      (modeles.length > 1 ? '<span><i style="background:#dbe8c5;height:10px"></i>Écart entre modèles</span>' : "") + "</div>";
  }

  function tableau() {
    const ent = Object.keys(AF.INDICATEURS).map(c => AF.INDICATEURS[c]);
    return '<details class="box"><summary>Voir le tableau de valeurs</summary><div class="table-scroll"><table class="cmp"><thead><tr><th>Période</th>' +
      ent.map(d => '<th class="num">' + d.titre + " (" + d.unite + ")</th>").join("") + '<th class="num">Modèles</th></tr></thead><tbody>' +
      P.map(p => "<tr><td><strong>" + AF.esc(AF.periodeLibelle(p)) + "</strong></td>" +
        ent.map(d => '<td class="num">' + (p.ind[d.champ] ? AF.fmt(p.ind[d.champ].moy, d.unite === "j/an" ? 1 : 0) : "—") + "</td>").join("") +
        '<td class="num">' + p.modeles.length + "</td></tr>").join("") + "</tbody></table></div></details>";
  }

  function dessiner() {
    const d = AF.INDICATEURS[cle];
    document.getElementById("graph").innerHTML = AF.graphique(P, d.champ, {
      unite: d.unite, decimales: d.unite === "j/an" ? 1 : 0, surligner: periode ? periode.debut : null,
      ariaLabel: d.titre + " à " + cm.nom + " pour " + k.nom + ", par période",
    }) + legende(cle) + '<p class="explain"><strong>Ce que montre ce graphique :</strong> ' + AF.esc(phrase(cle)) + "</p>";
    document.querySelectorAll(".tabs button").forEach(b => {
      b.setAttribute("aria-selected", b.dataset.c === cle);
      b.tabIndex = b.dataset.c === cle ? 0 : -1;
    });
  }

  zone.innerHTML = '<div class="fade stack">' +
    '<div class="page-head"><p class="kicker">Évolution du climat</p><h2>Le climat de ' + AF.esc(cm.nom) + ', période après période.</h2>' +
    "<p>Chaque point est la moyenne annuelle d’une période, calculée par modèle climatique. Les températures et pluies brutes ne sont pas conservées : seuls les indicateurs agro-climatiques le sont.</p></div>" +
    '<div class="recall"><span class="chip">' + AF.esc(cm.nom) + " · " + cm.code + '</span><span class="chip">' + k.emoji + " " + AF.esc(k.nom) + '</span><span class="chip">' + P.length + " période" + (P.length > 1 ? "s" : "") +
    '</span><a class="chip" href="' + AF.lien("explorer.html", choix) + '#explorer">Modifier</a></div>' +
    '<div class="chart-card"><div class="tabs" role="tablist" aria-label="Indicateur affiché">' +
    cles.map(c => '<button type="button" role="tab" data-c="' + c + '" aria-selected="false">' + AF.INDICATEURS[c].titre + "</button>").join("") + '</div><div id="graph"></div></div>' +
    tableau() +
    '<p class="data-note">Données lissées sur une zone d’environ 10 km. Projections, pas prévisions.</p>' +
    '<div class="evo-next"><a class="btn btn-primary" href="' + AF.lien("explorer.html", choix) + '#resultats">Retour au résultat</a><a class="btn btn-outline" href="' + AF.lien("comparer.html", choix) + '">Comparer</a><a href="methode.html"><u>Méthodologie et sources</u></a></div></div>';
  document.querySelector(".tabs").addEventListener("click", e => { const b = e.target.closest("button[data-c]"); if (b) { cle = b.dataset.c; dessiner(); } });
  document.querySelector(".tabs").addEventListener("keydown", e => {
    const n = cles.length, i = cles.indexOf(cle);
    const positions = { ArrowRight: (i+1)%n, ArrowLeft: (i+n-1)%n, Home: 0, End: n-1 };
    if (!Object.hasOwn(positions, e.key)) return;
    e.preventDefault();
    cle = cles[positions[e.key]];
    dessiner();
    document.querySelector('.tabs [aria-selected="true"]').focus();
  });
  dessiner();
})();
