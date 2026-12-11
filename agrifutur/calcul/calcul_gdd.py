# -*- coding: utf-8 -*-
"""
J4.1 (pôle DATA) : calcule le GDD et la maturité du maïs grain pour Lille et Reims
et l'ÉCRIT dans fact_indicateur (base bddsae_agri sur AlwaysData).

Lit dans la base : les séries (serie_climat), la culture (dim_culture) et la
latitude des communes (dim_commune).

Prérequis :  pip install pymysql python-dotenv
Identifiants de la base de données : dans le fichier .env

Usage, depuis la racine du dépôt : python -m agrifutur.calcul.calcul_gdd
"""
import os
import sys

import pymysql
from dotenv import load_dotenv

from agrifutur.calcul.indicateurs import annee_campagne, bornes_campagne, gdd_jour, params

load_dotenv()                                   # lit .env


ID_MODELE = 4                                   # MRI_AGCM3_2_S
ID_CULTURE = 4                                  # Maïs grain
IDS_COMMUNES = (1, 4)                           # Lille, Reims
# id_temps -> (début, fin). L'échantillon (2001-2003 / 2041-2043) est rattaché aux
# décennies 2001-2010 et 2041-2050 ; seules les années présentes sont calculées.
HORIZONS = {8: (2001, 2010), 12: (2041, 2050)}


def gdd_saison(serie, culture, annee_debut, annee_fin):
    """GDD moyen par an sur la saison et % de la maturité atteinte.
    GDD du jour = max(0, (t_min + min(t_max, plafond)) / 2 - t_base)."""
    debut_serie, fin_serie = serie[0]["date"], serie[-1]["date"]
    totaux = {}                                  # une valeur par année de campagne
    for jour in serie:
        if jour["t_min"] is None or jour["t_max"] is None:
            continue                             # jour sans mesure : ignoré
        if jour["t_min"] > jour["t_max"]:
            raise ValueError(f"t_min > t_max le {jour['date']}")
        annee = annee_campagne(jour["date"], params(culture)["saison"])
        if annee is None or not annee_debut <= annee <= annee_fin:
            continue                             # hors fenêtre ou hors horizon
        debut, fin = bornes_campagne(culture, annee)
        if debut_serie > debut or fin_serie < fin:
            continue                             # campagne incomplète : ignorée
        totaux.setdefault(annee, 0.0)
        totaux[annee] += gdd_jour(jour["t_min"], jour["t_max"], culture["t_base_c"],
                                  params(culture)["plafond_tx"])
    n = len(totaux)
    if n == 0:
        raise ValueError("aucune année exploitable sur l'horizon demandé")
    gdd = sum(totaux.values()) / n
    maturite = culture["gdd_maturite_cj"]        # None pour l'olivier
    pct = round(100 * gdd / maturite, 1) if maturite else None
    return round(gdd, 1), pct, n


def en_float(ligne):
    """MariaDB renvoie des Decimal : on les convertit pour éviter une TypeError."""
    return {k: (float(v) if hasattr(v, "as_tuple") else v) for k, v in ligne.items()}


def connexion():
    manquants = [v for v in ("DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD")
                 if not os.environ.get(v)]
    if manquants:
        sys.exit(f"Variables absentes du .env : {', '.join(manquants)}")
    return pymysql.connect(host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
                           user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
                           charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor)


# INSERT paramétré (anti-injection) : seules les colonnes de cet indicateur sont mises à jour
SQL = ("INSERT INTO fact_indicateur (id_commune, id_culture, id_temps, id_modele, id_session, "
       "gdd_saison_cj, maturite_atteinte_pct, nb_annees_calculees) "
       "VALUES (%s, %s, %s, %s, 'global', %s, %s, %s) "
       "ON DUPLICATE KEY UPDATE gdd_saison_cj=VALUES(gdd_saison_cj), maturite_atteinte_pct=VALUES(maturite_atteinte_pct), nb_annees_calculees=VALUES(nb_annees_calculees)")


def main():
    con = connexion()
    with con.cursor() as cur:
        cur.execute("SELECT * FROM dim_culture WHERE id_culture = %s", (ID_CULTURE,))
        culture = en_float(cur.fetchone())

        print(f"{'commune':8} {'horizon':10} {'GDD':>8} {'maturite':>9} {'nb_ans':>6}")
        for id_c in IDS_COMMUNES:
            cur.execute("SELECT nom_commune, latitude FROM dim_commune WHERE id_commune = %s",
                        (id_c,))
            c = en_float(cur.fetchone())
            cur.execute("SELECT id_commune, date, t_min, t_max, t_moy, precip "
                        "FROM serie_climat WHERE id_commune = %s ORDER BY date", (id_c,))
            serie = []
            for r in cur.fetchall():
                r = en_float(r)
                r["date"] = r["date"].isoformat()      # contrat : 'YYYY-MM-DD'
                serie.append(r)

            for id_t, (a0, a1) in HORIZONS.items():
                gdd, pct, n = gdd_saison(serie, culture, a0, a1)
                cur.execute(SQL, (id_c, ID_CULTURE, id_t, ID_MODELE, gdd, pct, n))
                print(f"{c['nom_commune']:8} {a0}-{a1:<5} {gdd:>8} {str(pct):>8}% {n:>6}")
    con.commit()
    con.close()
    print("\nFaits écrits dans fact_indicateur.")


if __name__ == "__main__":
    main()