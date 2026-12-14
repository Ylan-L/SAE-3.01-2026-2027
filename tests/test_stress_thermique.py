"""
SAE 3.01 - AgriFutur
Jalon 4.1 - Pôle DATA

Tests unitaires du stress thermique.

Vérification des seuils, des périodes de culture
et de la moyenne sur plusieurs années.

Aucune connexion à la base de données.
Aucun appel à Open-Meteo.
"""

import pytest

from agrifutur.calcul.indicateurs import indicateurs_horizon

from tests.test_indicateurs import MAIS, LAT, j



# 1. Fonction permettant de récupérer le stress thermique


def stress(serie, culture=MAIS, fin=2001):

    # Les séries utilisées sont volontairement courtes
    # pour isoler les règles de calcul.

    resultat = indicateurs_horizon(
        serie,
        culture,
        LAT,
        2001,
        fin,
        exiger_campagne_complete=False
    )

    return resultat["jours_stress_thermique"]



# 2. Vérification du seuil strict du maïs

@pytest.mark.parametrize(
    "tx, attendu",
    [
        (34.9, 0),   # Température inférieure au seuil
        (35, 0),     # Température égale au seuil
        (35.1, 1),   # Température supérieure au seuil
        (40, 1),     # Forte chaleur
    ]
)
def test_seuil_strict(tx, attendu):

    serie = [
        j("2001-07-15", 15, tx)
    ]

    assert stress(serie) == attendu


# 3. Vérification des limites de la saison du maïs

def test_limites_saison():

    # Saison du maïs : du 1er avril au 31 octobre

    dates = [
        "2001-03-31",  # Hors saison
        "2001-04-01",  # Début de saison
        "2001-10-31",  # Fin de saison
        "2001-11-01"   # Hors saison
    ]

    serie = [
        j(d, 18, 38) for d in dates
    ]

    # Seulement deux journées appartiennent
    # à la saison du maïs.

    assert stress(serie) == 2



# 4. Vérification de la prise en compte du seuil de la culture

def test_seuil_parametrable():

    # Culture fictive avec un seuil fixé à 32 °C

    culture = dict(
        MAIS,
        seuil_stress_thermique_c=32
    )

    serie = [
        j("2001-07-15", 15, 33)
    ]

    assert stress(serie, culture) == 1



# 5. Vérification de la moyenne sur plusieurs années

def test_moyenne_avec_annee_sans_stress():

    serie = [
        j("2001-07-15", 15, 30),
        j("2002-07-15", 15, 38)
    ]

    # Année 2001 : 0 jour de stress
    # Année 2002 : 1 jour de stress
    # Moyenne : (0 + 1) / 2 = 0,5

    assert stress(serie, fin=2002) == 0.5