// explorer.js : page « Choisir » — tout est lu dans la base et réécrit à chaque choix.
(async function () {
  const $ = s => document.querySelector(s);
  const zone = $("#resultat"), selC = $("#commune"), selK = $("#culture"), segH = $("#horizon");
  let choix, jeton = 0, courant = null;

  const etat = (titre, texte, extra) => {
    zone.innerHTML = '<div class="state-box fade"><h3>' + AF.esc(titre) + "</h3><p>" + AF.esc(texte) + "</p>" + (extra || "") + "</div>";
  };
  const chargement = () => { zone.innerHTML = '<div class="state-box"><span class="spinner" aria-hidden="true"></span><h3>Calcul de la projection…</h3><p>Lecture des indicateurs dans la base.</p></div>'; };

  let listes;
  try { listes = await AF.listes(); }
  catch (e) {
    etat("Service momentanément indisponible", e.message.replace(/\.?$/, ".") + " Réessayez dans un instant.", '<button class="btn btn-outline" type="button" onclick="location.reload()">Réessayer</button>');
    return;
  }

  selC.innerHTML = listes.communes.map(c => '<option value="' + c.code + '">' + AF.esc(c.nom) + " · " + c.code + "</option>").join("");
  selK.innerHTML = listes.cultures.map(k => '<option value="' + k.id + '">' + k.emoji + " " + AF.esc(k.nom) + "</option>").join("");
  selC.disabled = selK.disabled = false;
  $("#commune-aide").textContent = listes.communes.length + " communes disponibles pour l’instant.";
  $("#culture-aide").textContent = listes.cultures.length + " cultures référencées.";

  choix = await AF.choixInitial();
  const memoire = $("#memoire");
  memoire.checked = AF.memoireActive();
  window.addEventListener("pageshow", () => { memoire.checked = AF.memoireActive(); majFav(); });
  window.addEventListener("storage", () => { memoire.checked = AF.memoireActive(); majFav(); });
  memoire.addEventListener("change", () => {
    const ok = AF.reglerMemoire(memoire.checked);
    memoire.checked = AF.memoireActive();
    if (ok && memoire.checked) AF.memoriserChoix(choix);
    $("#memoire-info").textContent = !ok ? "Stockage indisponible." :
      memoire.checked ? "Mémorisation activée." : "Choix effacé et mémorisation désactivée.";
  });
  selC.value = choix.commune; selK.value = choix.culture;

  selC.addEventListener("change", () => { choix.commune = selC.value; maj(); });
  selK.addEventListener("change", () => { choix.culture = Number(selK.value); maj(); });
  segH.addEventListener("click", e => {
    const b = e.target.closest("button[data-h]"); if (!b) return;
    choix.h = Number(b.dataset.h); maj(true);
  });

  async function maj(memeProjection) {
    const mon = ++jeton;
    AF.memoriserChoix(choix);
    if (!memeProjection) { courant = null; segH.replaceChildren(); chargement(); }
    let proj;
    try { proj = memeProjection && courant ? courant : await AF.projection(choix.commune, choix.culture); }
    catch (e) {
      if (mon !== jeton) return;
      etat("Service momentanément indisponible", e.message, '<button class="btn btn-outline" type="button" id="retry">Réessayer</button>');
      $("#retry").addEventListener("click", () => maj());
      return;
    }
    if (mon !== jeton) return;
    courant = proj;

    // période affichée : celle demandée si elle existe pour cette combinaison, sinon la période par défaut
    let periode = proj.horizons.find(p => p.debut === choix.h) || proj.defaut;
    choix.h = periode ? periode.debut : null;
    AF.memoriserChoix(choix);
    dessinerHorizons(proj, periode);

    if (!periode) {
      etat("Pas encore de données pour cette combinaison",
        "La base ne contient pas d’indicateur pour " + proj.culture.article + " à " + proj.commune.nom + ".",
        '<div class="chips" id="dispo" style="justify-content:center"><span class="spinner" aria-hidden="true"></span></div>');
      AF.culturesAvecDonnees(choix.commune).then(ok => {
        if (mon !== jeton) return;
        const box = document.getElementById("dispo"); if (!box) return;
        if (!ok.length) { box.outerHTML = "<p>Aucune culture n’est encore calculée pour cette commune. Essayez une autre commune.</p>"; return; }
        box.outerHTML = "<p>Cultures disponibles à " + AF.esc(proj.commune.nom) + " :</p>" + '<div class="actions" style="justify-content:center" id="dispo">' +
          ok.map(k => '<button type="button" class="btn btn-outline" data-k="' + k.id + '">' + k.emoji + " " + AF.esc(k.nom) + "</button>").join("") + "</div>";
        document.getElementById("dispo").addEventListener("click", ev => {
          const b = ev.target.closest("button[data-k]"); if (!b) return;
          choix.culture = Number(b.dataset.k); choix.h = null; selK.value = choix.culture; maj();
        });
      });
      return;
    }
    zone.innerHTML = rendre(proj, AF.evaluer(proj, periode));
    const fav = $("#btn-fav");
    if (fav) fav.addEventListener("click", () => {
      AF.favoris.basculer({ commune: choix.commune, culture: choix.culture, h: choix.h, nom: proj.commune.nom, cult: proj.culture.court });
      majFav();
    });
  }

  function dessinerHorizons(proj, periode) {
    segH.innerHTML = proj.horizons.map(p =>
      '<button type="button" data-h="' + p.debut + '" aria-pressed="' + (p === periode) + '">' + AF.esc(AF.periodeLibelle(p)) + "</button>").join("");
    $("#h-aide").textContent = proj.ref && periode
      ? "Comparée à la période de référence " + AF.periodeLibelle(proj.ref) + "."
      : "Aucune période disponible pour cette combinaison.";
  }

  function majFav() {
    const b = $("#btn-fav"); if (!b) return;
    const on = AF.favoris.contient(choix);
    b.classList.toggle("on", on);
    b.textContent = on ? "★ Dans mes favoris" : "☆ Ajouter aux favoris";
  }

  function barres(i, ev) {
    if (!i.stats) return "";
    const ref = i.ref ? Math.abs(i.ref.moy) : null, fut = Math.abs(i.stats.moy);
    const max = Math.max(ref || 0, fut) || 1;
    const dec = i.unite === "j/an" ? 1 : 0;
    const ligne = (cls, lib, v, s) => '<div class="bar-row ' + cls + '"><span>' + lib + '</span><i style="width:' + Math.max(3, (Math.abs(v) / max) * 100) + '%"></i><b>' + AF.fmt(s, dec) + "</b></div>";
    return '<div class="bars" aria-hidden="true">' +
      (i.ref ? ligne("ref", AF.esc(AF.periodeLibelle(courant.ref)), ref, i.ref.moy) : "") +
      ligne("fut", AF.esc(AF.periodeLibelle(ev.periode)), fut, i.stats.moy) + "</div>";
  }

  function carte(proj, ev, cle) {
    const i = ev.indicateurs[cle], st = i.statut || "none";
    const unite = i.unite === "j/an" ? '<small> jours/an</small>' : '<small> ' + i.unite + "</small>";
    const dec = i.unite === "j/an" ? 1 : 0;
    const valeur = i.stats ? AF.fmt(i.stats.moy, dec) : "—";
    const plage = i.stats && i.stats.n > 1
      ? '<div class="plage">Selon les modèles<br><strong>' + AF.fmt(i.stats.min, 1) + " à " +
        AF.fmt(i.stats.max, 1) + " " + i.unite + "</strong></div>" : "";
    const delta = i.tendance ? "Écart vs " + AF.esc(AF.periodeLibelle(proj.ref)) + " : " + AF.fourchetteTexte(cle, i.tendance) : "";
    const badge = i.statut ? '<span class="badge">' + AF.LIBELLE_STATUT[i.statut] + "</span>" : '<span class="badge">Non calculé</span>';
    return '<article class="ind-card st-' + st + '"><header><div><h3>' + i.titre + "</h3><small>" + i.sous + "</small></div>" + badge + "</header>" +
      '<div class="ind-value">' + valeur + unite + "</div>" + plage +
      (delta ? '<div class="ind-delta">' + delta + "</div>" : "") +
      '<p class="ind-text">' + AF.esc(AF.phraseTendance(proj, cle, ev)) + "</p>" + barres(i, ev) +
      '<a class="more" href="' + AF.lien("indicateurs.html", choix) + "#" + cle + '">Comprendre cet indicateur →</a></article>';
  }

  function rendre(proj, ev) {
    const conf = AF.confiance(proj, ev.periode), cm = proj.commune, k = proj.culture;
    const barresConf = [1, 2, 3, 4, 5].map(n => '<i class="' + (n <= conf.barres ? "on" : "") + '"></i>').join("");
    const modeles = ev.periode.modeles.join(", ");
    const lieu = [cm.zone ? AF.cap(cm.zone) : null,
                  cm.lat !== null && cm.lon !== null ? AF.fmt(cm.lat, 2) + "°, " + AF.fmt(cm.lon, 2) + "°" : null,
                  cm.alt !== null ? "altitude " + AF.fmt(cm.alt, 0) + " m" : null].filter(Boolean).join(" · ");
    const notes = [];
    if (ev.partiel && proj.source !== "gel") notes.push("Verdict partiel : seuls certains indicateurs sont disponibles dans la base pour cette combinaison.");
    if (proj.source === "gel") notes.push("Seul le gel est lu dans la base pour l’instant ; chaleur, eau et maturité s’afficheront dès que le service les fournira.");
    const aInd = ev.verdict !== "inconnu";
    return '<div class="fade">' +
      '<div class="result-head"><div><div class="eyebrow light">Projection personnalisée</div><h2>' + AF.esc(k.court) + " à " + AF.esc(cm.nom) + "</h2></div>" +
      '<div class="chips"><span class="chip">' + AF.esc(cm.nom) + " · " + cm.code + '</span><span class="chip">' + k.emoji + " " + AF.esc(k.nom) +
      '</span><span class="chip">Période ' + AF.esc(AF.periodeLibelle(ev.periode)) + '</span><a class="chip" href="#explorer">Modifier</a></div></div>' +
      '<div class="banner v-' + ev.verdict + '"><span class="vdot">' + AF.iconeVerdict(ev.verdict) + '</span><div><small>Verdict global indicatif</small><strong>' + AF.LIBELLE_VERDICT[ev.verdict] + "</strong></div>" +
      "<p>" + AF.esc(AF.phraseVerdict(proj, ev)) + (notes.length ? ' <span class="muted">' + AF.esc(notes.join(" ")) + "</span>" : "") + "</p></div>" +
      (aInd ? '<div class="ind-grid">' + Object.keys(AF.INDICATEURS).map(c => carte(proj, ev, c)).join("") + "</div>" : "") +
      '<div class="meta-row"><div class="panel"><small>Confiance de la projection</small><div class="conf"><div class="conf-bars" aria-hidden="true">' + barresConf + "</div><strong>" + conf.niveau + "</strong></div>" +
      "<p>Calculée sur " + conf.nModeles + " " + (conf.nModeles > 1 ? "modèles climatiques" : "modèle climatique") + " (" + AF.esc(modeles) + ") et " + conf.nAnnees + " " + (conf.nAnnees > 1 ? "années" : "année") + " par période." +
      (conf.desaccord ? " Les modèles donnent des statuts différents. La confiance est plafonnée à « Modérée »." : "") +
      " Cet indice ne mesure pas une probabilité." +
      (conf.barres <= 2 ? " Lisez les valeurs comme des ordres de grandeur." : "") + "</p></div>" +
      '<div class="panel dark"><small>Contexte territorial</small><strong>' + AF.esc(cm.nom) + (cm.note ? " — " + AF.esc(cm.note) : "") + "</strong><p>" + AF.esc(lieu) + "</p></div></div>" +
      '<div class="warning"><span aria-hidden="true">⚠️</span><div><strong>À lire avant d’interpréter.</strong> Cette projection exprime une tendance, pas une prévision météo ni un conseil agronomique. ' +
      'Les modèles peuvent sous-estimer le gel. <a href="methode.html">Comment c’est calculé ?</a></div></div>' +
      '<div class="actions"><a class="btn btn-light light-button" href="' + AF.lien("evolution.html", choix) + '">Voir l’évolution du climat →</a>' +
      '<a class="btn btn-outline" href="' + AF.lien("indicateurs.html", choix) + '">Détail des indicateurs</a>' +
      '<a class="btn btn-outline" href="' + AF.lien("comparer.html", choix) + '">Comparer deux projections</a>' +
      '<button class="btn btn-outline' + (AF.favoris.contient(choix) ? " on" : "") + '" type="button" id="btn-fav">' + (AF.favoris.contient(choix) ? "★ Dans mes favoris" : "☆ Ajouter aux favoris") + "</button></div></div>";
  }

  maj();
})();
