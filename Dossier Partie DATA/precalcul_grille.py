"""Pré-calcul de la grille Fact_Indicateur (jalon 3, pôle DATA).

Pour chaque commune : une série climatique (client DEV), puis pour chaque culture et chaque
horizon : calcul des indicateurs (indicateurs.py) et écriture dans fact_indicateur.
Usage, depuis la racine du dépôt : python "Dossier Partie DATA/precalcul_grille.py"
"""
import os
import sys
from pathlib import Path

import pymysql
from dotenv import load_dotenv

# series_contrat.py et openmeteo_client.py (pôle DEV) ne sont pas dans ce dossier.
RACINE = Path(__file__).resolve().parent.parent
sys.path += [str(RACINE), str(RACINE / "Dossier Partie DEV")]

from indicateurs import ligne_fait, sql_insert
from series_contrat import recuperer_series

MODELE = "CMCC_CM2_VHR4"
CULTURES = ("Blé tendre hiver", "Orge hiver", "Colza hiver", "Maïs grain",
            "Vigne (raisin de cuve)", "Betterave sucrière", "Pomme de terre", "Soja", "Tournesol", "Olivier")
IDS_COMMUNES = None   # [1] = essai sur Lille seulement si sa marche : None = les 16 communes
ECRIRE = True      # False = on calcule et on affiche ; True = on écrit dans la base


def en_float(ligne):
    """MariaDB renvoie des Decimal : on les convertit en nombres pour le calcul."""
    return {k: float(v) if hasattr(v, "as_tuple") else v for k, v in ligne.items()}

def ecarter_incoherents(serie):
    """Jours où t_min > t_max : mis à None, indicateurs.py les ignore."""
    ecartes = []
    for j in serie:
        if j["t_min"] is not None and j["t_max"] is not None and j["t_min"] > j["t_max"]:
            j["t_min"] = j["t_max"] = j["t_moy"] = None
            ecartes.append(j["date"])
    if ecartes:
        print(f"   {len(ecartes)} jour(s) incohérent(s) écarté(s) : {ecartes}")
    return serie


def main():
    load_dotenv()
    con = pymysql.connect(host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
                          user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
                          charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor)
    cur = con.cursor()

    # On lit tout en base : modèle, cultures, horizons (30 ans) et communes.
    cur.execute("SELECT id_modele FROM dim_modele WHERE code_api = %s", (MODELE,))
    id_modele = cur.fetchone()["id_modele"]
    cur.execute("SELECT * FROM dim_culture WHERE nom IN %s ORDER BY id_culture", (CULTURES,))
    cultures = [en_float(r) for r in cur.fetchall()]
    if len(cultures) != len(CULTURES):
        sys.exit("Culture introuvable : vérifier les noms dans dim_culture")
    cur.execute("SELECT id_temps, libelle, annee_debut, annee_fin FROM dim_temps "
                "WHERE est_horizon = 1 ORDER BY annee_debut")
    horizons = cur.fetchall()
    cur.execute("SELECT id_commune, nom_commune, latitude, longitude FROM dim_commune")
    communes = [en_float(r) for r in cur.fetchall()]

    an_debut, an_fin = horizons[0]["annee_debut"], horizons[-1]["annee_fin"]   # 1991 et 2050
    nb_faits = 0
    for c in communes:
        if IDS_COMMUNES and c["id_commune"] not in IDS_COMMUNES:
            continue
        # Une seule série par commune, réutilisée pour toutes les cultures et tous les horizons.
        serie = recuperer_series(c["id_commune"], c["latitude"], c["longitude"],
                                 an_debut, an_fin, MODELE)["lignes"]
        
        serie = ecarter_incoherents(serie)
        
        for k in cultures:
            for h in horizons:
                f = ligne_fait(c["id_commune"], k["id_culture"], h["id_temps"], id_modele,
                               serie, k, c["latitude"], h["annee_debut"], h["annee_fin"])
                print(c["nom_commune"], "|", k["nom"], "|", h["libelle"], "| jours de gel :",
                      f["jours_gel"], "| années :", f["nb_annees_calculees"])
                if ECRIRE:
                    sql, params = sql_insert(f)      # INSERT paramétré (protège de l'injection SQL)
                    cur.execute(sql, params)
                nb_faits += 1
        con.commit()                                 # on valide commune par commune

    print(nb_faits, "faits calculés", "et écrits." if ECRIRE else "(rien n'est écrit en base).")
    if ECRIRE:
        cur.execute("SELECT COUNT(*) AS n FROM fact_indicateur")
        print("Lignes dans fact_indicateur :", cur.fetchone()["n"])
    con.close()




if __name__ == "__main__":
    main()