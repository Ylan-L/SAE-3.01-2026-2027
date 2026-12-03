// index.js : accueil — la sélection réécrit l'aperçu à partir de la base.
(async function () {
  const $ = s => document.querySelector(s);
  const selC = $("#q-commune"), selK = $("#q-culture"), live = $("#live"), carte = $("#ex-carte");
  let L, choix, jeton = 0;
  try { L = await AF.listes(); }
  catch (e) {
    live.innerHTML = "<div><small>Service momentanément indisponible</small><strong>Réessayez dans un instant</strong></div>";
    carte.innerHTML = '<div class="state-box"><p>' + AF.esc(e.message) + '</p><button class="btn btn-outline" onclick="location.reload()">Réessayer</button></div>';
    return;
  }
  selC.innerHTML = L.communes.map(c => '<option value="' + c.code + '">' + AF.esc(c.nom) + " · " + c.code + "</option>").join("");
  selK.innerHTML = L.cultures.map(k => '<option value="' + k.id + '">' + k.emoji + " " + AF.esc(k.nom) + "</option>").join("");
  selC.disabled = selK.disabled = false;
  choix = await AF.choixInitial();
  selC.value = choix.commune; selK.value = choix.culture;
  selC.addEventListener("change", () => { choix.commune = selC.value; choix.h = null; maj(); });
  selK.addEventListener("change", () => { choix.culture = Number(selK.value); choix.h = null; maj(); });
  $("#quick").addEventListener("submit", e => { e.preventDefault(); AF.memoriserChoix(choix); location.href = AF.lien("explorer.html", choix) + "#resultats"; });

  async function maj() {
    const mon = ++jeton;
    AF.memoriserChoix(choix);
    live.innerHTML = '<div><small>Verdict indicatif</small><strong>Calcul…</strong></div>';
    let proj;
    try { proj = await AF.projection(choix.commune, choix.culture); }
    catch (e) { if (mon !== jeton) return; live.innerHTML = "<div><small>Service indisponible</small><strong>Réessayez</strong></div>"; carte.innerHTML = '<div class="state-box"><p>' + AF.esc(e.message) + "</p></div>"; return; }
    if (mon !== jeton) return;
    const periode = proj.defaut;
    $("#ex-titre").textContent = proj.culture.court + " à " + proj.commune.nom + (periode ? " sur " + AF.periodeLibelle(periode) : "") + ".";
    if (!periode) {
      live.innerHTML = "<div><small>Verdict indicatif</small><strong>Non calculé</strong></div>";
      carte.innerHTML = '<div class="state-box"><p>La base ne contient pas encore d’indicateur pour ' + AF.esc(proj.culture.article) + " à " + AF.esc(proj.commune.nom) + ". Essayez une autre culture.</p></div>";
      return;
    }
    const ev = AF.evaluer(proj, periode);
    live.className = "live-card v-" + ev.verdict;
    live.innerHTML = '<span class="vdot">' + AF.iconeVerdict(ev.verdict) + "</span><div><small>" + AF.esc(proj.commune.nom) + " · " + AF.esc(proj.culture.court) + '</small><strong>' + AF.LIBELLE_VERDICT[ev.verdict] + "</strong></div>";
    carte.className = "card fade v-" + ev.verdict;
    carte.innerHTML = '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><span class="vdot">' + AF.iconeVerdict(ev.verdict) + '</span><div><small class="muted">Verdict indicatif</small><div style="font-family:\'DM Serif Display\',serif;font-size:34px;color:var(--c);line-height:1.1">' +
      AF.LIBELLE_VERDICT[ev.verdict] + "</div></div></div>" +
      '<p style="margin:16px 0 20px;font-size:17px">' + AF.esc(AF.phraseVerdict(proj, ev)) + "</p>" +
      '<a class="btn btn-primary" href="' + AF.lien("explorer.html", choix) + '#resultats">Voir le résultat détaillé →</a>';
  }
  maj();
})();
