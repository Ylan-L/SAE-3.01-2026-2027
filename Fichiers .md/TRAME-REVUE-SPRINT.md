# 🔁 Revue de sprint — Équipe 5 « AgriFuture » — Sprint n° `1`

> **SAÉ 3.01 « Climat & Cultures »** — une fiche par revue (J3 et J4). À conserver dans le dépôt Git.

- **Période :** `10/09/2026 - 01/12/2026`
- **Présents :** `Adam Murdakhaiev / Ylan Leang / Thenujan Nanthakumar / Adrien Garrigon-Viramoutou`

## 1. Objectifs prévus pour ce sprint
- `Avoir une base de données relationnelle fonctionnelle, exploitable par le pôle DEV, et calculer un indicateur (les jours de gel) pour chaque culture afin que le pôle DEV puisse l'utiliser.`
- `Avoir une application web fonctionnelle, déployée sur AlwaysData, qui affiche l'indicateur calculé et permet une navigation simple (choix d'une commune et d'une culture).`

## 2. Réalisé

**💻 Pôle DEV**
- Fait : `Déploiement de l'application sur AlwaysData (API Flask + base MariaDB) / Appel réussi à l'API Open-Meteo avec export d'un échantillon de séries réelles / Maquettes IHM transformées en pages web (explorer, carte, comparer, compte…) / Affichage des jours de gel par commune et par culture, lus dans la base`
- En cours / non fait : `Affichage de plusieurs indicateurs (GDD, stress thermique, bilan hydrique), prévu pour le jalon 4. Quelques bugs d'interface ont été corrigés après les tests sur le site déployé ; d'autres peuvent rester.`

**📊 Pôle DATA**
- Fait : `Calcul de l'indicateur « jours de gel » (module indicateurs.py, 16 tests) / Base peuplée : 16 communes, 10 cultures, 12 périodes, 7 modèles / Précalcul de 160 faits dans fact_indicateur (16 communes × 5 cultures × 2 horizons, modèle MRI_AGCM3_2_S) / Vérification : les 160 faits recalculés à partir des séries réelles sont identiques à la base, et l'API renvoie les mêmes valeurs que la base`
- En cours / non fait : `5 cultures sans faits pour l'instant (betterave, pomme de terre, soja, tournesol, olivier) / second modèle climatique pour comparer l'incertitude`

**👥 Intégration commune**
- `On choisit une commune et une culture sur le site en ligne, et on voit le nombre de jours de gel pour la période de référence et la projection. La valeur affichée vient de fact_indicateur et a été vérifiée (160 faits sur 160).`

## 3. Démonstration
- Ce qui a été montré : `Application accessible depuis n'importe quel navigateur / Base de données peuplée, avec les preuves (requêtes SQL et rapport de vérification du calcul).`
- Retour / remarques : `Le travail a été plus difficile que prévu à cause d'une équipe incomplète et d'une charge de travaux importante en parallèle.`

## 4. Obstacles & décisions
- Obstacles rencontrés : `Plusieurs membres de l'équipe ont été absents pendant ce sprint. Cela a obligé à redistribuer les