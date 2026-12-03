# -*- coding: utf-8 -*-
"""
Preuve de la grille pré-calculée (jalon 3, pôle DATA) — LECTURE SEULE, n'écrit rien en base.

Principe : on refait indépendamment le calcul de precalcul_grille.py (même code : recuperer_series,
ecarter_incoherents, ligne_fait) et on compare, champ par champ, avec ce qui est stocké dans
fact_indicateur. Optionnel : on compare aussi avec ce que renvoie l'API déployée (/api/gel).

   série Open-Meteo --(indicateurs.ligne_fait)--> valeurs recalculées  == fact_indicateur ?
   fact_indicateur  --(API déployée)------------> jours_gel affiché    == fact_indicateur ?

Usage :
    python "Dossier Partie DATA/verifier_grille.py" # base <-> recalcul
    python "Dossier Partie DATA/verifier_grille.py" https://sae301-grp5.alwaysdata.net
    python "Dossier Partie DATA/verifier_grille.py" --commune Lille          # une seule commune (test)

Les séries téléchargées sont gardées dans Dossier Partie DATA/preuves/ (JSON) : relancer ne rappelle
pas l'API, et ces fichiers sont la trace de ce qui a été recalculé.
Sorties : preuves/rapport_verification.md (tableau pour le rapport) ; code retour 1 si écart réel.
"""
import argparse
import datetime
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

import pymysql
from dotenv import load_dotenv

RACINE = Path(__file__).resolve().parent.parent
sys.path += [str(RACINE), str(RACINE / "Dossier Partie DEV"), str(Path(__file__).resolve().parent)]

from indicateurs import ligne_fait                                    # noqa: E402
from series_contrat import recuperer_series                           # noqa: E402
from precalcul_grille import MODELE, CULTURES, ecarter_incoherents, en_float   # noqa: E402

DOSSIER_PREUVES = Path(__file__).resolve().parent / "preuves"
CHAMPS = ("gdd_saison_cj", "maturite_atteinte_pct", "jours_gel", "jours_stress_thermique",
          "jours_t_optimale", "pluie_saison_mm", "bilan_hydrique_mm", "nb_annees_calculees")
TOL = 0.051    # colonnes DECIMAL(.,1) : les deux côtés sont arrondis à 1 décimale


def egal(a, b):
    if a is None or b is None:
        return a is None and b is None
    return abs(float(a) - float(b)) <= TOL


def serie_commune(c, an_debut, an_fin):
    """Série de la commune : lue dans preuves/ si déjà téléchargée, sinon appelée via le client DEV."""
    DOSSIER_PREUVES.mkdir(exist_ok=True)
    fichier = DOSSIER_PREUVES / f"serie_{c['code_insee']}_{MODELE}_{an_debut}-{an_fin}.json"
    if fichier.exists():
        return json.loads(fichier.read_text(encoding="utf-8")), "cache"
    lignes = recuperer_series(c["id_commune"], c["latitude"], c["longitude"],
                              an_debut, an_fin, MODELE)["lignes"]
    fichier.write_text(json.dumps(lignes, ensure_ascii=False), encoding="utf-8")
    return lignes, "API Open-Meteo"


