// indicateurs.js : détail de chaque indicateur pour la commune / culture / période choisies.
(async function () {
  const zone = document.getElementById("contenu");
  const EXPLIC = {
    gel: {
      mesure: "Nombre moyen de jours par an où la température minimale passe sous le seuil de gel de la culture, pendant la fenêtre sensible de son cycle.",
      lire: "Moins de jours de gel, c’est moins de risque pour les bourgeons et les jeunes pousses.",
      regle: "Indicateur éliminatoire : un risque élevé rend la culture non viable.",
      seuils: "Favorable jusqu’à 1 jour par an, à surveiller jusqu’à 4, à risque au-delà.",
    },
    chaleur: {
      mesure: "Nombre moyen de jours par an où la température maximale dépasse le seuil de stress thermique de la culture.",
      lire: "Plus il y a de jours chauds, plus la plante est stressée (échaudage, baisse de rendement).",
      regle: "Indicateur d’alerte : il peut faire passer le verdict à « À risque », jamais à « Non viable » (on peut s’adapter : variété, date de semis, irrigation).",
      seuils: "Favorable jusqu’à 5 jours par an, à surveiller jusqu’à 15, à risque au-delà.",
    },
    eau: {
      mesure: "Pluie de la saison moins l’évapotranspiration estimée (méthode de Hargreaves), en millimètres.",
      lire: "Un bilan négatif signale un déficit en eau : plus il est profond, plus le besoin d’irrigation est probable.",
      regle: "Indicateur d’alerte : il peut faire passer le verdict à « À risque », jamais à « Non viable ».",
      seuils: "Favorable au-dessus de −100 mm, à surveiller jusqu’à −250 mm, à risque en dessous.",
    },
    maturite: {
      mesure: "Chaleur accumulée sur la saison (degrés-jours de croissance) rapportée à celle dont la culture a besoin pour boucler son cycle.",
      lire: "100 % ou plus : la culture a assez de chaleur pour arriver à maturité. En dessous, le cycle risque de ne pas se terminer.",
      regle: "Indicateur éliminatoire : un cycle qui ne se termine pas rend la culture non viable. Non défini pour les cultures pérennes comme l’olivier.",
      seuils: "Favorable à partir de 100 %, à surveiller entre 85 et 100 %, à risque sous 85 %.",
    },
  };

  let proj, choix;
  try { choix = await AF.choixInitial(); proj = await AF.projection(choix.commune, choix.culture); }
  catch (e) { zone.innerHTML = '<div class="state-box"><h3>Service momentanément indisponible</h3><p>' + AF.esc(e.message) + '</p><button class="btn btn-outline" onclick="location.reload()">Réessayer</button></div>'; return; }

  const periode = proj.horizons.find(p => p.debut === choix.h) || proj.defaut;
  if (!periode) {
    zone.innerHTML = '<div class="state-box"><h3>Aucune donnée pour cette combinaison</h3><p>Choisissez une autre commune ou une autre culture.</p><a class="btn btn-primary" href="explorer.html">Choisir</a></div>';
    return;
  }
  choix.h = periode.debut;
  const ev = AF.evaluer(proj, periode), k = proj.culture, cm = proj.commune;

  const seuilCulture = {
    gel: k.seuilGel !== null ? "Seuil de gel de la culture : " + AF.fmtS(k.seuilGel, 1) + " °C." : "",
    chaleur: k.seuilChaleur !== null ? "Seuil de stress thermique : " + AF.fmt(k.seuilChaleur, 1) + " °C." : "",
    eau: k.besoinEau !== null ? "Besoin en eau de la culture : " + AF.fmt(k.besoinEau, 0) + " mm par saison." : "",
    maturite: k.gddMaturite !== null ? "Chaleur nécessaire à maturité : " + AF.fmt(k.gddMaturite, 0) + " °C·jour." : "",
  };

  function modelesTable(cle) {
    const i = ev.indicateurs[cle]; if (!i.stats) return "";
    const dec = i.unite === "j/an" ? 1 : 0;
    const lignes = periode.modeles.map(m => {
      const f = i.stats.valeurs[m], r = proj.ref && proj.ref !== periode ? proj.ref.ind[i.champ] : null, a = r ? r.valeurs[m] : null;
      return "<tr><td>" + AF.esc(m) + '</td><td class="num">' + (a !== null && a !== undefined ? AF.fmt(a, dec) : "—") + '</td><td class="num">' + (f !== null && f !== undefined ? AF.fmt(f, dec) : "—") +
        '</td><td class="num">' + (a !== null && a !== undefined && f !== null && f !== undefined ? AF.fmtS(f - a, dec) : "—") + "</td></tr>";
    }).join("");
    return '<details class="box"><summary>Valeurs par modèle climatique</summary><div class="table-scroll" tabindex="0" role="region" aria-label="Résultats par modèle"><table class="cmp"><thead><tr><th>Modèle</th><th class="num">' +
      AF.esc(proj.ref && proj.ref !== periode ? AF.periodeLibelle(proj.ref) : "Référence") + '</th><th class="num">' + AF.esc(AF.periodeLibelle(periode)) + '</th><th class="num">Écart</th></tr></thead><tbody>' + lignes + "</tbody></table></div></details>";
  }

  function bloc(cle) {
    const i = ev.indicateurs[cle], x = EXPLIC[cle], st = i.statut || "none";
    const dec = i.unite === "j/an" ? 1 : 0;
    const val = i.stats ? AF.valeurTexte(cle, i.stats.moy) : "non calculé";
    const gdd = periode.ind.gdd_saison_cj;
    const cumul = cle === "maturite" && gdd
      ? "<p><strong>Degrés-jours de croissance (GDD)</strong> · " + AF.fmt(gdd.moy, 1) +
        " °C·jour par saison" + (gdd.n > 1 ? " (" + AF.fmt(gdd.min, 1) + " à " +
        AF.fmt(gdd.max, 1) + " selon les modèles)" : "") + ".</p>" : "";
    const fourch = i.stats && i.stats.n > 1 ? " (entre " + AF.fmt(i.stats.min, dec) + " et " + AF.fmt(i.stats.max, dec) + " selon les modèles)" : "";
    return '<article class="evo-card ind-detail st-' + st + '" id="' + cle + '"><h3>' + i.titre + ' <small class="muted">· ' + i.sous + "</small></h3>" +
      "<p><strong>Ce que ça mesure :</strong> " + x.mesure + "</p>" +
      "<p><strong>Comment lire :</strong> " + x.lire + "</p>" +
      "<p><strong>Pour " + AF.esc(cm.nom) + " · " + AF.esc(k.court.toLowerCase()) + " · " + AF.esc(AF.periodeLibelle(periode)) + " :</strong> " +
      (i.statut ? '<span class="badge">' + AF.LIBELLE_STATUT[i.statut] + "</span> " : "") + AF.esc(val) + AF.esc(fourch) + "</p>" + cumul +
      (i.stats ? "<p>" + AF.esc(AF.phraseTendance(proj, cle, ev)) + "</p>" : "") +
      "<p><strong>Seuils du projet :</strong> " + x.seuils + (seuilCulture[cle] ? " " + AF.esc(seuilCulture[cle]) : "") + "</p>" +
      '<p class="muted">' + x.regle + "</p>" + modelesTable(cle) + "</article>";
  }

  const conf = AF.confiance(proj, periode);
  zone.innerHTML = '<div class="fade stack">' +
    '<div class="page-head"><p class="kicker">Détail des indicateurs</p><h2>Comprendre chaque indicateur.</h2></div>' +
    '<div class="recall"><span class="chip">' + AF.esc(cm.nom) + " · " + cm.code + '</span><span class="chip">' + k.emoji + " " + AF.esc(k.nom) + '</span><span class="chip">Période ' +
    AF.esc(AF.periodeLibelle(periode)) + '</span><a class="chip" href="' + AF.lien("explorer.html", choix) + '#explorer">Modifier</a></div>' +
    '<div class="banner v-' + ev.verdict + '"><span class="vdot">' + AF.iconeVerdict(ev.verdict) + '</span><div><small>Verdict global indicatif</small><strong>' + AF.LIBELLE_VERDICT[ev.verdict] +
    "</strong></div><p>" + AF.esc(AF.phraseVerdict(proj, ev)) + "</p></div>" +
    '<div class="cols">' + Object.keys(AF.INDICATEURS).map(bloc).join("") + "</div>" +
    '<p class="data-note">Confiance : ' + conf.niveau.toLowerCase() + " (" + conf.nModeles + " modèle(s), " + conf.nAnnees + " année(s) par période). Projections, pas prévisions.</p>" +
    '<div class="evo-next"><a class="btn btn-primary" href="' + AF.lien("explorer.html", choix) + '#resultats">Retour au résultat</a><a class="btn btn-outline" href="' + AF.lien("evolution.html", choix) + '">Voir l’évolution</a><a href="methode.html"><u>Comment c’est calculé ?</u></a></div></div>';
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
})();
