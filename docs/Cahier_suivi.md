# Cahier de suivi — Équipe 5

SAÉ 3.01 « Climat & Cultures »

## Semaine 39 — Exploration & découverte

**Fait :**
- Exploration détaillée de l'API Open-Meteo Climate sur la commune de Lille (50,60 / 3,10) :
  - Test 1 : premier appel réussi (température max/min, précipitations) sur 1950-2050
  - Test 2 : élargissement à toutes les variables disponibles → ET0 non fournie par l'API
  - Test 3 : comparaison de deux modèles climatiques (MRI_AGCM3_2_S vs EC_Earth3P_HR) sur
    2023 → écarts significatifs (jusqu'à 30 jours de gel d'écart, 17 jours de forte chaleur
    d'écart)
  - Test 4 : comparaison Lille vs Briançon (même modèle) → contraste net (145 jours de gel à
    Briançon contre 6 à Lille)
- Lecture du glossaire et du document sur les modèles climatiques

**Bloquants rencontrés :**
- Limite de requêtes API horaires atteinte pendant le Test 3 → résolu en attendant la
  réinitialisation

**Décisions / constats pour la suite :**
- Le choix du modèle climatique et celui de la commune changent significativement les
  indicateurs → confirme la nécessité d'une approche multi-modèles et d'un traitement par
  commune
- L'ET0 devra être calculée manuellement (méthode Hargreaves)
- Le rate limit de l'API doit être anticipé côté DEV (système de cache)

## Semaine 40 — Rendu J1

**Fait :**
- Référentiel des 10 cultures sourcé et complété (chaque seuil agronomique a une source citée)
- Sources croisées via FAO ECOCROP, Arvalis, INRAE, IFV, IVES selon les cultures
- Document d'analyse finalisé : besoin reformulé, personas, backlog priorisé, critères de
  faisabilité, dimensions identifiées
- Journal IA annexé (usages de l'IA déclarés et justifiés)
- Tag Git `jalon-1`
- Coordination finale avec le pôle DEV (maquettes IHM, test API client, architecture)

**Points de vigilance identifiés :**
- Certaines valeurs du référentiel initial (GDD colza, GDD vigne) ne sont pas confirmées
  telles quelles par les sources trouvées — recoupement nécessaire, conforme à
  l'avertissement de l'énoncé qu'il n'existe pas de base officielle unique

## Semaine 41 — Modélisation & contrat d'interface (J2.1)

**Fait :**
- Schéma en étoile conçu : une table de faits `fact_indicateur` au centre, reliée à 4
  dimensions (`dim_commune`, `dim_culture`, `dim_temps`, `dim_modele`)
- Granularité fixée : commune × culture × horizon × modèle ; indicateurs stockés en colonnes
  dans la table de faits (pas de dimension « indicateur »)
- Horizons retenus : deux périodes de 30 ans, 1991-2020 (référence) et 2021-2050 (projection),
  l'API Open-Meteo s'arrêtant à 2050
- Contrat d'interface écrit (`CONTRAT-INTERFACE.md`) : format des séries (DEV → DATA :
  `id_commune, date, t_min, t_max, t_moy, precip`) et du module de calcul (DATA → DEV)
- Côté DEV : architecture applicative (front / back) et choix techniques justifiés

**Bloquants rencontrés :**
- Aucun bloquant technique ; la difficulté a été de trancher le contenu exact du contrat
  (trois points restés ouverts, à décider à deux pôles)

**Décisions / constats pour la suite :**
- Exactement 4 dimensions : on évite une dimension « indicateur » qui compliquerait les
  jointures pour un gain faible
- Contrat figé tôt pour que DEV et DATA avancent en parallèle sans s'attendre

## Semaine 42 — Création de la base (J2.2)

**Fait :**
- Script de création `script_création.sql` : 5 tables sur la base `bddsae_agri` d'AlwaysData,
  avec clés primaires, clés étrangères et contraintes de cohérence ; script rejouable sans risque
- `dim_temps` : 12 périodes (2 horizons de 30 ans + 10 décennies de 1951-1960 à 2041-2050)
- `dim_modele` : les 7 modèles de la documentation Open-Meteo, avec une colonne `actif`
- Base déployée sur AlwaysData et partagée par toute l'équipe (une seule base, pas de copies
  locales désynchronisées), vérifiée dans phpMyAdmin
