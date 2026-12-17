// carte.js : verdict de chacune des 16 communes pour la culture et la période choisies (données de la base).
(async function () {
  const $ = s => document.querySelector(s), NS = "http://www.w3.org/2000/svg";
  const selK = $("#map-culture"), segH = $("#map-horizon-btns"), marq = $("#markers"), liste = $("#liste");
  let L;
  try { L = await AF.listes(); }
  catch (e) { $("#intro").textContent = e.message + " Réessayez dans un instant."; return; }

  selK.innerHTML = L.cultures.map(k => '<option value="' + k.id + '">' + k.emoji + " " + AF.esc(k.nom) + "</option>").join("");
  selK.disabled = false;
  const base = await AF.choixInitial();
  let culture = base.culture, debut = base.h, selection = base.commune, projs = [], jeton = 0;
  selK.value = culture;

  selK.addEventListener("change", () => { culture = Number(selK.value); charger(); });
  segH.addEventListener("click", e => { const b = e.target.closest("button[data-h]"); if (b) { debut = Number(b.dataset.h); dessiner(); } });

  async function charger() {
    const mon = ++jeton;
    $("#intro").textContent = "Chargement des projections pour " + (L.cultures.find(k => k.id === culture) || {}).nom + "…";
    projs = [];
    marq.replaceChildren();
    liste.replaceChildren();
    segH.replaceChildren();
    $("#selection").replaceChildren();
    $("#map-horizon").textContent = "—";
    try {
      const donnees = await AF.projectionsCarte(culture);
      if (mon !== jeton) return;
      projs = donnees;
    } catch (e) {
      if (mon !== jeton) return;
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.textContent = "Réessayer";
      bouton.className = "btn btn-outline";
      bouton.addEventListener("click", charger);
      $("#intro").replaceChildren(e.message + " ", bouton);
      return;
    }
    // périodes proposées : celles qui existent dans la base, la référence incluse
    const tous = new Map();
    projs.forEach(p => p.proj && p.proj.periodes.forEach(x => { if (!tous.has(x.debut)) tous.set(x.debut, x); }));
    const ordre = [...tous.values()].sort((a, b) => a.debut - b.debut);
    if (!ordre.length) { $("#intro").textContent = "La base ne contient pas encore de données pour cette culture. Choisissez-en une autre."; }
    segH.innerHTML = ordre.map(p => '<button type="button" data-h="' + p.debut + '">' + AF.esc(AF.periodeLibelle(p)) + "</button>").join("");
    if (!tous.has(debut)) { const d = ordre.find(p => p.libelle === "2021-2050") || ordre[ordre.length - 1]; debut = d ? d.debut : null; }
    dessiner();
  }

  function evalCommune(p) {
    if (!p.proj) return { verdict: "inconnu", ev: null };
    const per = p.proj.periodes.find(x => x.debut === debut);
    if (!per) return { verdict: "inconnu", ev: null };
    const ev = AF.evaluer(p.proj, per);
    return { verdict: ev.verdict, ev };
  }

  const ordre_ok = () => projs.some(p => p.proj && p.proj.periodes.length);
  function marquer(res) { /* aucune donnée : la carte reste grise, l'intro explique pourquoi */
    $("#intro").textContent = "La base ne contient pas encore de données pour cette culture. Choisissez-en une autre.";
    $("#map-horizon").textContent = "—";
  }
  function dessiner() {
    const k = L.cultures.find(x => x.id === culture);
    const lib = (() => { for (const p of projs) if (p.proj) { const x = p.proj.periodes.find(y => y.debut === debut); if (x) return AF.periodeLibelle(x); } return "—"; })();
    $("#map-horizon").textContent = lib;
    segH.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.h) === debut));
    const res = projs.map(p => ({ ...p, ...evalCommune(p) }));
    const n = { viable: 0, risque: 0, non_viable: 0, inconnu: 0 };
    res.forEach(r => n[r.verdict]++);
    $("#intro").innerHTML = "Verdict indicatif pour <strong>" + AF.esc(k.article) + "</strong> sur " + AF.esc(lib) + " dans les " + L.communes.length + " communes de référence : " +
      '<strong>' + n.viable + "</strong> viable" + (n.viable > 1 ? "s" : "") + ", <strong>" + n.risque + "</strong> à risque, <strong>" + n.non_viable + "</strong> non viable" + (n.non_viable > 1 ? "s" : "") +
      (n.inconnu ? ", " + n.inconnu + " non calculée" + (n.inconnu > 1 ? "s" : "") : "") + ".";

    if (!ordre_ok()) marquer(res);
    marq.replaceChildren();
    res.forEach(r => {
      const m = AF.META_COMMUNES[r.commune.code]; if (!m) return;
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "map-marker v-" + r.verdict + (r.commune.code === selection ? " selected" : ""));
      g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
      g.setAttribute("aria-label", r.commune.nom + " : " + AF.LIBELLE_VERDICT[r.verdict]);
      g.innerHTML = '<circle class="halo" cx="' + m.x + '" cy="' + m.y + '" r="' + (r.commune.code === selection ? 13 : 10) + '"/><circle class="dot" cx="' + m.x + '" cy="' + m.y + '" r="' + (r.commune.code === selection ? 7 : 5) + '"/>' +
        '<text x="' + (m.x + m.dx) + '" y="' + (m.y + m.dy) + '" text-anchor="' + m.a + '">' + AF.esc(r.commune.nom) + "</text>";
      g.setAttribute("aria-pressed", String(r.commune.code === selection));
      const choisir = () => {
        selection = r.commune.code;
        dessiner();
        marq.querySelector(".selected")?.focus({ preventScroll: true });
      };
      g.addEventListener("click", choisir);
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choisir(); } });
      marq.appendChild(g);
    });

    liste.innerHTML = res.slice().sort((a, b) => a.commune.nom.localeCompare(b.commune.nom, "fr")).map(r =>
      '<tr><td><button class="link" style="background:none;border:0;padding:0;font-weight:700;cursor:pointer" data-c="' + r.commune.code + '">' + AF.esc(r.commune.nom) + "</button></td>" +
      '<td><span class="badge v-' + r.verdict + '">' + AF.LIBELLE_VERDICT[r.verdict] + '</span></td><td><a href="' + AF.lien("explorer.html", { commune: r.commune.code, culture, h: debut }) + '#resultats"><u>Voir</u></a></td></tr>').join("");
    liste.querySelectorAll("button[data-c]").forEach(b => b.addEventListener("click", () => { selection = b.dataset.c; dessiner(); liste.querySelector(`[data-c="${selection}"]`)?.focus({ preventScroll: true }); }));

    const cur = res.find(r => r.commune.code === selection) || res[0];
    const box = $("#selection");
    if (!cur) return;
    box.className = "map-selection v-" + cur.verdict;
    const ref = cur.proj.ref;
    const avant = ref && cur.ev && ref !== cur.ev.periode ? AF.evaluer(cur.proj, ref).verdict : null;
    const ordre = ["non_viable", "risque", "viable"];
    let evolution = "";
    if (ordre.includes(avant) && ordre.includes(cur.verdict)) {
      const ecart = ordre.indexOf(cur.verdict) - ordre.indexOf(avant);
      const sens = ecart > 0 ? "Amélioration" : ecart < 0 ? "Dégradation" : "Situation stable";
      evolution = "<p><b>" + sens + "</b> depuis " + AF.esc(AF.periodeLibelle(ref)) +
        " (" + AF.LIBELLE_VERDICT[avant] + " → " + AF.LIBELLE_VERDICT[cur.verdict] + ").</p>";
    }
    const fraseCarte = cur.ev ? AF.phraseVerdict(cur.proj, cur.ev) : "Aucun indicateur n’est calculé pour cette combinaison.";
    box.innerHTML = "<small>" + AF.esc(cur.commune.nom) + " · " + AF.esc(lib) + "</small><strong>" + AF.LIBELLE_VERDICT[cur.verdict] + "</strong><p>" + AF.esc(fraseCarte) + "</p>" + evolution +
      '<a class="map-result-button" href="' + AF.lien("explorer.html", { commune: cur.commune.code, culture, h: debut }) + '#resultats">Voir la projection →</a>';
  }

  charger();
})();
