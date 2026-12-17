// layout.js : en-tête, fil d'Ariane et pied de page communs à toutes les pages d'AgriFutur.
// Chaque page contient <div id="site-header"></div> et <div id="site-footer"></div>.
// Le fil d'Ariane se règle avec data-crumb="Titre" (et data-crumb-mid="Libellé;page.html" si besoin) sur <body>.
(function () {
  const LOGO = '<svg aria-hidden="true" fill="none" height="22" width="22" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M20 4c-8 0-14 4-14 10 0 3 2 5 5 5 6 0 9-7 9-15Z"/><path d="M4 21c2-5 6-9 12-12"/></svg>';
  const MENU = [
    ["index.html", "Accueil"], ["explorer.html", "Choisir"], ["comparer.html", "Comparer"], ["carte.html", "Carte"],
    ["methode.html", "Méthodologie"], ["aide.html", "Aide"], ["apropos.html", "À propos"],
  ];
  const page = (document.body.dataset.page || location.pathname.split("/").pop() || "index.html");
  const actif = page.endsWith(".html") ? page : page + ".html";

  const nav = MENU.map(([h, l]) => h === actif
    ? `<a href="${h}" class="active" aria-current="page">${l}</a>` : `<a href="${h}">${l}</a>`).join("");

  const HEADER = `
  <header class="site-header">
    <a class="brand" href="index.html" aria-label="AgriFutur, accueil"><span class="brand-mark">${LOGO}</span><span>AgriFutur</span></a>
    <button type="button" class="menu-button" aria-expanded="false" aria-controls="navigation" aria-label="Menu"><svg aria-hidden="true" fill="none" height="20" width="20" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg></button>
    <nav id="navigation" class="nav" aria-label="Navigation principale">${nav}</nav>
    <div class="header-actions">
      <a class="fav-link" href="compte.html#favoris" aria-label="Mes favoris">★ <span>Favoris</span> <b id="fav-count">0</b></a>
      <span class="projection-badge"><span></span> Projections 2050</span>

    </div>
  </header>`;

  let crumb = "";
  const c = document.body.dataset.crumb;
  if (c) {
    const mid = (document.body.dataset.crumbMid || "").split(";");
    crumb = `<nav class="breadcrumb" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a> › ` +
      (mid[1] ? `<a href="${mid[1]}">${mid[0]}</a> › ` : "") + `<span aria-current="page">${c}</span></nav>`;
  }

  const FOOTER = `
  <footer>
    <a class="brand footer-brand" href="index.html"><span class="brand-mark">${LOGO}</span><span>AgriFutur</span></a>
    <div class="about">
      <p>Projections climatiques indicatives, pas des prévisions.</p>
      <p>Données météorologiques : <a href="https://open-meteo.com/">Open-Meteo.com</a>, licence <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </div>
    <div class="scope">
      <a href="mentions.html">Mentions légales</a><a href="rgpd.html">Confidentialité (RGPD)</a>
      <a href="methode.html">Méthodologie et sources</a><a href="aide.html">Aide et glossaire</a>
      <a href="apropos.html">À propos</a><a href="apropos.html#contact">Contact</a>
    </div>
    <div class="logos"><img src="img/upec-iutcv_info-color.png" alt="UPEC — Université Paris-Est Créteil, IUT de Créteil-Vitry"></div>
  </footer>`;

  const h = document.getElementById("site-header"), f = document.getElementById("site-footer");
  if (h) h.outerHTML = HEADER + crumb;
  if (f) f.outerHTML = FOOTER;

  const menu = document.querySelector(".menu-button");
  if (menu) {
    const ouvrir = actif => menu.setAttribute("aria-expanded", String(actif));
    menu.addEventListener("click", () => ouvrir(menu.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
        ouvrir(false);
        menu.focus();
      }
    });
    document.querySelector(".site-header").addEventListener("focusout", e => {
      if (!e.currentTarget.contains(e.relatedTarget)) ouvrir(false);
    });
  }

  // Compteur de favoris
  function maj() {
    let n = 0;
    try { n = (JSON.parse(localStorage.getItem("af_favoris")) || []).length; } catch (e) { /* ignore */ }
    const b = document.getElementById("fav-count"); if (b) b.textContent = n;
  }
  maj();
  document.addEventListener("af:favoris", maj);
  window.addEventListener("storage", maj);
  window.addEventListener("pageshow", maj);
})();
