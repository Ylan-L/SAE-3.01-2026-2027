"""Contrôle qualité des faits de fact_indicateur (jalon 4, pôle DATA).

Deux contrôles :
  1. COHÉRENCE : on recalcule chaque fait (commune x culture x horizon x modèle) à partir de la série
     du modèle et on le compare à la ligne stockée en base. Un écart révèle une écriture partielle,
     une grille calculée avec d'anciens paramètres ou un mélange de clés.
  2. VRAISEMBLANCE : effectifs attendus, valeurs vides, valeurs impossibles (jours négatifs, etc.).

Limite à écrire dans le rapport : le contrôle 1 utilise le même module (indicateurs.py) que le
pré-calcul. Il prouve que la base contient bien ce que le code calcule, pas que le code est juste :
c'est le rôle de test_indicateurs.py (calculs faits à la main).

Les séries viennent du cache disque de series_contrat.py (les mêmes que pour la grille). Si le cache
a été supprimé, le script rappelle l'API : prévoir du quota.

Usage, depuis la racine du dépôt : python "Dossier Partie DATA/controle_qualite_faits.py"
"""
import os
import sys
from pathlib import Path

MODELES = ("MRI_AGCM3_2_S", "CMCC_CM2_VHR4")
CHAMPS = ("gdd_saison_cj", "maturite_atteinte_pct", "jours_gel", "jours_stress_thermique",
          "jours_t_optimale", "pluie_saison_mm", "bilan_hydrique_mm", "nb_annees_calculees")
TOLERANCE = 0.051            # la base stocke 1 décimale : on tolère l'arrondi
FAITS_ATTENDUS_PAR_MODELE = 16 * 10 * 2   # communes x cultures x horizons


def en_float(ligne):
    """MariaDB renvoie des Decimal : on les convertit en nombres."""
    return {k: float(v) if hasattr(v, "as_tuple") else v for k, v in ligne.items()}


def neutraliser_incoherents(serie):
    """Même règle que precalcul_grille.py (décision n°2) : t_min > t_max -> jour ignoré."""
    for j in serie:
        if j["t_min"] is not None and j["t_max"] is not None and j["t_min"] > j["t_max"]:
            j["t_min"] = j["t_max"] = j["t_moy"] = None
    return serie


def comparer(attendu, stocke):
    """Liste des champs qui diffèrent entre le calcul (attendu) et la base (stocke)."""
    ecarts = []
    for c in CHAMPS:
        a, s = attendu.get(c), stocke.get(c)
        if a is None and s is None:
            continue
        if a is None or s is None or abs(float(a) - float(s)) > TOLERANCE:
            ecarts.append((c, a, s))
    return ecarts


def anomalies_valeurs(fait):
    """Valeurs impossibles dans un fait de la base."""
    pb = []
    for c in ("jours_gel", "jours_stress_thermique", "jours_t_optimale", "pluie_saison_mm", "gdd_saison_cj"):
        if fait[c] is None:
            pb.append(f"{c} vide")
        elif fait[c] < 0:
            pb.append(f"{c} négatif ({fait[c]})")
    if fait["bilan_hydrique_mm"] is None:
        pb.append("bilan_hydrique_mm vide")
    if fait["nb_annees_calculees"] != 30:
        pb.append(f"nb_annees_calculees = {fait['nb_annees_calculees']} (30 attendu)")
    return pb


def main():
    import pymysql
    from dotenv import load_dotenv
    racine = Path(__file__).resolve().parent.parent
    sys.path += [str(racine), str(racine / "Dossier Partie DEV"), str(Path(__file__).resolve().parent)]
    from indicateurs import ligne_fait
    from series_contrat import recuperer_series

    load_dotenv()
    con = pymysql.connect(host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
                          user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
                          charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor)
    cur = con.cursor()
    cur.execute("SELECT * FROM dim_culture ORDER BY id_culture")
    cultures = [en_float(r) for r in cur.fetchall()]
    cur.execute("SELECT id_temps, libelle, annee_debut, annee_fin FROM dim_temps WHERE est_horizon = 1 ORDER BY annee_debut")
    horizons = cur.fetchall()
    cur.execute("SELECT id_commune, nom_commune, latitude, longitude FROM dim_commune ORDER BY id_commune")
    communes = [en_float(r) for r in cur.fetchall()]

    total_ecarts, total_anomalies, total_verifies = 0, 0, 0
    for m in MODELES:
        cur.execute("SELECT id_modele FROM dim_modele WHERE code_api = %s", (m,))
        id_modele = cur.fetchone()["id_modele"]
        ids_horizons = [h["id_temps"] for h in horizons]
        marques = ", ".join(["%s"] * len(ids_horizons))
        cur.execute(f"SELECT * FROM fact_indicateur WHERE id_modele = %s AND id_session = 'global' "
                    f"AND id_temps IN ({marques})", (id_modele, *ids_horizons))
        faits = {(f["id_commune"], f["id_culture"], f["id_temps"]): en_float(f) for f in cur.fetchall()}
        # Faits hors horizons de 30 ans (ex. échantillon du jalon 3 sur des décennies) : comptés à part.
        cur.execute(f"SELECT COUNT(*) AS n FROM fact_indicateur WHERE id_modele = %s AND id_session = 'global' "
                    f"AND id_temps NOT IN ({marques})", (id_modele, *ids_horizons))
        hors = cur.fetchone()["n"]
        print(f"\n=== {m} : {len(faits)} faits sur les horizons (attendu : {FAITS_ATTENDUS_PAR_MODELE})"
              f" + {hors} fait(s) hors horizon, non contrôlé(s)")
        if len(faits) != FAITS_ATTENDUS_PAR_MODELE:
            print("   ANOMALIE : effectif différent de l'attendu")
            total_anomalies += 1

        for c in communes:
            serie = neutraliser_incoherents(
                recuperer_series(c["id_commune"], c["latitude"], c["longitude"],
                                 horizons[0]["annee_debut"], horizons[-1]["annee_fin"], m)["lignes"])
            for k in cultures:
                for h in horizons:
                    cle = (c["id_commune"], k["id_culture"], h["id_temps"])
                    stocke = faits.get(cle)
                    if stocke is None:
                        print(f"   MANQUANT : {c['nom_commune']} | {k['nom']} | {h['libelle']}")
                        total_ecarts += 1
                        continue
                    attendu = ligne_fait(c["id_commune"], k["id_culture"], h["id_temps"], id_modele,
                                         serie, k, c["latitude"], h["annee_debut"], h["annee_fin"])
                    total_verifies += 1
                    for champ, a, s in comparer(attendu, stocke):
                        print(f"   ÉCART : {c['nom_commune']} | {k['nom']} | {h['libelle']} | {champ} : calcul {a} / base {s}")
                        total_ecarts += 1
                    for pb in anomalies_valeurs(stocke):
                        if k["nom"] == "Olivier" and pb.startswith("maturite"):
                            continue
                        print(f"   VALEUR : {c['nom_commune']} | {k['nom']} | {h['libelle']} | {pb}")
                        total_anomalies += 1
    con.close()
    print(f"\nFaits recalculés : {total_verifies} | écarts calcul/base : {total_ecarts} | anomalies de valeurs : {total_anomalies}")
    print("Contrôle réussi : aucun écart." if total_ecarts == 0 and total_anomalies == 0
          else "Contrôle à examiner : voir les lignes ci-dessus.")


if __name__ == "__main__":
    main()