- Référentiel cultures/seuils enrichi : chaque seuil rattaché à un lien vers sa source
- Côté DEV : conception du client API (endpoints, erreurs, cache), plan de tests, et export d'un
  échantillon de séries réelles au format du contrat

**Bloquants rencontrés :**
- `LOAD DATA` interdit dans phpMyAdmin (erreur #2068) → remplacé par des `INSERT` générés à
  partir des CSV d'amorçage

**Décisions / constats pour la suite :**
- EC_Earth3P_HR marqué inactif dans `dim_modele` (il a déjà renvoyé des données vides)
- Les séries brutes ne sont pas stockées en base : le back-end les récupère via l'API puis ne
  conserve que les indicateurs calculés

## Semaine 43 — Requêtes, RGPD & jeu de test (J2.3)

**Fait :**
- Chargement des dimensions contrôlé par des `COUNT(*)` : 16 communes, 10 cultures, 12 périodes,
  7 modèles
- Test de la table de faits : une ligne de test (Lille, maïs grain, 1991-2020) relue par une
  jointure avec les 4 dimensions ; insertion d'un fait pour une commune inexistante refusée
  par la clé étrangère (erreur 1452) ; ligne de test supprimée ensuite
- Premier module de calcul `indicateurs.py` : jours de gel, jours de stress thermique, GDD
  (plafond de 30 °C pour le maïs), bilan hydrique (ET0 estimée par Hargreaves), moyennes par
  année puis sur l'horizon
- `generer_series_test.py` (fausses séries au format du contrat) et `test_indicateurs.py`
  (11 tests comparés à des calculs faits à la main, dont valeur manquante et série vide)
- Conception RGPD (données personnelles, protection, effacement)
- Côté DEV : maquettes IHM finalisées et documentation de conception
- Journal IA mis à jour

**Bloquants rencontrés :**
- Aucun bloquant majeur

**Points de vigilance identifiés :**
- Les fenêtres de campagne (ex. mars-mai pour le gel) sont des choix d'équipe, pas des valeurs
  sourcées : à indiquer clairement dans la documentation

## Semaine 44 — Toussaint

- Coupure, aucun travail prévu.

## Semaine 45 — Rendu J2

**Fait :**
- Relecture à froid du modèle et du contrat d'interface après la coupure
- Jeu de test complété sur les cas limites : valeur manquante, année sans gel, entrées
  invalides
- Document de conception complet et cohérent
- Tags Git `jalon-2` posés
- Rendu J2 déposé

**Points de vigilance identifiés :**
- Le seuil de gel (< ou ≤) n'était pas encore tranché par écrit → à traiter au retour du J2
- Le contrat d'interface n'avait ni numéro de version ni date

## Semaine 46 — Brancher les tuyaux (J3.1)

**Fait :**
- Dimensions peuplées vérifiées par `SELECT` : 10 cultures, 16 communes, 12 périodes, 7 modèles,
  avec l'explication de chaque effectif (périmètre fixé en trace commune, communes
  représentatives de climats contrastés, 2 horizons + 10 décennies, 7 modèles Open-Meteo)
- Table de test `serie_climat` au format du contrat, chargée avec l'échantillon réel
  `series-reel-MRI_AGCM3_2_S.csv` fourni par le pôle DEV (Lille et Reims, 2000-2003 et
  2040-2043)
- Première requête en étoile : jours de gel du maïs grain en avril-mai par commune et par
  année, vérifiée à la main (Reims 2003 : 3 jours de gel, le 17, 18 et 22 avril) ; Lille à 0
  jour, cohérent avec une température minimale de 0,2 °C sur la fenêtre
- Côté DEV : client API opérationnel (`openmeteo_client.py`) avec gestion des erreurs, des
  timeouts et cache

**Bloquants rencontrés :**
- Import CSV dans phpMyAdmin : la ligne d'en-tête a été importée comme une donnée
  (`id_commune = 0`, date `0000-00-00`), détectée par un `COUNT(*) GROUP BY` (5 117 lignes au
  lieu de 5 116) → supprimée avec un `DELETE`, sans réimporter pour éviter les doublons

