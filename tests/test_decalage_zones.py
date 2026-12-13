"""
SAE 3.01 - AgriFutur
Jalon 4.3 - Pôle DATA

Tests unitaires du décalage des zones de culture.

Vérification des verdicts, des évolutions,
de l'accord entre les modèles et de la qualité
des données utilisées.

Aucune connexion à la base de données.
"""

import pytest

from scripts.decalage_zones import (
    MRI,
    CMCC,
    analyser,
    evolution,
    verdict
)


# 1. Tests du verdict global

# 0 = Non viable
# 1 = À risque
# 2 = Viable

@pytest.mark.parametrize(
    "gel, chaleur, eau, maturite, attendu",
    [
        # Conditions favorables
        (0, 2, -50, 110, 2),

        # Seuils favorables exacts
        (1, 5, -100, 100, 2),

        # Gel à surveiller
        (1.1, 2, -50, 110, 1),

        # Limite supérieure du gel à surveiller
        (4, 2, -50, 110, 1),

        # Gel trop important
        (4.1, 2, -50, 110, 0),

        # Maturité à la limite des 85 %
        (0, 2, -50, 85, 1),

        # Maturité insuffisante
        (0, 2, -50, 84.9, 0),

        # Chaleur seule à surveiller
        (0, 15, -50, 110, 2),

        # Stress thermique trop important
        (0, 15.1, -50, 110, 1),

        # Bilan hydrique seul à surveiller
        (0, 2, -250, 110, 2),

        # Déficit hydrique important
        (0, 2, -251, 110, 1),

        # Deux indicateurs à surveiller
        (0, 6, -101, 110, 1),

        # Cas particulier de l'olivier
        (0, 2, -50, None, 2),
    ]
)
def test_verdict(gel, chaleur, eau, maturite, attendu):

    assert verdict(gel, chaleur, eau, maturite) == attendu



# 2. Tests des évolutions de viabilité

@pytest.mark.parametrize(
    "avant, apres, attendu",
    [
        # Améliorations
        (0, 1, "Amélioration"),
        (0, 2, "Amélioration"),
        (1, 2, "Amélioration"),

        # Dégradations
        (2, 1, "Dégradation"),
        (2, 0, "Dégradation"),
        (1, 0, "Dégradation"),

        # Situations stables
        (0, 0, "Stable"),
        (1, 1, "Stable"),
        (2, 2, "Stable"),
    ]
)
def test_evolution(avant, apres, attendu):

    assert evolution(avant, apres) == attendu



# 3. Création d'une grille de données fictives

@pytest.fixture
def grille():

    # 16 communes x 10 cultures x 2 périodes x 2 modèles
    # Soit 640 faits fictifs

    return [
        [
            f"{i:05d}",
            f"Ville {i}",
            culture,
            annee,
            modele,
            0,      # Jours de gel
            2,      # Stress thermique
            -50,    # Bilan hydrique
            None if culture == "Olivier" else 110
        ]

        for i in range(16)

        for culture in (
            ["Olivier"]
            + [f"Culture {k}" for k in range(9)]
        )

        for annee in (1991, 2021)

        for modele in (MRI, CMCC)
    ]



# 4. Test d'une grille complète

def test_grille_complete(grille):

    resultats = analyser(grille)

    # 16 communes x 10 cultures

    assert len(resultats) == 160

    # Tous les indicateurs sont favorables
    # Les deux périodes sont identiques

    for ligne in resultats:

        assert ligne[3:] == [
            "Viable",
            "Viable",
            "Stable",
            "Stable",
            "Stable",
            "Oui"
        ]



# 5. Test du désaccord entre les modèles

def test_desaccord_modeles(grille):

    # Pour 2021-2050 :
    # MRI = 0 jour de gel
    # CMCC = 3 jours de gel
    # Moyenne = 1,5 jour de gel

    for ligne in grille:

        if ligne[3:5] == [2021, CMCC]:

            ligne[5] = 3

    for resultat in analyser(grille):

        assert resultat[3:] == [
            "Viable",
            "À risque",
            "Dégradation",
            "Stable",
            "Dégradation",
            "Non"
        ]



# 6. Deux modèles stables mais une moyenne dégradée

def test_deux_modeles_stables_mais_moyenne_degradee(grille):

    # MRI reste à 0 jour de gel.
    # CMCC passe de 2 à 3 jours de gel.
    # Le verdict individuel de chaque modèle reste stable.
    # La moyenne passe de 1 à 1,5 jour de gel.

    for ligne in grille:

        if ligne[4] == CMCC:

            ligne[5] = 2 if ligne[3] == 1991 else 3

    for resultat in analyser(grille):

        assert resultat[3:] == [
            "Viable",
            "À risque",
            "Dégradation",
            "Stable",
            "Stable",
            "Non"
        ]



# 7. Test de détection des doublons
def test_doublon(grille):

    # On ajoute volontairement une ligne déjà existante

    with pytest.raises(ValueError, match="Doublon"):

        analyser(grille + [grille[0]])



# 8. Test d'une grille incomplète

def test_fait_manquant(grille):

    # On retire un seul fait
    # Il reste 639 faits au lieu de 640

    with pytest.raises(
        ValueError,
        match="Grille incomplète"
    ):

        analyser(grille[:-1])


# 9. Test d'une combinaison commune-culture manquante

def test_couple_manquant(grille):

    # On retire les quatre faits d'une combinaison
    # Il reste 159 couples au lieu de 160

    with pytest.raises(
        ValueError,
        match="159 couples"
    ):

        analyser(grille[:-4])



# 10. Tests des indicateurs manquants

@pytest.mark.parametrize("colonne", [5, 6, 7, 8])
def test_indicateur_manquant(grille, colonne):

    # On remplace volontairement un indicateur par None.
    # La dernière ligne ne concerne pas l'olivier.

    grille[-1][colonne] = None

    with pytest.raises(
        ValueError,
        match="Indicateur manquant"
    ):

        analyser(grille)