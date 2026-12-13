"""
SAE 3.01 - AgriFutur
Jalon 4.3 - Pôle DATA

Étude du décalage des zones de culture à l'horizon 2050.

Le script compare les verdicts de viabilité entre
1991-2020 et 2021-2050 pour chaque commune et culture.

Il utilise les données déjà présentes dans la base.
Aucune modification de la base de données.
"""

import csv
import os

from collections import Counter, defaultdict
from pathlib import Path

import pymysql
from dotenv import load_dotenv



# 1. Configuration

RACINE = Path(__file__).resolve().parents[1]

MRI = "MRI_AGCM3_2_S"
CMCC = "CMCC_CM2_VHR4"

# Le classement permet de comparer deux verdicts
VERDICTS = ["Non viable", "À risque", "Viable"]



# 2. Requête SQL pour récupérer les indicateurs

SQL = """
SELECT
    c.code_insee,
    c.nom_commune,
    k.nom,
    t.annee_debut,
    m.code_api,
    f.jours_gel,
    f.jours_stress_thermique,
    f.bilan_hydrique_mm,
    f.maturite_atteinte_pct

FROM fact_indicateur f

JOIN dim_commune c
    ON c.id_commune = f.id_commune

JOIN dim_culture k
    ON k.id_culture = f.id_culture

JOIN dim_temps t
    ON t.id_temps = f.id_temps

JOIN dim_modele m
    ON m.id_modele = f.id_modele

WHERE f.id_session = 'global'
    AND t.est_horizon = 1
    AND t.annee_debut IN (1991, 2021)
    AND m.code_api IN (%s, %s)

ORDER BY k.nom, c.nom_commune
"""



# 3. Connexion et lecture de la base de données

def lire_base():

    load_dotenv(RACINE / ".env")

    with pymysql.connect(
        host=os.environ["DB_HOST"],
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ["DB_NAME"]
    ) as connexion:

        with connexion.cursor() as curseur:

            curseur.execute(SQL, (MRI, CMCC))

            return curseur.fetchall()


# 4. Calcul du verdict global
# Décision n°3 du fichier decisions_data.md
def verdict(gel, chaleur, eau, maturite):

    # Non viable :
    # Trop de gel ou maturité insuffisante

    if gel > 4 or (
        maturite is not None and maturite < 85
    ):
        return 0

    # À risque :
    # Gel ou maturité à surveiller

    if gel > 1 or (
        maturite is not None and maturite < 100
    ):
        return 1

    # À risque :
    # Stress thermique élevé,
    # déficit hydrique important
    # ou deux indicateurs à surveiller

    if (
        chaleur > 15
        or eau < -250
        or (chaleur > 5 and eau < -100)
    ):
        return 1

    # Dans les autres cas, la culture est viable

    return 2


# 5. Comparaison des deux périodes
def evolution(avant, apres):

    if apres > avant:
        return "Amélioration"

    if apres < avant:
        return "Dégradation"

    return "Stable"



# 6. Analyse du décalage des zones de culture

def analyser(lignes):

    groupes = defaultdict(dict)

    # Regroupement des données par commune et culture

    for code, ville, culture, annee, modele, *valeurs in lignes:

        groupe = groupes[code, ville, culture]

        # Vérification des doublons

        if (annee, modele) in groupe:
            raise ValueError(
                f"Doublon : {ville}, {culture}, "
                f"{annee}, {modele}"
            )

        # Vérification des données manquantes
        # L'olivier ne possède pas de maturité définie

        if None in valeurs[:3] or (
            valeurs[3] is None and culture != "Olivier"
        ):
            raise ValueError(
                f"Indicateur manquant : {ville}, {culture}"
            )

        groupe[annee, modele] = valeurs

    # 16 communes x 10 cultures = 160 combinaisons

    if len(groupes) != 160:
        raise ValueError(
            f"{len(groupes)} couples trouvés, 160 attendus"
        )

    resultats = []

    for (code, ville, culture), donnees in groupes.items():

        # Deux périodes et deux modèles = quatre faits

        if len(donnees) != 4:
            raise ValueError(
                f"Grille incomplète : {ville}, {culture}"
            )

        scores = []

        # Calcul du verdict moyen pour chaque période

        for annee in (1991, 2021):

            a = donnees[annee, MRI]
            b = donnees[annee, CMCC]

            # Moyenne des indicateurs des deux modèles

            moyennes = [
                y if x is None
                else x if y is None
                else (x + y) / 2
                for x, y in zip(a, b)
            ]

            scores.append(verdict(*moyennes))

        avant, apres = scores

        tendance = evolution(avant, apres)

        # Comparaison de l'évolution pour chaque modèle

        details = []

        for modele in (MRI, CMCC):

            depart = verdict(*donnees[1991, modele])

            arrivee = verdict(*donnees[2021, modele])

            details.append(
                evolution(depart, arrivee)
            )

        # Vérification de l'accord entre les modèles

        if details[0] == details[1] == tendance:
            accord = "Oui"
        else:
            accord = "Non"

        # Enregistrement du résultat

        resultats.append([
            code,
            ville,
            culture,
            VERDICTS[avant],
            VERDICTS[apres],
            tendance,
            *details,
            accord
        ])

    return resultats



# 7. Export des résultats au format CSV

def main():

    resultats = analyser(lire_base())

    fichier = RACINE / "preuves" / "decalage_zones.csv"

    fichier.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with fichier.open(
        "w",
        encoding="utf-8-sig",
        newline=""
    ) as sortie:

        writer = csv.writer(sortie, delimiter=";")

        writer.writerow([
            "INSEE",
            "Commune",
            "Culture",
            "1991-2020",
            "2021-2050",
            "Évolution",
            "Évolution MRI",
            "Évolution CMCC",
            "Même tendance pour les deux modèles"
        ])

        writer.writerows(resultats)

    # Affichage du bilan général

    bilan = Counter(r[5] for r in resultats)

    print("\n===== DÉCALAGE DES ZONES DE CULTURE =====")

    print("Combinaisons étudiées :", len(resultats))

    print("Améliorations :", bilan["Amélioration"])

    print("Dégradations :", bilan["Dégradation"])

    print("Situations stables :", bilan["Stable"])

    print("\nFichier créé :", fichier)


if __name__ == "__main__":
    main()