**Décisions / constats pour la suite :**
- Contrôler un chargement par des requêtes plutôt que se fier au message de succès
- Le calcul complet des indicateurs se fait en Python : la requête en étoile prouve la
  jointure, pas le calcul

## Semaine 47 — Premier indicateur (J3.2)

**Fait :**
- Test hors ligne du module de calcul : `generer_series_test.py` puis `test_indicateurs.py`,
  16 tests réussis (GDD avec plafond, seuil de gel strict, fenêtres de campagne, bilan hydrique,
  valeurs manquantes, campagnes incomplètes, cas d'erreur)
- Identifiants des 4 dimensions relevés en base avant toute écriture (maïs grain, MRI_AGCM3_2_S,
  Lille et Reims, périodes 2001-2010 et 2041-2050)
- `calcul_gel.py` : lit `serie_climat`, appelle `indicateurs.py` et écrit dans `fact_indicateur`
  par requêtes paramétrées, relançable sans doublon (`ON DUPLICATE KEY UPDATE`) ; identifiants
  de connexion dans un `.env` exclu de Git
- Premiers faits en base relus par une jointure sur l'étoile complète ; `nb_annees_calculees`
  enregistré (3 et non 10) pour ne pas faire passer 3 années pour une décennie
- Côté DEV : navigation de base et écran de sélection commune × culture
- Correction du J2 : décision sur le seuil de gel écrite dans `Décisions_data.md` (strict, `<`),
  impact mesuré sur Reims ; script SQL rejoué sur une base vide de test (`bddsae_test`) ;
  référentiel sourcé en base ; `CONTRAT-INTERFACE.md` en version 1.0 (20/11/2026) ; archive
  générée avec `git archive` (61 fichiers, aucun `.env`) ; tags `J2` et `Correction de Jalon-2`
  poussés

**Bloquants rencontrés :**
- Erreur de type sur les valeurs `DECIMAL` renvoyées par la base → converties en nombres
  flottants avant le calcul

**Points de vigilance identifiés :**
- Échantillon trop petit (2 communes, 3 années par période, 1 modèle) : la chaîne fonctionne
  mais aucune tendance climatique ne peut être conclue
- À prévoir : un second modèle climatique pour mesurer l'incertitude

## Semaine 48 — Rendu J3 (MVP)

**Fait :**
- Précalcul de la grille complète dans `fact_indicateur` : 16 communes × 5 cultures (blé
  tendre, orge, colza, maïs grain, vigne) × 2 horizons × 1 modèle (MRI_AGCM3_2_S) = 160 faits
- Application déployée sur AlwaysData (API Flask + base MariaDB `bddsae_agri`) : on choisit une
  commune et une culture, on voit les jours de gel lus en base
- Correction des bugs constatés sur le site déployé : messages « Réessayer » à tort, périodes
  bloquées sur « Chargement… », impossibilité de choisir une commune pour les favoris
- Vérification des valeurs affichées : séries réelles retéléchargées et recalculées avec le même
  code (`verifier_grille.py`) → 160 faits sur 160 identiques à la base, et jours de gel
  renvoyés par l'API identiques à la base sur les 160 combinaisons ; rapport
  `rapport_verification.md`
- Fiche DATA complétée (J3.3), fiche de revue de sprint, plan de continuité et journal IA
  individuel préparés pour le rendu

**Bloquants rencontrés :**
- Première comparaison base / recalcul : 1 277 écarts, causés par le test lui-même (séries
  absentes pour 14 communes sur 16, échantillon Lille/Reims trop court) et non par la base →
  test refait avec les séries complètes de chaque commune
- Quota de l'API Open-Meteo atteint pendant les téléchargements → séries mises en cache en JSON
  pour ne pas les retélécharger

**Décisions / constats pour la suite :**
- Quelques jours de température incohérents écartés avant calcul (relevés pour Brest et
  Montpellier)
- La vérification prouve la reproductibilité et la cohérence base / API, pas la justesse des
  formules, qui reste portée par `test_indicateurs.py`
- Cultures sans faits à ce stade : betterave sucrière, pomme de terre, soja, tournesol, olivier
- Reste à faire pour J4 : second modèle climatique, indicateurs multiples exposés par l'API
  (GDD, stress thermique, bilan hydrique), validation des seuils de verdict affichés