"""
SAE 3.01 - AgriFutur
Jalon 4.1 - Pôle DATA

Vérification du bilan hydrique et de la méthode
de Hargreaves à partir d'exemples de la FAO
et de données calculées à la main.

Aucune connexion à la base de données.
Aucun appel à Open-Meteo.
"""

from datetime import date, timedelta

import pytest

from agrifutur.calcul.indicateurs import (
    ra_mm_par_jour,
    et0_hargreaves,
    indicateurs_horizon,
)



# 1. Paramètres de la culture


MAIS = {
    "nom": "Maïs grain",
    "t_base_c": 6,
    "gdd_maturite_cj": 1600,
    "seuil_gel_c": 0,
    "seuil_stress_thermique_c": 35,
    "t_opt_min_c": 20,
    "t_opt_max_c": 30,
}



# 2. Vérification du rayonnement extraterrestre
# Exemple n°8 du chapitre 3 de la FAO-56


def test_rayonnement_fao_exemple_8():

    # Latitude : 20 degrés Sud
    # Date : 3 septembre
    # Numéro du jour : 246
    # Résultat officiel attendu : 13,1 mm/jour

    resultat = ra_mm_par_jour(-20, 246)

    assert round(resultat, 1) == 13.1



# 3. Vérification de la méthode de Hargreaves
# Exemple n°20 du chapitre 4 de la FAO-56

def test_hargreaves_fao_exemple_20():

    # Station proche de Lyon
    # Température minimale : 14,8 °C
    # Température maximale : 26,6 °C
    # Température moyenne : 20,7 °C
    # Latitude : 45,72 degrés Nord
    # Résultat attendu : 5,0 mm/jour

    et0 = et0_hargreaves(
        14.8,
        26.6,
        20.7,
        45.72,
        196
    )

    assert round(et0, 1) == 5.0



# 4. Vérification du calcul manuel à Toulouse

def test_et0_toulouse():

    # Calcul manuel : environ 3,959 mm/jour

    et0 = et0_hargreaves(
        10,
        20,
        15,
        43.6,
        196
    )

    assert et0 == pytest.approx(3.959, abs=0.001)



# 5. Création d'une journée climatique fictive

def jour(date_iso, pluie, tmin=10, tmax=20):

    return {
        "date": date_iso,
        "precip": pluie,
        "t_min": tmin,
        "t_max": tmax,
        "t_moy": (tmin + tmax) / 2
    }


# 6. Vérification du bilan hydrique journalier

@pytest.mark.parametrize(
    "pluie, attendu",
    [
        (5, 1.0),     # Bilan positif
        (0, -4.0),    # Journée sans pluie
        (2, -2.0),    # Bilan négatif
    ]
)
def test_bilan_un_jour(pluie, attendu):

    serie = [
        jour("2001-07-15", pluie)
    ]

    resultat = indicateurs_horizon(
        serie,
        MAIS,
        43.6,
        2001,
        2001,
        exiger_campagne_complete=False
    )

    assert resultat["bilan_hydrique_mm"] == attendu


# 7. Vérification du cumul saisonnier
# et de la moyenne sur plusieurs années

def test_saisons_et_moyenne():

    serie = []

    d = date(2001, 1, 1)

    while d < date(2003, 1, 1):

        # Année 2001 : 1 mm de pluie par jour
        # Année 2002 : 2 mm de pluie par jour

        pluie = 1 if d.year == 2001 else 2

        # Tmin = Tmax
        # L'ET0 calculée vaut donc 0

        serie.append(
            jour(d.isoformat(), pluie, 15, 15)
        )

        d += timedelta(days=1)

    resultat = indicateurs_horizon(
        serie,
        MAIS,
        43.6,
        2001,
        2002
    )

    # Saison du maïs : du 1er avril au 31 octobre
    # Soit 214 jours

    # 2001 : 214 x 1 = 214 mm
    # 2002 : 214 x 2 = 428 mm
    # Moyenne : (214 + 428) / 2 = 321 mm

    assert resultat["nb_annees_calculees"] == 2

    assert resultat["pluie_saison_mm"] == 321

    assert resultat["bilan_hydrique_mm"] == (
        214 + 428
    ) / 2