def api_gel(base, code_insee, id_culture):
    url = f"{base.rstrip('/')}/api/gel?commune={code_insee}&culture={id_culture}"
    try:
        with urllib.request.urlopen(url, timeout=20) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return []
        raise


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url_site", nargs="?", help="URL du site déployé (comparaison avec /api/gel)")
    ap.add_argument("--commune", help="ne vérifier que cette commune (nom exact)")
    args = ap.parse_args()

    load_dotenv()
    con = pymysql.connect(host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
                          user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
                          charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor)
    cur = con.cursor()
    cur.execute("SELECT id_modele FROM dim_modele WHERE code_api = %s", (MODELE,))
    id_modele = cur.fetchone()["id_modele"]
    cur.execute("SELECT * FROM dim_culture WHERE nom IN %s ORDER BY id_culture", (CULTURES,))
    cultures = [en_float(r) for r in cur.fetchall()]
    cur.execute("SELECT id_temps, libelle, annee_debut, annee_fin FROM dim_temps "
                "WHERE est_horizon = 1 ORDER BY annee_debut")
    horizons = cur.fetchall()
    cur.execute("SELECT id_commune, code_insee, nom_commune, latitude, longitude "
                "FROM dim_commune ORDER BY nom_commune")
    communes = [en_float(r) for r in cur.fetchall()]
    if args.commune:
        communes = [c for c in communes if c["nom_commune"] == args.commune]
        if not communes:
            sys.exit(f"Commune introuvable : {args.commune}")
    an_debut, an_fin = horizons[0]["annee_debut"], horizons[-1]["annee_fin"]

    n_ok = n_ecart = n_manquant = n_api_ecart = n_api_ok = 0
    detail, lignes_md = [], []
    for c in communes:
        serie, origine = serie_commune(c, an_debut, an_fin)
        serie = ecarter_incoherents(serie)
        print(f"{c['nom_commune']:<17} série {an_debut}-{an_fin} : {len(serie)} jours ({origine})")
        for k in cultures:
            api = api_gel(args.url_site, c["code_insee"], k["id_culture"]) if args.url_site else None
            for h in horizons:
                cur.execute("SELECT * FROM fact_indicateur WHERE id_commune=%s AND id_culture=%s "
                            "AND id_temps=%s AND id_modele=%s AND id_session='global'",
                            (c["id_commune"], k["id_culture"], h["id_temps"], id_modele))
                f = cur.fetchone()
                if f is None:
                    n_manquant += 1
                    lignes_md.append(f"| {c['nom_commune']} | {k['nom']} | {h['libelle']} | — | — | — | "
                                     f"MANQUANT |")
                    continue
                r = ligne_fait(c["id_commune"], k["id_culture"], h["id_temps"], id_modele, serie, k,
                               c["latitude"], h["annee_debut"], h["annee_fin"])
                bad = [ch for ch in CHAMPS if not egal(en_float(f)[ch], r[ch])]
                statut_api = "—"
                if api is not None:
                    v = [a["jours_gel"] for a in api
                         if a.get("annee_debut") == h["annee_debut"] and a.get("modele") == MODELE]
                    if v and egal(en_float(f)["jours_gel"], v[0]):
                        statut_api, n_api_ok = "OK", n_api_ok + 1
                    else:
                        statut_api, n_api_ok = "ÉCART", n_api_ok
                        n_api_ecart += 1
                        bad.append("api:jours_gel")
                if bad:
                    n_ecart += 1
                    detail.append(f"{c['nom_commune']} | {k['nom']} | {h['libelle']} : "
                                  + ", ".join(f"{ch} base={en_float(f).get(ch)} recalcul={r.get(ch)}"
                                              for ch in bad if not ch.startswith("api")) +
                                  (" ; API ≠ base" if "api:jours_gel" in bad else ""))
                else:
                    n_ok += 1
                lignes_md.append(
                    f"| {c['nom_commune']} | {k['nom']} | {h['libelle']} | "
                    f"{en_float(f)['jours_gel']} | {r['jours_gel']} | {statut_api} | "
                    f"{'ÉCART' if bad else 'OK (8/8 champs)'} |")
    con.close()

    total = n_ok + n_ecart + n_manquant
    DOSSIER_PREUVES.mkdir(exist_ok=True)
    entete = [
        "# Vérification de la grille pré-calculée",
        "",
        f"- Date : {datetime.datetime.now():%d/%m/%Y %H:%M}",
        f"- Modèle : {MODELE} · période de série : {an_debut}-{an_fin}",
        f"- Faits examinés : {total} · identiques au recalcul : {n_ok} · écarts : {n_ecart} · manquants : {n_manquant}",
        (f"- API déployée ({args.url_site}) : jours_gel identique à la base pour {n_api_ok} faits, écarts : {n_api_ecart}"
         if args.url_site else "- API déployée : non comparée"),
        "- Méthode : séries re-téléchargées (preuves/serie_*.json) puis recalcul avec indicateurs.ligne_fait ; "
        "comparaison des 8 colonnes (tolérance 0,05, colonnes à 1 décimale).",
        "", "| Commune | Culture | Période | jours_gel (base) | jours_gel (recalcul) | API | Verdict |",
        "|---|---|---|---|---|---|---|"]
    (DOSSIER_PREUVES / "rapport_verification.md").write_text("\n".join(entete + lignes_md) + "\n",
                                                             encoding="utf-8")
    print()
    for d in detail[:40]:
        print("ÉCART :", d)
    if len(detail) > 40:
        print(f"... et {len(detail) - 40} autres écarts (voir le rapport)")
    print(f"\n{total} faits : {n_ok} identiques, {n_ecart} écart(s), {n_manquant} manquant(s)."
          + (f" API : {n_api_ok} identiques, {n_api_ecart} écart(s)." if args.url_site else ""))
    print("Rapport écrit :", DOSSIER_PREUVES / "rapport_verification.md")
    sys.exit(1 if (n_ecart or n_manquant) else 0)


if __name__ == "__main__":
    main()