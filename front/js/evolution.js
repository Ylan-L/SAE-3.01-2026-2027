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
  function tableau() {
    const ent = Object.keys(AF.INDICATEURS).map(c => AF.INDICATEURS[c]);
    return '<details class="box"><summary>Comparer tous les indicateurs</summary><div class="table-scroll"><table class="cmp"><thead><tr><th>Période</th>' +
      ent.map(d => '<th class="num">' + d.titre + " (" + d.unite + ")</th>").join("") + '<th class="num">Modèles</th></tr></thead><tbody>' +
      P.map(p => "<tr><td><strong>" + AF.esc(AF.periodeLibelle(p)) + "</strong></td>" +
        ent.map(d => '<td class="num">' + (p.ind[d.champ] ? mesure(p.ind[d.champ].moy, d) : "—") + "</td>").join("") +
        '<td class="num">' + p.modeles.length + "</td></tr>").join("") + "</tbody></table></div></details>";
  }

  // On conserve les centièmes utiles quand la moyenne est à mi-chemin entre deux dixièmes.
  function mesure(v, d) {
    const dec = Math.abs(v*10 - Math.round(v*10)) > 1e-6 ? 2 :
      d.unite === "j/an" || Math.abs(v - Math.round(v)) > 1e-6 ? 1 : 0;
    return AF.fmt(v, dec);
  }

  const titres = {
    gel: "Jours de gel", chaleur: "Jours de stress thermique",
    eau: "Bilan hydrique", maturite: "Maturité atteinte"
  };
  const pictos = {
    gel: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10.5l4-1-1-4M17 18.5l-1-4 4-1M7 18.5l1-4-4-1M20 10.5l-4-1 1-4",
    chaleur: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
    eau: "M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 14q0 2 2 3",
    maturite: "M12 21v-7Q12 6 21 5q0 9-9 9Zm0 3Q3 16 3 9q8 0 9 8Z",
    lignes: "M3 4v16h18M6 14l5-6 4 4 6-7",
    barres: "M3 20h18M6 16V9m6 7V4m6 12v-5",
    modifier: "m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4",
    haut: "M3 17l7-7 4 4 7-8m-7 0h7v7",
    bas: "M3 7l7 7 4-4 7 8m-7 0h7v-7",
    stable: "M3 12h18m-6-6 6 6-6 6",
    oeil: "M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    masque: "M3 3l18 18M9 5q7-2 13 7l-3 4M6 7l-4 5q6 9 14 6"
  };
  const ico = nom => `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${pictos[nom]}"/></svg>`;
  const { esc, periodeLibelle } = AF;
  const series = proj.modeles.map((nom,i) => ({nom,classe:"g-m"+(i%4),visible:true}));
  const nomsCourts = { CMCC_CM2_VHR4:"CMCC", MRI_AGCM3_2_S:"MRI" };
  let barres = false;
  const $ = sel => zone.querySelector(sel);
  zone.innerHTML = `<div class="stack">
    <div class="evo-heading">
      <div>
        <h1>Évolution du climat à ${esc(cm.nom)}</h1>
        <p>${k.emoji} ${esc(k.nom)} <span>·</span> ${P.length} période${P.length>1?"s":""} <span>·</span> ${series.length} modèle${series.length>1?"s":""}</p>
      </div>
      <a class="evo-edit" href="${AF.lien("explorer.html", choix)}#explorer">${ico("modifier")} Modifier</a>
    </div>
    <div class="chart-card">
      <div class="evo-toolbar">
        <div class="tabs" role="tablist" aria-label="Indicateur affiché">
          ${cles.map(c => `<button role="tab" id="tab-${c}" aria-controls="graph" data-c="${c}">${ico(c)}${AF.INDICATEURS[c].titre}</button>`).join("")}
        </div>
        <div class="evo-modes" role="group" aria-label="Type de graphique">
          <button data-mode="lignes" aria-label="Courbes" title="Courbes">${ico("lignes")}<span>Courbes</span></button>
          <button data-mode="barres" aria-label="Barres" title="Barres">${ico("barres")}<span>Barres</span></button>
        </div>
      </div>
      <div id="graph" role="tabpanel">
        <div class="evo-title" aria-live="polite" aria-atomic="true"></div>
        <div class="evo-scroll"></div>
        <div class="evo-compare">
          <table>
            <thead><tr>
              <th scope="col">Période</th>
              <th scope="col" class="g-avg"><span><i></i>Moyenne</span></th>
              ${series.map((m,i) => `<th scope="col" class="${m.classe}"><button type="button" data-index="${i}" aria-pressed="true">
                <i></i>${esc(nomsCourts[m.nom] || m.nom)}${ico("oeil")}${ico("masque")}</button></th>`).join("")}
            </tr></thead>
            <tbody>${P.map((p,i) => `<tr data-row="${i}">
              <th scope="row"><button type="button" aria-pressed="false">${esc(periodeLibelle(p))}</button></th>
              <td class="g-avg"></td>${series.map(() => "<td></td>").join("")}
            </tr>`).join("")}</tbody>
          </table>
        </div>
        <p class="explain"></p>
      </div>
    </div>
    ${tableau()}
    <p class="data-note">${series.length > 1 ? "Sur les courbes, la zone verte indique l’écart entre les modèles. " : ""}Chaque valeur résume une période entière sur une zone d’environ 10 km. Ce sont des projections, pas des prévisions annuelles.</p>
    <div class="evo-next"><a class="btn btn-primary" href="${AF.lien("explorer.html", choix)}#resultats">Retour au résultat</a>
      <a class="btn btn-outline" href="${AF.lien("comparer.html", choix)}">Comparer</a><a href="methode.html"><u>Méthodologie et sources</u></a>
    </div>
  </div>`;
  const graph = $("#graph"), plot = $(".evo-scroll"), comparaison = $(".evo-compare");
  const tabs = Array.from(zone.querySelectorAll("[role=tab]"));
  const modes = Array.from(zone.querySelectorAll("[data-mode]"));
  const boutons = Array.from(comparaison.querySelectorAll("[data-index]"));

  const lignes = Array.from(comparaison.querySelectorAll("tbody tr"));
  let selectionFixe = null;

  // Les deux périodes restent lisibles en permanence, même quand les tracés se croisent.
  function surligner(indice) {
    for (const el of graph.querySelectorAll("[data-period], [data-row]")) {
      const i = Number(el.dataset.period ?? el.dataset.row);
      el.classList.toggle("highlight", i === indice);
      const bouton = el.matches("tr") ? el.querySelector("button") : el;
      bouton.setAttribute("aria-pressed", i === selectionFixe);
    }
  }

  function fixer(indice) {
    selectionFixe = selectionFixe === indice ? null : indice;
    surligner(selectionFixe);
  }

  function connecter(zone, selecteur, cleIndice) {
    const cible = e => e.target.closest(selecteur);
    const indice = el => Number(el.dataset[cleIndice]);
    zone.addEventListener("pointerover", e => {
      const el = cible(e);
      if (e.pointerType === "mouse" && el && !el.contains(e.relatedTarget)) surligner(indice(el));
    });
    zone.addEventListener("pointerout", e => {
      const el = cible(e);
      if (el && !el.contains(e.relatedTarget)) surligner(selectionFixe);
    });
    zone.addEventListener("focusin", e => {
      const el = cible(e);
      if (el && e.target.matches(":focus-visible")) surligner(indice(el));
    });
    zone.addEventListener("focusout", () => surligner(selectionFixe));
    zone.addEventListener("click", e => {
      const el = cible(e);
      if (el) fixer(indice(el));
    });
  }
  connecter(plot, "[data-period]", "period");
  connecter(comparaison, "tr[data-row]:not(.sans-valeur)", "row");
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      selectionFixe = null;
      surligner(null);
    }
  });
  plot.addEventListener("keydown", e => {
    if (!e.target.matches("[data-period]")) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fixer(Number(e.target.dataset.period));
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const points = Array.from(plot.querySelectorAll("[data-period]"));
      points[(points.indexOf(e.target) + (e.key==="ArrowRight"?1:-1) + points.length)%points.length].focus();
    }
  });

  function remplirTableau(d) {
    if (selectionFixe !== null && !P[selectionFixe].ind[d.champ]) selectionFixe = null;
    comparaison.querySelector("table").setAttribute("aria-label", titres[cle] + " en " + d.unite + " par période et par modèle");
    lignes.forEach((tr,i) => {
      const s = P[i].ind[d.champ];
      tr.classList.toggle("sans-valeur", !s);
      tr.querySelector("button").disabled = !s;
      tr.cells[1].textContent = s ? mesure(s.moy,d) : "—";
      series.forEach((m,j) => {
        const v = s?.valeurs[m.nom];
        tr.cells[j+2].textContent = Number.isFinite(v) ? mesure(v,d) : "—";
      });
    });
    boutons.forEach((b,j) => {
      const m = series[j];
      const absent = !P.some(p => Number.isFinite(p.ind[d.champ]?.valeurs[m.nom]));
      b.closest("th").hidden = absent;
      lignes.forEach(tr => { tr.cells[j+2].hidden = absent; });
      b.setAttribute("aria-pressed",m.visible);
      b.setAttribute("aria-label","Tracé du modèle " + m.nom);
      b.title = (m.visible ? "Masquer " : "Afficher ") + "le tracé de " + m.nom;
    });
  }

  function dessiner() {
    const d = AF.INDICATEURS[cle];
    const pts = P.filter(p => p.ind[d.champ]);
    const a = pts[0], b = pts[pts.length-1];
    const debut = a.ind[d.champ].moy, fin = b.ind[d.champ].moy;
    const valeur = v => mesure(v,d);
    const ecart = Math.round((fin-debut)*100)/100;
    const unite = d.unite === "%" ? (Math.abs(ecart) < 2 ? "point" : "points") : d.unite;
    const variation = (ecart>0?"+":"") + valeur(ecart) + " " + unite;
    const sens = ecart>0 ? "haut" : ecart<0 ? "bas" : "stable";
    $(".evo-title").innerHTML = `<h2>${titres[cle]} <small>(${d.unite})</small></h2>` +
      (a===b ? "" : `<span title="Différence entre la dernière et la première moyenne">${ico(sens)}${variation}</span>`);
    const mesurePeriode = p => valeur(p.ind[d.champ].moy) + " " + d.unite + " sur " + periodeLibelle(p);
    $(".explain").textContent = a===b ? "Une seule période disponible pour cet indicateur. " + mesurePeriode(a) + "." :
      "À " + cm.nom + ", la moyenne pour " + k.article + (ecart === 0 ?
        " reste à " + valeur(debut) + " " + d.unite + " sur " + periodeLibelle(a) + " et " + periodeLibelle(b) :
        " passe de " + mesurePeriode(a) + " à " + mesurePeriode(b)) + ".";
    graph.setAttribute("aria-labelledby","tab-"+cle);
    tabs.forEach(b => {
      b.setAttribute("aria-selected", b.dataset.c === cle);
      b.tabIndex = b.dataset.c === cle ? 0 : -1;
    });
    modes.forEach(b => b.setAttribute("aria-pressed",(b.dataset.mode === "barres") === barres));
    graph.classList.toggle("bars",barres);
    remplirTableau(d);
    tracer();
  }
  let largeur;
  function tracer() {
    largeur = plot.clientWidth;
    const d = AF.INDICATEURS[cle];
    plot.innerHTML = AF.graphique(P, d.champ, {
      largeur, barres, series, valeur:v=>mesure(v,d),
      description:i=>periodeLibelle(P[i])+", moyenne "+mesure(P[i].ind[d.champ].moy,d)+" "+d.unite,
      ariaLabel:titres[cle]+" à "+cm.nom+" pour "+k.nom+", par période"
    });
    surligner(selectionFixe);
  }
  new ResizeObserver(() => { if (largeur !== plot.clientWidth) tracer(); }).observe(plot);

  function selection(c) {
    if (c === cle) return;
    cle = c;
    dessiner();
    const url = new URL(location.href);
    if (!["http:", "https:"].includes(url.protocol)) return;
    url.searchParams.set("i",cle);
    history.replaceState(history.state,"",url);
  }
  tabs.forEach(b => b.addEventListener("click", () => selection(b.dataset.c)));
  $(".tabs").addEventListener("keydown", e => {
    const n = cles.length, i = cles.indexOf(cle);
    const positions = { ArrowRight: (i+1)%n, ArrowLeft: (i+n-1)%n, Home: 0, End: n-1 };
    if (!Object.hasOwn(positions, e.key)) return;
    e.preventDefault();
    selection(cles[positions[e.key]]);
    tabs[positions[e.key]].focus();
  });
  modes.forEach(b => b.addEventListener("click", () => {
    if (b.getAttribute("aria-pressed")==="true") return;
    barres = b.dataset.mode === "barres";
    dessiner();
  }));
  boutons.forEach((b,i) => b.addEventListener("click", () => {
    // Filtre visuel uniquement. La moyenne porte toujours sur tous les modèles.
    series[i].visible = !series[i].visible;
    dessiner();
  }));
  dessiner();
})();
