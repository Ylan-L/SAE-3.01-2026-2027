// comparer.js : compare deux projections lues dans la base.
(async function () {
  const out = document.getElementById("comparaison");
  let L;
  try { L = await AF.listes(); }
  catch (e) { out.innerHTML = '<div class="state-box"><h3>Service momentanément indisponible</h3><p>' + AF.esc(e.message) + '</p><button class="btn btn-outline" onclick="location.reload()">Réessayer</button></div>'; return; }

  const q = new URLSearchParams(location.search), base = await AF.choixInitial();
  const lireCote = (p, defCommune, defCulture, defH) => {
    const c = AF.code5(q.get(p + "c") || defCommune), k = Number(q.get(p + "k") || defCulture);
    return { commune: L.communes.some(x => x.code === c) ? c : base.commune, culture: L.cultures.some(x => x.id === k) ? k : base.culture,
             h: q.get(p + "h") ? Number(q.get(p + "h")) : defH };
  };
  // Par défaut : A = période de référence, B = période projetée, pour la même commune et la même culture.
  const etat = { a: lireCote("a", base.commune, base.culture, "ref"), b: lireCote("b", base.commune, base.culture, base.h) };
  const projs = { a: null, b: null };
  let jeton = 0;

  function construire(cote, titre) {
    const el = document.getElementById("pick-" + cote);
    el.insertAdjacentHTML("beforeend",
      '<div class="field"><label for="' + cote + '-c">Commune</label><div class="select-wrap"><select id="' + cote + '-c">' +
      L.communes.map(c => '<option value="' + c.code + '">' + AF.esc(c.nom) + " · " + c.code + "</option>").join("") + "</select></div></div>" +
      '<div class="field"><label for="' + cote + '-k">Culture</label><div class="select-wrap"><select id="' + cote + '-k">' +
      L.cultures.map(k => '<option value="' + k.id + '">' + k.emoji + " " + AF.esc(k.nom) + "</option>").join("") + "</select></div></div>" +
      '<div class="field"><label for="' + cote + '-h">Période</label><div class="select-wrap"><select id="' + cote + '-h"><option>Chargement…</option></select></div></div>');
    const sc = document.getElementById(cote + "-c"), sk = document.getElementById(cote + "-k"), sh = document.getElementById(cote + "-h");
    sc.value = etat[cote].commune; sk.value = etat[cote].culture;
    sc.addEventListener("change", () => { etat[cote].commune = sc.value; maj(); });
    sk.addEventListener("change", () => { etat[cote].culture = Number(sk.value); maj(); });
    sh.addEventListener("change", () => { etat[cote].h = Number(sh.value); maj(true); });
  }
  construire("a"); construire("b");

  function periodeDe(proj, h) {
    if (h === "ref") return proj.ref;
    return proj.periodes.find(p => p.debut === h) || (h === null || h === undefined ? proj.defaut : proj.defaut);
  }

  function remplirHorizon(cote) {
    const proj = projs[cote], sh = document.getElementById(cote + "-h");
    if (!proj || !proj.periodes.length) { sh.innerHTML = "<option>Aucune période</option>"; return null; }
    const p = periodeDe(proj, etat[cote].h) || proj.defaut;
    if (!p) { sh.innerHTML = "<option>Projection absente</option>"; return null; }
    etat[cote].h = p.debut;
    sh.innerHTML = proj.periodes.map(x => '<option value="' + x.debut + '">' + AF.esc(AF.periodeLibelle(x)) + (x === proj.ref ? " (référence)" : "") + "</option>").join("");
    sh.value = p.debut;
    return p;
  }

  async function maj(sansRechargement) {
    const mon = ++jeton;
    if (!sansRechargement) out.innerHTML = '<div class="state-box"><span class="spinner" aria-hidden="true"></span><h3>Comparaison en cours…</h3></div>';
    try {
      if (!sansRechargement) {
        const [a, b] = await Promise.all([AF.projection(etat.a.commune, etat.a.culture), AF.projection(etat.b.commune, etat.b.culture)]);
        if (mon !== jeton) return;
        projs.a = a; projs.b = b;
      }
    } catch (e) {
      if (mon !== jeton) return;
      out.innerHTML = '<div class="state-box"><h3>Service momentanément indisponible</h3><p>' + AF.esc(e.message) + '</p><button class="btn btn-outline" id="retry">Réessayer</button></div>';
      document.getElementById("retry").addEventListener("click", () => maj());
      return;
    }
    const pa = remplirHorizon("a"), pb = remplirHorizon("b");
    const qs = new URLSearchParams({ ac: etat.a.commune, ak: etat.a.culture, ah: etat.a.h || "", bc: etat.b.commune, bk: etat.b.culture, bh: etat.b.h || "" });
    try { history.replaceState(null, "", location.pathname + "?" + qs); } catch (e) { /* ignore */ }
    if (!pa || !pb) {
      out.innerHTML = '<div class="state-box"><h3>Données manquantes</h3><p>La base ne contient pas d’indicateur pour l’une des deux projections. Changez la commune ou la culture.</p></div>';
      return;
    }
    out.innerHTML = rendre(AF.evaluer(projs.a, pa), AF.evaluer(projs.b, pb));
  }

  const nom = (proj, ev) => AF.esc(proj.culture.court) + " · " + AF.esc(proj.commune.nom) + " · " + AF.esc(AF.periodeLibelle(ev.periode));

  function cellule(i) {
    if (!i.stats) return '<div class="cell-v"><b>—</b><small>non calculé</small></div>';
    const dec = i.unite === "j/an" ? 1 : 0;
    return '<div class="cell-v st-' + (i.statut || "none") + '"><b>' + AF.valeurTexte(i.cle, i.stats.moy) + '</b><span><span class="badge">' + AF.LIBELLE_STATUT[i.statut] + "</span></span>" +
      (i.stats.n > 1 ? "<small>entre " + AF.fmt(i.stats.min, dec) + " et " + AF.fmt(i.stats.max, dec) + " selon les modèles</small>" : "") + "</div>";
  }

  function rendre(ea, eb) {
    const A = projs.a, B = projs.b;
    const lignes = Object.keys(AF.INDICATEURS).map(c => {
      const ia = ea.indicateurs[c], ib = eb.indicateurs[c];
      const ecart = ia.stats && ib.stats ? AF.fmtS(ib.stats.moy - ia.stats.moy, ia.unite === "j/an" ? 1 : 0) + " " + (ia.unite === "j/an" ? "j/an" : ia.unite) : "—";
      return "<tr><th scope='row'>" + ia.titre + "<br><small class='muted'>" + ia.sous + "</small></th><td>" + cellule(ia) + "</td><td>" + cellule(ib) + '</td><td class="num"><b>' + ecart + "</b></td></tr>";
    }).join("");
    const diffs = Object.keys(AF.INDICATEURS).map(c => {
      const ia = ea.indicateurs[c], ib = eb.indicateurs[c];
      if (!ia.stats || !ib.stats) return null;
      const d = ib.stats.moy - ia.stats.moy, seuil = ia.unite === "mm" ? 10 : ia.unite === "%" ? 2 : 0.3;
      if (Math.abs(d) < seuil) return ia.titre.toLowerCase() + " comparable";
      return ia.titre.toLowerCase() + " " + AF.fmtS(d, ia.unite === "j/an" ? 1 : 0) + " " + (ia.unite === "j/an" ? "jours/an" : ia.unite);
    }).filter(Boolean);
    const resume = AF.cap(A.culture.article) + " à " + A.commune.nom + " (" + AF.periodeLibelle(ea.periode) + ") : " + AF.LIBELLE_VERDICT[ea.verdict].toLowerCase() + ". " +
      AF.cap(B.culture.article) + " à " + B.commune.nom + " (" + AF.periodeLibelle(eb.periode) + ") : " + AF.LIBELLE_VERDICT[eb.verdict].toLowerCase() + "." +
      (diffs.length ? " De A à B : " + AF.liste(diffs) + "." : "");
    const meme = etat.a.commune === etat.b.commune && etat.a.culture === etat.b.culture && ea.periode.debut === eb.periode.debut;
    return '<article class="card fade"><h3>Résultat de la comparaison</h3><div class="table-scroll" tabindex="0" role="region" aria-label="Comparaison des projections"><table class="cmp"><thead><tr><th></th><th>A · ' + nom(A, ea) + "</th><th>B · " + nom(B, eb) +
      '</th><th class="num">Écart B − A</th></tr></thead><tbody><tr><th scope="row">Verdict</th><td><span class="badge v-' + ea.verdict + '">' + AF.LIBELLE_VERDICT[ea.verdict] + '</span></td><td><span class="badge v-' + eb.verdict + '">' + AF.LIBELLE_VERDICT[eb.verdict] + '</span></td><td class="num">—</td></tr>' +
      lignes + "</tbody></table></div><p class=\"explain\">" + AF.esc(resume) + (meme ? " <span class='muted'>Les deux projections sont identiques : changez un critère pour voir une différence.</span>" : "") + "</p></article>";
  }

  maj();
})();