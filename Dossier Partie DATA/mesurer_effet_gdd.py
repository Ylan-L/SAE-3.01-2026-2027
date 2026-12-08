"""Mesure l'effet des jours incohérents (t_min > t_max) sur le GDD. N'ÉCRIT RIEN en base.

Compare deux traitements :
  écartés  : le jour est ignoré (ce que fait precalcul_grille.py)
  inversés : t_min et t_max sont échangés (test de sensibilité, pas une correction validée)

Usage, depuis la racine du dépôt : python "Dossier Partie DATA/mesurer_effet_gdd.py"
"""
import os
import sys
from pathlib import Path

import pymysql
from dotenv import load_dotenv

RACINE = Path(__file__).resolve().parent.parent
sys.path += [str(RACINE), str(RACINE / "Dossier Partie DEV")]

from indicateurs import indicateurs_horizon      
from series_contrat import recuperer_series      

MODELE = "MRI_AGCM3_2_S"
COMMUNES = ("Brest", "Montpellier")


def en_float(ligne):
    return {k: float(v) if hasattr(v, "as_tuple") else v for k, v in ligne.items()}


def incoherent(j):
    return j["t_min"] is not None and j["t_max"] is not None and j["t_min"] > j["t_max"]


def ecartes(serie):
    return [{**j, "t_min": None, "t_max": None, "t_moy": None} if incoherent(j) else j
            for j in serie]


def inverses(serie):
    return [{**j, "t_min": j["t_max"], "t_max": j["t_min"]} if incoherent(j) else j
            for j in serie]


def main():
    load_dotenv()
    con = pymysql.connect(host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
                          user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
                          charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor)
    cur = con.cursor()
    cur.execute("SELECT * FROM dim_culture ORDER BY id_culture")
    cultures = [en_float(r) for r in cur.fetchall()]
    cur.execute("SELECT annee_debut, annee_fin, libelle FROM dim_temps "
                "WHERE est_horizon = 1 ORDER BY annee_debut")
    horizons = cur.fetchall()
    cur.execute("SELECT id_commune, nom_commune, latitude, longitude FROM dim_commune "
                "WHERE nom_commune IN %s", (COMMUNES,))
    communes = [en_float(r) for r in cur.fetchall()]
    con.close()

    for c in communes:
        serie = recuperer_series(c["id_commune"], c["latitude"], c["longitude"],
                                 horizons[0]["annee_debut"], horizons[-1]["annee_fin"],
                                 MODELE)["lignes"]
        ecarts = [j["t_min"] - j["t_max"] for j in serie if incoherent(j)]
        print(f"\n{c['nom_commune']} : {len(ecarts)} jours incohérents")
        if not ecarts:
            continue
        print(f"  t_min dépasse t_max de {sum(ecarts) / len(ecarts):.2f} °C en moyenne, "
              f"{max(ecarts):.2f} °C au maximum")
        a, b = ecartes(serie), inverses(serie)
        for k in cultures:
            for h in horizons:
                g1, g2 = (indicateurs_horizon(s, k, c["latitude"], h["annee_debut"],
                                              h["annee_fin"])["gdd_saison_cj"] for s in (a, b))
                pct = 100 * (g2 - g1) / g1 if g1 else 0
                print(f"  {k['nom']:24} {h['libelle']}  écartés={g1:8.1f}  "
                      f"inversés={g2:8.1f}  écart={g2 - g1:+6.1f} ({pct:+.1f} %)")


if __name__ == "__main__":
    main()