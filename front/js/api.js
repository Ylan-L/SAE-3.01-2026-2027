/* api.js — couche données d'AgriFutur
 *
 * Tout ce que le site affiche vient de la base (schéma en étoile : fact_indicateur + dimensions).
 * Ce fichier :
 *   1. lit l'API (/api/communes, /api/cultures, /api/indicateurs, repli sur /api/gel) ;
 *   2. agrège les faits par période et par modèle (moyenne + fourchette entre modèles) ;
 *   3. calcule le verdict et la confiance à partir des valeurs réelles ;
 *   4. fabrique les phrases affichées (elles changent avec la commune et la culture) ;
 *   5. gère le choix courant (URL + mémoire du navigateur) et les favoris.
 */
(function (global) {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Réglages du verdict (conventions d'équipe, voir Décisions_data.md, décision n°3) */
  /* ------------------------------------------------------------------ */
  const INDICATEURS = {
    gel:      { champ: "jours_gel",              titre: "Gel",       sous: "risque pour les bourgeons", unite: "j/an", dur: true,  sens: "bas",  seuils: [1, 4] },
    chaleur:  { champ: "jours_stress_thermique", titre: "Chaleur",   sous: "stress thermique",          unite: "j/an", dur: false, sens: "bas",  seuils: [5, 15] },
    eau:      { champ: "bilan_hydrique_mm",      titre: "Eau",       sous: "bilan hydrique",            unite: "mm",   dur: false, sens: "haut", seuils: [-100, -250] },
    maturite: { champ: "maturite_atteinte_pct",  titre: "Maturité",  sous: "cycle de culture",          unite: "%",    dur: true,  sens: "haut", seuils: [100, 85] },
  };
  const AUTRES_CHAMPS = ["gdd_saison_cj", "jours_t_optimale", "pluie_saison_mm"];
  const TOUS_CHAMPS = Object.values(INDICATEURS).map(i => i.champ).concat(AUTRES_CHAMPS);

  const LIBELLE_VERDICT = { viable: "Viable", risque: "À risque", non_viable: "Non viable", inconnu: "Indéterminé" };
  const LIBELLE_STATUT = { ok: "Favorable", attention: "À surveiller", risque: "À risque" };

  /* Repères cartographiques des 16 communes de référence (communes-reference.csv, dim_commune) */
  const META_COMMUNES = {
    "59350": { x: 273.9, y: 71.5,  dx: 10,  dy: -9,  a: "start", zone: "océanique dégradé", note: "Flandre - betterave et blé", alt: 25,   lat: 50.63, lon: 3.06 },
    "29019": { x: 51.0,  y: 167.5, dx: 10,  dy: -9,  a: "start", zone: "océanique",         note: "Littoral ouest - polyculture élevage", alt: 50, lat: 48.39, lon: -4.49 },
    "35238": { x: 133.9, y: 179.6, dx: 10,  dy: -9,  a: "start", zone: "océanique",         note: "Bretagne - polyculture élevage", alt: 30, lat: 48.11, lon: -1.68 },
    "51454": { x: 302.6, y: 130.2, dx: 12,  dy: -9,  a: "start", zone: "océanique dégradé", note: "Champagne - vigne", alt: 85, lat: 49.26, lon: 4.03 },
    "75056": { x: 253.0, y: 147.8, dx: -11, dy: 4,   a: "end",   zone: "océanique dégradé", note: "Bassin parisien - îlot de chaleur urbain", alt: 35, lat: 48.85, lon: 2.35 },
    "45234": { x: 239.7, y: 188.6, dx: -11, dy: 4,   a: "end",   zone: "océanique dégradé", note: "Beauce - grandes cultures céréalières", alt: 100, lat: 47.90, lon: 1.90 },
    "67482": { x: 412.4, y: 159.4, dx: 10,  dy: 4,   a: "start", zone: "semi-continental",  note: "Plaine d'Alsace - maïs", alt: 140, lat: 48.58, lon: 7.75 },
    "54395": { x: 366.1, y: 154.7, dx: -10, dy: -9,  a: "end",   zone: "semi-continental",  note: "Lorraine - polyculture", alt: 210, lat: 48.69, lon: 6.18 },
    "21231": { x: 332.4, y: 213.5, dx: 10,  dy: 4,   a: "start", zone: "semi-continental",  note: "Bourgogne - vigne", alt: 245, lat: 47.32, lon: 5.04 },
    "63113": { x: 274.5, y: 279.5, dx: -11, dy: 4,   a: "end",   zone: "semi-continental",  note: "Limagne - céréales", alt: 330, lat: 45.78, lon: 3.08 },
    "69123": { x: 326.5, y: 280.4, dx: 10,  dy: 4,   a: "start", zone: "semi-continental",  note: "Vallée du Rhône", alt: 170, lat: 45.76, lon: 4.84 },
    "33063": { x: 166.4, y: 319.8, dx: -11, dy: 4,   a: "end",   zone: "océanique aquitain", note: "Sud-Ouest - vigne et maïs", alt: 10, lat: 44.84, lon: -0.58 },
    "31555": { x: 226.1, y: 373.0, dx: -11, dy: 4,   a: "end",   zone: "océanique aquitain", note: "Sud-Ouest - céréales tournesol maïs", alt: 150, lat: 43.60, lon: 1.44 },
    "84007": { x: 325.6, y: 358.0, dx: 11,  dy: -4,  a: "start", zone: "méditerranéen",     note: "Vallée du Rhône - vergers vigne maraîchage", alt: 25, lat: 43.95, lon: 4.81 },
    "34172": { x: 298.1, y: 372.6, dx: 10, dy: 20,  a: "start",   zone: "méditerranéen",     note: "Languedoc - vigne", alt: 30, lat: 43.61, lon: 3.88 },
    "05023": { x: 379.6, y: 317.3, dx: 11,  dy: -4,  a: "start", zone: "montagnard",        note: "Alpes - alpages - ville la plus haute de France", alt: 1326, lat: 44.90, lon: 6.64 },
  };

  /* Articles et pictogrammes : les noms viennent de la base, la grammaire est ajoutée ici */
  const CULTURES_LANGUE = [
    ["ble",       "le blé tendre d’hiver", "Blé tendre",  "🌾"],
    ["orge",      "l’orge d’hiver",        "Orge",        "🌾"],
    ["colza",     "le colza d’hiver",      "Colza",       "🌼"],
    ["mais",      "le maïs grain",         "Maïs",        "🌽"],
    ["tournesol", "le tournesol",          "Tournesol",   "🌻"],
    ["soja",      "le soja",               "Soja",        "🌱"],
    ["betterave", "la betterave sucrière", "Betterave",   "🌿"],
    ["pomme",     "la pomme de terre",     "Pomme de terre", "🥔"],
    ["vigne",     "la vigne",              "Vigne",       "🍇"],
    ["olivier",   "l’olivier",             "Olivier",     "🫒"],
  ];

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                        */
  /* ------------------------------------------------------------------ */
  const sansAccent = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const num = v => (v === null || v === undefined || v === "" || isNaN(Number(v))) ? null : Number(v);
  const code5 = c => String(c == null ? "" : c).padStart(5, "0");

  function fmt(v, d = 1) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    return Number(v).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/ /g, " ").replace("-", "−");
  }
  function fmtS(v, d = 1) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    const r = Math.sign(v) * Math.round(Math.abs(v) * 10 ** d) / 10 ** d;
    return (r > 0 ? "+" : r < 0 ? "−" : "") + fmt(Math.abs(r), d);
  }
  const periodeLibelle = p => p ? p.libelle.replace("-", "–") : "";
  function liste(items) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " et " + items[items.length - 1];
  }
  function pluriel(n, un, plu) { return Math.abs(n) >= 2 ? plu : un; }

  function infosCulture(nom) {
    const k = sansAccent(nom);
    const f = CULTURES_LANGUE.find(c => k.startsWith(c[0]));
    return f
      ? { article: f[1], court: f[2], emoji: f[3] }
      : { article: "la culture « " + nom + " »", court: nom, emoji: "🌱" };
  }

  /* ------------------------------------------------------------------ */
  /* Accès API                                                          */
  /* ------------------------------------------------------------------ */
  async function getJSON(url) {
    const controle = new AbortController();
    const minuterie = setTimeout(() => controle.abort(), 10000);
    try {
      const r = await fetch(url, { signal: controle.signal, headers: { Accept: "application/json" } });
      const json = (r.headers.get("content-type") || "").includes("json");
      const data = json ? await r.json() : null;
      if (!r.ok) {
        const err = new Error(data?.erreur || "Service indisponible (" + r.status + ").");
        err.status = r.status;
        err.html = !json;
        throw err;
      }
      if (!data || typeof data !== "object") throw new Error("Réponse inattendue du service.");
      return data;
    } catch (e) {
      if (controle.signal.aborted) throw new Error("Le délai de 10 secondes est dépassé. Réessayez.");
      if (e instanceof SyntaxError) throw new Error("Réponse illisible du service.");
      if (e instanceof TypeError) throw new Error("Le service est injoignable pour l’instant.");
      throw e;
    } finally {
      clearTimeout(minuterie);
    }
  }

  let _listes = null;
  async function listes() {
    if (_listes) return _listes;
    const [communes, cultures] = await Promise.all([getJSON("/api/communes"), getJSON("/api/cultures")]);
    if (!Array.isArray(communes) || !communes.length || !Array.isArray(cultures) || !cultures.length)
      throw new Error("Les listes des communes et des cultures sont indisponibles.");
    _listes = {
      communes: communes.map(c => ({ code: code5(c.code_insee), nom: c.nom }))
                        .sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
      cultures: cultures.map(k => ({ id: Number(k.id_culture), nom: k.nom, ...infosCulture(k.nom) }))
                        .sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
    };
    return _listes;
  }

  /* ------------------------------------------------------------------ */
  /* Normalisation et agrégation                                        */
  /* ------------------------------------------------------------------ */
  function bornes(libelle) {
    const m = /(\d{4})\D+(\d{4})/.exec(libelle || "");
    return m ? [Number(m[1]), Number(m[2])] : [null, null];
  }

  function normaliserLigne(l) {
    if (!l || typeof l.horizon !== "string" || typeof l.modele !== "string" ||
        !TOUS_CHAMPS.some(champ => Object.hasOwn(l, champ))) {
      throw new Error("Indicateurs incomplets. Réessayez plus tard.");
    }
    const [d, f] = bornes(l.horizon);
    const debut = num(l.annee_debut) ?? d, fin = num(l.annee_fin) ?? f;
    const o = {
      debut, fin,
      libelle: l.horizon || (debut + "-" + fin),
      modele: l.modele || "—",
      nb: num(l.nb_annees_calculees) || 0,
    };
    TOUS_CHAMPS.forEach(c => { o[c] = num(l[c]); });
    return o;
  }

  function stats(valeurs) {
    const v = Object.values(valeurs).filter(x => x !== null);
    if (!v.length) return null;
    // Les faits MariaDB ont une décimale. Addition en dixièmes avant la moyenne.
    return { moy: v.reduce((a, b) => a + Math.round(b * 10), 0) / (10 * v.length), min: Math.min(...v), max: Math.max(...v), n: v.length, valeurs };
  }

  function construire(commune, culture, lignesBrutes, source) {
    const lignes = lignesBrutes.map(normaliserLigne).filter(l => l.debut !== null);
    const modeles = [...new Set(lignes.map(l => l.modele))].sort();
    const parDebut = new Map();
    lignes.forEach(l => { if (!parDebut.has(l.debut)) parDebut.set(l.debut, []); parDebut.get(l.debut).push(l); });

    const periodes = [...parDebut.entries()].sort((a, b) => a[0] - b[0]).map(([debut, ls]) => {
      const ind = {};
      TOUS_CHAMPS.forEach(champ => {
        const vals = {};
        ls.forEach(l => { vals[l.modele] = l[champ]; });
        ind[champ] = stats(vals);
      });
      return { debut, fin: ls[0].fin, libelle: ls[0].libelle, nbAnnees: Math.min(...ls.map(l => l.nb || 0)),
               modeles: ls.map(l => l.modele), ind };
    });

    const proj = periodes.filter(p => p.fin > 2020 || p.debut > 2020);
    const ref = periodes.find(p => p.libelle === "1991-2020") || periodes[0] || null;
    const horizons = (proj.length ? proj : periodes.filter(p => p !== ref));
    const defaut = horizons.find(p => p.libelle === "2021-2050") || horizons[horizons.length - 1] || null;

    return { commune, culture, source, lignes, modeles, periodes, ref, horizons, defaut };
  }

  const _cache = new Map();
  const _prive = { sansIndicateurs: false };

  async function projection(codeCommune, idCulture) {
    const code = code5(codeCommune), id = Number(idCulture);
    const cle = code + ":" + id;
    if (_cache.has(cle)) return _cache.get(cle);
    const p = (async () => {
      // 404 renvoyé en JSON par le serveur = « pas de données pour cette combinaison » : ce n'est pas une panne.
      const ouVide = async url => {
        try { return await getJSON(url); }
        catch (e) { if (e.status === 404 && !e.html) return []; throw e; }
      };
      if (!_prive.sansIndicateurs) {
        try {
          const d = await ouVide("/api/indicateurs?commune=" + encodeURIComponent(code) + "&culture=" + encodeURIComponent(id));
          const lignes = Array.isArray(d) ? d : d.lignes;
          if (!Array.isArray(lignes)) throw new Error("Indicateurs illisibles.");
          const commune = Array.isArray(d) ? {} : (d.commune || {});
          const culture = Array.isArray(d) ? {} : (d.culture || {});
          return finaliser(code, id, commune, culture, lignes, "indicateurs", d);
        } catch (e) {
          // route absente (404 HTML, 405) : on se rabat sur /api/gel
          if (!(e.status === 404 && e.html) && e.status !== 405) throw e;
          _prive.sansIndicateurs = true;
        }
      }
      const lignes = await ouVide("/api/gel?commune=" + encodeURIComponent(code) + "&culture=" + encodeURIComponent(id));
      return finaliser(code, id, {}, {}, Array.isArray(lignes) ? lignes : [], "gel", lignes);
    })();
    _cache.set(cle, p);
    p.catch(() => _cache.delete(cle));
    return p;
  }

  async function finaliser(code, id, communeApi, cultureApi, lignes, source, brut) {
    const l = await listes().catch(() => null);
    const cEntree = l && l.communes.find(c => c.code === code);
    const kEntree = l && l.cultures.find(k => k.id === id);
    const premiere = lignes[0] || {};
    const nomCommune = communeApi.nom_commune || communeApi.nom || premiere.nom_commune || (cEntree && cEntree.nom) || code;
    const nomCulture = cultureApi.nom || premiere.culture || (kEntree && kEntree.nom) || ("Culture " + id);
    const m = META_COMMUNES[code] || {};
    const commune = {
      code, nom: nomCommune,
      zone: communeApi.zone_climatique || m.zone || null,
      note: communeApi.remarque_agricole || m.note || null,
      alt: num(communeApi.altitude_moy) ?? m.alt ?? null,
      lat: num(communeApi.latitude) ?? m.lat ?? null,
      lon: num(communeApi.longitude) ?? m.lon ?? null,
      dept: communeApi.nom_dept || null, region: communeApi.nom_region || null,
    };
    const culture = { id, nom: nomCulture, ...infosCulture(nomCulture),
      seuilGel: num(cultureApi.seuil_gel_c), seuilChaleur: num(cultureApi.seuil_stress_thermique_c),
      besoinEau: num(cultureApi.besoin_eau_mm), gddMaturite: num(cultureApi.gdd_maturite_cj) };
    return construire(commune, culture, lignes, source);
  }

  // Cache limité à la page. Une panne ne bloque pas la tentative suivante.
  const cartes = new Map();
  function projectionsCarte(id) {
    if (!cartes.has(id)) {
      const lecture = chargerCarte(id);
      cartes.set(id, lecture);
      lecture.catch(() => cartes.delete(id));
    }
    return cartes.get(id);
  }

  async function chargerCarte(id) {
    const l = await listes();
    let lignes;
    try {
      lignes = await getJSON("/api/carte?culture=" + encodeURIComponent(id));
    } catch (e) {
      if (e.status !== 404 || e.html) throw e;
      lignes = [];
    }
    if (!Array.isArray(lignes)) throw new Error("Données de carte illisibles.");
    return Promise.all(l.communes.map(async commune => ({
      commune,
      proj: await finaliser(commune.code, id, {}, {},
        lignes.filter(x => x.code_insee === commune.code), "indicateurs")
    })));
  }

  async function culturesAvecDonnees(codeCommune) {
    const l = await listes();
    const res = await Promise.allSettled(l.cultures.map(k => projection(codeCommune, k.id)));
    return l.cultures.filter((k, i) => res[i].status === "fulfilled" && res[i].value.periodes.length);
  }

  /* ------------------------------------------------------------------ */
  /* Évaluation : statut par indicateur, verdict global, tendance, confiance */
  /* ------------------------------------------------------------------ */
  function statutIndicateur(cle, valeur) {
    if (valeur === null || valeur === undefined) return null;
    const d = INDICATEURS[cle], [s1, s2] = d.seuils;
    if (d.sens === "bas") return valeur <= s1 ? "ok" : valeur <= s2 ? "attention" : "risque";
    return valeur >= s1 ? "ok" : valeur >= s2 ? "attention" : "risque";
  }

  function evaluer(proj, periode) {
    const res = { periode, indicateurs: {}, verdict: "inconnu", partiel: false, motifs: [] };
    if (!proj || !periode) return res;
    let manquants = 0, durRisque = 0, durAttention = 0, douxRisque = 0, douxAttention = 0;
    Object.keys(INDICATEURS).forEach(cle => {
      const d = INDICATEURS[cle], s = periode.ind[d.champ];
      const statut = s ? statutIndicateur(cle, s.moy) : null;
      const refS = proj.ref && proj.ref !== periode ? proj.ref.ind[d.champ] : null;
      res.indicateurs[cle] = { cle, ...d, stats: s, statut, ref: refS, tendance: tendance(cle, periode, proj.ref) };
      if (!s) { manquants++; return; }
      if (d.dur) { if (statut === "risque") durRisque++; if (statut === "attention") durAttention++; }
      else { if (statut === "risque") douxRisque++; if (statut === "attention") douxAttention++; }
      if (statut !== "ok") res.motifs.push(cle);
    });
    // Maturité non définie pour les cultures pérennes (olivier) : ce n'est pas un manque de données.
    if (!periode.ind.maturite_atteinte_pct && proj.culture && /olivier/.test(sansAccent(proj.culture.nom))) manquants = Math.max(0, manquants - 1);
    res.partiel = manquants > 0;
    const dispo = Object.values(res.indicateurs).filter(i => i.stats).length;
    if (!dispo) return res;
    if (durRisque) res.verdict = "non_viable";
    else if (durAttention || douxRisque || douxAttention >= 2) res.verdict = "risque";
    else res.verdict = "viable";
    return res;
  }

  function tendance(cle, periode, ref) {
    const d = INDICATEURS[cle];
    if (!ref || ref === periode) return null;
    const a = periode.ind[d.champ], b = ref.ind[d.champ];
    if (!a || !b) return null;
    const ecarts = Object.keys(a.valeurs).filter(m => a.valeurs[m] !== null && b.valeurs[m] !== null).map(m => a.valeurs[m] - b.valeurs[m]);
    if (!ecarts.length) return null;
    const min = Math.min(...ecarts), max = Math.max(...ecarts), moy = ecarts.reduce((x, y) => x + y, 0) / ecarts.length;
    const eps = d.unite === "mm" ? 10 : d.unite === "%" ? 2 : 0.3;
    let sens;
    if (Math.abs(moy) < eps && Math.abs(min) < eps * 2 && Math.abs(max) < eps * 2) sens = "stable";
    else if (min < 0 && max > 0) sens = "incertain";
    else sens = moy > 0 ? "hausse" : "baisse";
    return { min, max, moy, sens, nModeles: ecarts.length };
  }

  function confiance(proj, periode) {
    const nm = periode ? periode.modeles.length : 0;
    const na = periode ? periode.nbAnnees : 0;
    const pts = (nm >= 3 ? 3 : nm === 2 ? 2 : nm === 1 ? 1 : 0) + (na >= 20 ? 2 : na >= 10 ? 1 : 0);
    const desaccord = !!periode && Object.keys(INDICATEURS).some(cle => {
      const s = periode.ind[INDICATEURS[cle].champ];
      if (!s) return false;
      const statuts = Object.values(s.valeurs).filter(v => v !== null).map(v => statutIndicateur(cle, v));
      return new Set(statuts).size > 1;
    });
    const barres = Math.max(1, Math.min(desaccord ? 3 : 5, pts));
    return { barres, desaccord, niveau: barres >= 4 ? "Bonne" : barres === 3 ? "Modérée" : "Faible", nModeles: nm, nAnnees: na };
  }

  /* ------------------------------------------------------------------ */
  /* Phrases dynamiques                                                 */
  /* ------------------------------------------------------------------ */
  function texteMotif(cle, s, proj) {
    const v = s.stats.moy;
    switch (cle) {
      case "gel":      return fmt(v) + " " + pluriel(v, "jour", "jours") + " de gel par an";
      case "chaleur":  return fmt(v) + " " + pluriel(v, "jour", "jours") + " de stress thermique par an";
      case "eau":      return "un bilan hydrique de " + fmt(v, 0) + " mm sur la saison";
      case "maturite": return "seulement " + fmt(v, 0) + " % du cycle de maturité atteint";
    }
    return "";
  }

  function phraseVerdict(proj, ev) {
    if (!ev || ev.verdict === "inconnu") return "Aucun indicateur n’est encore calculé pour cette combinaison.";
    const art = proj.culture.article, C = proj.commune.nom, P = periodeLibelle(ev.periode);
    const motifs = ev.motifs.map(c => texteMotif(c, ev.indicateurs[c], proj));
    const Art = cap(art);
    if (ev.verdict === "viable")
      return Art + " reste possible à " + C + " sur " + P + " : aucun indicateur ne dépasse son seuil d’alerte" +
             (motifs.length ? ", avec un point de vigilance (" + liste(motifs) + ")." : ".");
    if (ev.verdict === "risque")
      return Art + " reste possible à " + C + " sur " + P + ", mais avec des points de vigilance : " + liste(motifs) + ".";
    return "Sur " + P + ", " + art + " à " + C + " franchit un seuil critique : " + liste(motifs) + ".";
  }

  function phraseTendance(proj, cle, ev) {
    const i = ev.indicateurs[cle];
    if (!i || !i.stats) return "Cet indicateur n’est pas encore calculé pour cette combinaison.";
    const t = i.tendance, ref = proj.ref, C = proj.commune.nom;
    const val = valeurTexte(cle, i.stats.moy);
    if (!t) return "Valeur projetée sur " + periodeLibelle(ev.periode) + " : " + val + ".";
    const avant = valeurTexte(cle, i.ref ? i.ref.moy : null);
    const quand = periodeLibelle(ev.periode) + " contre " + avant + " sur " + periodeLibelle(ref);
    const ou = " à " + C;
    switch (cle) {
      case "gel":
        return t.sens === "baisse" ? "Le gel recule" + ou + " : " + val + " sur " + quand + "."
             : t.sens === "hausse" ? "Le gel progresse" + ou + " : " + val + " sur " + quand + "."
             : t.sens === "stable" ? "Le gel reste stable" + ou + " : " + val + " sur " + quand + "."
             : "L’évolution du gel" + ou + " est incertaine : " + val + " sur " + quand + ", les modèles divergent.";
      case "chaleur":
        return t.sens === "hausse" ? "Les journées de stress thermique augmentent" + ou + " : " + val + " sur " + quand + "."
             : t.sens === "baisse" ? "Les journées de stress thermique diminuent" + ou + " : " + val + " sur " + quand + "."
             : t.sens === "stable" ? "Le stress thermique reste stable" + ou + " : " + val + " sur " + quand + "."
             : "L’évolution du stress thermique" + ou + " est incertaine : " + val + " sur " + quand + ".";
      case "eau":
        return t.sens === "baisse" ? "Le déficit en eau se creuse" + ou + " : bilan de " + val + " sur " + quand + "."
             : t.sens === "hausse" ? "Le déficit en eau se réduit" + ou + " : bilan de " + val + " sur " + quand + "."
             : t.sens === "stable" ? "Le bilan hydrique reste stable" + ou + " : " + val + " sur " + quand + "."
             : "L’évolution du bilan hydrique" + ou + " est incertaine : " + val + " sur " + quand + ".";
      case "maturite":
        return t.sens === "hausse" ? "La chaleur accumulée progresse" + ou + " : " + val + " du cycle atteint sur " + quand + "."
             : t.sens === "baisse" ? "La chaleur accumulée recule" + ou + " : " + val + " du cycle atteint sur " + quand + "."
             : t.sens === "stable" ? "La maturité reste comparable" + ou + " : " + val + " du cycle atteint sur " + quand + "."
             : "L’évolution de la maturité" + ou + " est incertaine : " + val + " sur " + quand + ".";
    }
    return "";
  }

  function valeurTexte(cle, v) {
    if (v === null || v === undefined) return "—";
    const d = INDICATEURS[cle];
    if (d.unite === "mm") return fmt(v, 0) + " mm";
    if (d.unite === "%") return fmt(v, 0) + " %";
    return fmt(v) + " j/an";
  }
  function fourchetteTexte(cle, t) {
    if (!t) return "";
    const d = INDICATEURS[cle], dec = d.unite === "j/an" ? 1 : 0, u = d.unite === "j/an" ? " j/an" : " " + d.unite;
    if (t.nModeles > 1 && Math.abs(t.max - t.min) > 1e-9) return "entre " + fmtS(t.min, dec) + " et " + fmtS(t.max, dec) + u;
    return fmtS(t.moy, dec) + u;
  }

  /* ------------------------------------------------------------------ */
  /* Choix courant (URL > mémoire du navigateur > défaut) et favoris     */
  /* ------------------------------------------------------------------ */
  const stockage = {
    lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch { return false; } },
  };

  const memoireActive = () => stockage.lire("af_memoire") === true;
  function reglerMemoire(active) {
    if (active) return stockage.ecrire("af_memoire", true);
    try {
      localStorage.removeItem("af_memoire");
      localStorage.removeItem("af_choix");
      return true;
    } catch { return false; }
  }

  async function choixInitial() {
    const l = await listes();
    const q = new URLSearchParams(location.search);
    const m = (memoireActive() && stockage.lire("af_choix")) || {};
    let commune = code5(q.get("commune") || m.commune || "51454");
    if (!l.communes.some(c => c.code === commune)) commune = (l.communes.find(c => c.code === "51454") || l.communes[0]).code;
    let culture = Number(q.get("culture") || m.culture || 0);
    if (!l.cultures.some(k => k.id === culture)) {
      const v = l.cultures.find(k => /vigne/.test(sansAccent(k.nom)));
      culture = (v || l.cultures[0]).id;
    }
    const h = q.get("h") ? Number(q.get("h")) : (m.h || null);
    return { commune, culture, h };
  }
  function memoriserChoix(c) {
    if (memoireActive() && !stockage.ecrire("af_choix", c)) signalerStockage();
    const q = new URLSearchParams(location.search);
    q.set("commune", c.commune); q.set("culture", c.culture);
    if (c.h) q.set("h", c.h); else q.delete("h");
    try { history.replaceState(null, "", location.pathname + "?" + q.toString() + location.hash); } catch (e) { /* ignore */ }
  }
  const lien = (page, c, extra) => {
    const q = new URLSearchParams({ commune: c.commune, culture: c.culture });
    if (c.h) q.set("h", c.h);
    return page + "?" + q.toString() + (extra || "");
  };

  function signalerStockage() {
    const message = document.getElementById("stockage-erreur");
    if (message) message.textContent = "Enregistrement impossible. Vérifiez le stockage du navigateur.";
  }

  const favoris = {
    liste() { const l = stockage.lire("af_favoris"); return Array.isArray(l) ? l.filter(x => x && typeof x === "object" && x.commune && x.culture) : []; },
    cle: f => f.commune + ":" + f.culture,
    contient(c) { return this.liste().some(f => this.cle(f) === this.cle(c)); },
    basculer(c) {
      const l = this.liste(), k = this.cle(c), i = l.findIndex(f => this.cle(f) === k);
      if (i >= 0) l.splice(i, 1); else l.push({ commune: c.commune, culture: c.culture, h: c.h || null, nom: c.nom || "", cult: c.cult || "" });
      if (!stockage.ecrire("af_favoris", l)) { signalerStockage(); return null; }
      document.dispatchEvent(new CustomEvent("af:favoris"));
      return i < 0;
    },
    retirer(c) { if (this.contient(c)) this.basculer(c); },
  };

  /* ------------------------------------------------------------------ */
  /* Graphique des périodes (SVG, sans dépendance)                          */
  /* ------------------------------------------------------------------ */
  function echelle(min, max) {
    if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
    if (min === 0 && max === 0) max = 1;
    if (min === max) { const p = Math.abs(min) * 0.1 || 1; min -= p; max += p; }
    const brut = (max - min) / 4, pow = Math.pow(10, Math.floor(Math.log10(brut)));
    const pas = [1, 2, 2.5, 5, 10].map(m => m * pow).find(p => p >= brut);
    const lo = Math.floor(min / pas) * pas, hi = Math.ceil(max / pas) * pas, ticks = [];
    for (let v = lo; v <= hi + pas / 2; v += pas) ticks.push(Math.round(v * 1e6) / 1e6);
    return { lo, hi, ticks, pas };
  }

  // La largeur est mesurée en pixels CSS pour que les textes restent lisibles sur mobile.
  function graphique(periodes, champ, opts) {
    const { largeur, barres, series, valeur } = opts;
    const compact = largeur < 610;
    const W = Math.max(largeur, periodes.length * 100 + 50);
    const H = compact ? 236 : 282;
    const stats = periodes.map(p => p.ind[champ]);
    const valeurs = stats.filter(Boolean).flatMap(s => Object.values(s.valeurs).filter(Number.isFinite));
    if (!valeurs.length) return "";
    // Même échelle si on masque un modèle. Les barres partent toujours de zéro.
    if (barres) valeurs.push(0);
    const e = echelle(Math.min(...valeurs), Math.max(...valeurs));
    const precision = [0, 1, 2, 3].find(d => Math.abs(e.pas * 10**d - Math.round(e.pas * 10**d)) < 1e-6);
    const graduations = e.ticks.map(t => fmt(t, precision ?? 4));
    const L = 14 + Math.max(...graduations.map(t => t.length)) * 7.6, R = W - 4;
    const n = periodes.length;
    const cote = !compact && !barres && n === 2;
    const T = cote ? 20 : 37, B = H - (barres && e.lo < 0 ? 72 : 54);
    const marge = barres ? (R-L)/(2*n) : compact ? 43 : Math.min(115, (R-L)*0.18);
    const x = i => n === 1 ? (L+R)/2 : L + marge + i*(R-L-2*marge)/(n-1);
    const y = v => B - (v-e.lo) * (B-T)/(e.hi-e.lo);
    const visibles = series.filter(m => m.visible);
    const ligne = (a,b,c,d,classe) =>
      `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="${classe}"/>`;
    let svg = `<svg class="evo-plot" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${esc(opts.ariaLabel)}">`;
    e.ticks.forEach((v, i) => {
      svg += ligne(L,y(v),R,y(v),v === 0 ? "g-zero" : "g-grid");
      svg += `<text class="g-axis" x="${L-10}" y="${y(v)+4}" text-anchor="end">${graduations[i]}</text>`;
    });
    // Chaque paire de points est indépendante. On ne relie pas deux valeurs à travers un manque.
    if (!barres) {
      stats.forEach((s,i) => { svg += ligne(x(i),T,x(i),B,"g-guide"); });
      for (let i=1; i<n; i++) {
        const a = stats[i-1], b = stats[i];
        if (!a || !b) continue;
        const gauche = x(i-1), droite = x(i);
        if (visibles.length === series.length && a.n > 1 && b.n > 1) {
          // Si deux tracés se croisent, la bande doit se refermer à leur intersection.
          const inverse = series.length === 2 && series.some(m =>
            (a.valeurs[m.nom]-a.moy)*(b.valeurs[m.nom]-b.moy) < 0);
          const bord = inverse ? [b.min, b.max] : [b.max, b.min];
          svg += `<polygon class="g-band" points="${gauche},${y(a.min)} ${gauche},${y(a.max)} ${droite},${y(bord[0])} ${droite},${y(bord[1])}"/>`;
        }
        visibles.forEach(m => {
          const v = a.valeurs[m.nom], w = b.valeurs[m.nom];
          if (Number.isFinite(v) && Number.isFinite(w))
            svg += ligne(gauche,y(v),droite,y(w),"g-model "+m.classe);
        });
        svg += ligne(gauche,y(a.moy),droite,y(b.moy),"g-mean");
      }
    }

    stats.forEach((s,i) => {
      const centre = x(i);
      const periode = esc(periodeLibelle(periodes[i]));
      if (s) {
        const mesures = visibles.filter(m => Number.isFinite(s.valeurs[m.nom]))
          .map(m => ({ v:s.valeurs[m.nom], classe:m.classe }));
        let ancre = centre;
        // Seuls les repères et la date sont interactifs, jamais une moitié du graphique.
        svg += `<g class="g-marks" data-period="${i}" role="button" tabindex="0"
          aria-pressed="false" aria-label="${esc(opts.description(i))}">`;
        if (barres) {
          const groupe = mesures.slice();
          const milieu = Math.floor(groupe.length/2);
          groupe.splice(milieu, 0, {v:s.moy, classe:"g-avg"});
          const pas = Math.min(56,(R-L)*0.78/n/groupe.length);
          ancre = centre + pas*(milieu-(groupe.length-1)/2);
          groupe.forEach(({v,classe}, j) => {
            const cx = centre + pas*(j-(groupe.length-1)/2);
            if (v === 0) {
              svg += `<circle class="g-bar ${classe}" cx="${cx}" cy="${y(0)}" r="3"/>`;
              return;
            }
            svg += `<rect class="g-bar ${classe}" x="${cx-pas*0.42}" y="${Math.min(y(v),y(0))}" width="${pas*0.84}" height="${Math.abs(y(v)-y(0))}" rx="4"/>`;
          });
        } else {
          mesures.forEach(({v,classe}) => {
            svg += `<circle class="g-model-dot ${classe}" cx="${centre}" cy="${y(v)}" r="4"/>`;
          });
          svg += `<circle class="g-ring" cx="${centre}" cy="${y(s.moy)}" r="14"/>
                  <circle class="g-dot" cx="${centre}" cy="${y(s.moy)}" r="6"/>
                  <circle fill="transparent" cx="${centre}" cy="${y(s.moy)}" r="22"/>`;
        }

        // Les étiquettes sont déportées hors des lignes et de l’axe des ordonnées.
        const texte = valeur(s.moy), largeurTexte = 18 + texte.length*8.6;
        const px = cote ? centre + (i ? 1 : -1)*(largeurTexte/2+14)
          : Math.max(L+largeurTexte/2, Math.min(ancre, R-largeurTexte/2));
        const groupe = [s.moy, ...mesures.map(m => m.v)];
        // Sur un petit écran, tenir compte des pentes sous toute la largeur du libellé.
        let sommet = y(Math.max(...groupe));
        if (!barres && !cote) {
          for (const j of [i-1, i+1]) {
            if (!stats[j]) continue;
            const part = (largeurTexte/2 + Math.abs(px-centre)) / Math.abs(x(j)-centre);
            const voisin = y(stats[j].max);
            sommet = Math.min(sommet, sommet + part * (voisin - sommet));
          }
        }
        const py = cote ? y(s.moy) : barres && s.moy < 0 ? y(Math.min(...groupe))+18 : sommet-21;
        svg += `<rect x="${px-largeurTexte/2}" y="${py-13}" width="${largeurTexte}" height="26" rx="7" class="g-label"/>
                <text x="${px}" y="${py+5}" class="g-value" text-anchor="middle">${esc(texte)}</text>
                <rect class="g-date" x="${centre-46}" y="${H-40}" width="92" height="38" rx="9"/>
                <text x="${centre}" y="${H-16}" text-anchor="middle" class="g-period">${periode}</text></g>`;
      } else {
        svg += `<text x="${centre}" y="${H-16}" text-anchor="middle" class="g-period">${periode}</text>`;
      }
    });
    return svg + "</svg>";
  }

  /* ------------------------------------------------------------------ */
  global.AF = {
    INDICATEURS, LIBELLE_VERDICT, LIBELLE_STATUT, META_COMMUNES,
    esc, cap, fmt, fmtS, periodeLibelle, liste, code5, num,
    listes, projection, projectionsCarte, culturesAvecDonnees, evaluer, confiance, statutIndicateur,
    phraseVerdict, phraseTendance, valeurTexte, fourchetteTexte,
    choixInitial, memoriserChoix, memoireActive, reglerMemoire, lien, favoris, graphique, infosCulture,
    iconeVerdict(v) {
      return v === "viable" ? '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>'
        : v === "risque" ? '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/></svg>'
        : v === "non_viable" ? '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>'
        : '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>';
    },
  };
})(window);
