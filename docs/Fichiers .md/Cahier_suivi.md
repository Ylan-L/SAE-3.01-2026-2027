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

## Semaine 49 — Du premier bilan au sprint 2 (J4 · DATA)

**Fait**
- Nous avons repris les résultats du premier sprint pour préparer le J4. La grille de départ
  couvrait 16 communes, 5 cultures, 2 périodes et un seul modèle, soit 160 faits.
  Les jours de gel étaient déjà visibles dans l’application.
- Nous avons distingué les indicateurs déjà calculés en base de ceux que la route
  `/api/indicateurs` transmettait à l’interface. Ce bilan nous a permis de cibler les
  vérifications à faire avant d’afficher les autres indicateurs.

**Bloquants rencontrés**
- **Effectif réduit pendant le J4.** Nous étions six au démarrage du projet. Au cours du
  sprint 2, nous nous sommes retrouvés à deux ou trois membres actifs selon les périodes.
  La charge de travail s’est donc concentrée sur moins de personnes. Il est devenu plus
  difficile de mener en parallèle les contrôles en base, les tests, la rédaction des
  livrables et l’intégration avec le pôle DEV.

**Décisions pour le sprint 2**
- Nous avons donné la priorité aux calculs et à leur vérification. Pour chaque indicateur,
  l’objectif était de pouvoir expliquer la formule, reproduire un exemple à la main et
  comparer le résultat avec la base et l’application.
- Nous avons retenu deux périodes de 30 ans pour comparer les résultats des modèles,
  de 1991 à 2020 pour la référence et de 2021 à 2050 pour la projection.

## Semaine 50 — Enrichissement et contrôle de la grille (J4 · DATA)

**Fait**
- **Degrés-jours de croissance (GDD) et maturité.** Nous avons vérifié le calcul à la main,
  puis en SQL sur Lille et Reims. Les 5 tests de `test_gdd.py` ont réussi. Nous avons aussi
  vérifié la cohérence entre la chaleur accumulée et le pourcentage de maturité affiché.
- **Mise en ligne.** Nous avons complété la réponse de l’API avec les indicateurs manquants,
  notamment le stress thermique, la pluie saisonnière et le bilan hydrique. Nous avons
  comparé les valeurs en base avec celles de l’application pour le maïs grain à Toulouse.
- **Deux modèles et dix cultures.** Nous avons étendu la grille aux 10 cultures et ajouté
  `CMCC_CM2_VHR4` à `MRI_AGCM3_2_S`. Après un essai sur Lille sans écriture en base,
  nous avons contrôlé les **640 faits** attendus pour 16 communes × 10 cultures × 2 périodes
  × 2 modèles.
- **Qualité des données.** Le script `controle_qualite_faits.py` a comparé les 640 faits
  recalculés aux valeurs stockées. Le contrôle final n’a relevé aucun écart ni anomalie
  de valeur. Nous avons aussi vérifié le nombre d’années prises en compte par période.
- **Plausibilité.** À Toulouse, nous avons comparé les deux modèles à la réanalyse ERA5-Land
  sur 1991–2020. Les deux modèles donnent moins de jours de gel que la référence.
  CMCC donne davantage de jours au-dessus de 30 °C. Ce contrôle reste limité à une commune.
- **Décalage des zones de culture.** Le script `decalage_zones.py` compare les verdicts de
  viabilité entre les deux périodes. Sur les 160 couples commune-culture, nous obtenons
  **13 améliorations, 12 dégradations et 135 verdicts stables**. Les modèles indiquent la
  même évolution pour 129 couples et divergent pour 31. Nous avons conservé le détail dans
  [l’export CSV](../preuves/decalage_zones.csv). Les 32 tests de `test_decalage_zones.py`
  ont réussi.
- **RGPD.** Nous avons examiné les identifiants de session, les requêtes paramétrées et le
  stockage local des favoris et des préférences. Nous avons développé `purge_rgpd.py`
  pour traiter les sessions de plus de 30 jours et permettre l’effacement ciblé d’une session.
  Les 7 tests hors ligne ont réussi. La simulation n’a trouvé aucune ligne expirée.

**Bloquants rencontrés**
- Le premier comptage donnait 644 faits au lieu de 640. Les 4 lignes supplémentaires
  provenaient des essais du J3 sur Lille et Reims. Nous avons corrigé le contrôle pour
  distinguer ces essais des deux horizons de 30 ans.
- Certaines journées présentaient une température minimale supérieure à la maximale.
  Nous avons mesuré l’effet de leur exclusion sur les GDD et ajouté un test de ce cas.
- La confiance affichée pouvait être « Bonne » même lorsque les modèles donnaient des
  statuts différents. Nous avons plafonné la confiance à « Modérée » en cas de désaccord
  sur au moins un indicateur.
- La requête de purge initiale protégeait la valeur `REF` alors que les données de référence
  utilisent `global`. Nous avons corrigé cette exclusion et rétabli la condition sur les
  30 jours avant de vérifier le fonctionnement du script en simulation.

**Décisions et constats pour la suite**
- Nous avons consigné dans [le registre des décisions DATA](decisions_data.md) le traitement
  des journées incohérentes (nº 2), les seuils du verdict global (nº 3), le niveau de
  confiance (nº 4) et la comparaison des verdicts entre périodes (nº 5).
- Pour chaque période, nous calculons la moyenne des indicateurs des deux modèles avant
  d’appliquer les seuils du verdict. Nous comparons aussi les évolutions de chaque modèle
  séparément. Un verdict stable peut masquer une dégradation du bilan hydrique ou une
  hausse du stress thermique.

## Semaine 51 — Vérification des indicateurs et documentation (J4 · DATA)

*Point d’avancement au 14 décembre 2026.*

**Fait**
- **Bilan hydrique.** Nous avons vérifié le calcul des précipitations moins
  l’évapotranspiration de référence (ET0). Nous avons repris à la main un exemple à
  Toulouse, du calcul du rayonnement extraterrestre à sa conversion en millimètres d’eau.
  Les 7 tests de `test_bilan_hydrique.py` ont réussi, dont deux fondés sur des exemples
  du document FAO-56.
- **Choix de la température moyenne.** Pour le maïs grain à Toulouse, nous avons comparé
  la température moyenne fournie par Open-Meteo à la moyenne des températures minimale
  et maximale. L’écart maximal sur le bilan hydrique atteint 1,7 mm par saison, sans
  changement de verdict sur cet exemple. Nous avons documenté ce choix dans la décision nº 6.
- **Stress thermique.** Pour le maïs grain, le calcul du GDD plafonne la température
  maximale à 30 °C. Le compteur de stress utilise la température maximale d’origine et
  compte uniquement les jours où elle dépasse 35 °C. Nous avons vérifié cette distinction
  sur une semaine fictive, puis en SQL sur les données de Toulouse. Les 7 tests de
  `test_stress_thermique.py` ont réussi.
- **Résultats à Toulouse.** Entre 1991–2020 et 2021–2050, le nombre moyen de jours de
  stress par an pour le maïs grain passe de 6,6 à 12,4 avec MRI et de 6,8 à 16,9 avec CMCC.
  Le déficit hydrique moyen des deux modèles se creuse de 84,8 mm par saison.
- **Vérification d’ensemble.** La commande `python -m pytest -q tests/ scripts/test_purge_rgpd.py`
  a donné **96 tests réussis et 15 sous-tests réussis** sur la version du 14 décembre.
- **Livrables.** Nous avons mis à jour la [conception RGPD](Conception_RGPD_DATA.pdf)
  et réorganisé la [fiche DATA](Fiche_DATA.pdf) par jalon en conservant les captures,
  les tableaux et les liens. Les deux PDF sont disponibles dans le dépôt.

**Bloquants rencontrés**
- L’API Climate ne fournit pas directement l’ET0 pour les séries utilisées. Nous avons
  vérifié l’estimation par la méthode de Hargreaves en utilisant la latitude de la commune
  et le jour de l’année pour calculer le rayonnement.
- Les tests de purge utilisent un curseur simulé. La simulation sur la base n’a trouvé
  aucune session expirée, ce qui ne permet pas de constater une suppression effective.

**Points à suivre avec le pôle DEV**
- Vérifier sur une base de test qu’une session expirée est supprimée et que les sessions
  récentes et les faits `global` restent intacts.
- Vérifier les droits du compte utilisé par l’application, mettre la politique de
  confidentialité en accord avec le fonctionnement sans compte et examiner les conditions
  de mémorisation automatique du dernier choix.
- Préparer la revue du sprint 2 avec un exemple de désaccord entre modèles et préciser les
  limites de l’analyse. Les seuils de viabilité restent des choix d’équipe et les
  16 communes étudiées ne permettent pas de tracer des frontières agricoles précises.

## Semaine 51 — Bilan du sprint 2 du pôle DEV

*Point du 17 décembre 2026. Les rubriques suivent les objectifs des semaines 49 à 51.
Les corrections et les tests ci-dessous ont été intégrés à la branche main le 17 décembre,
à l’exception du correctif JavaScript sur la mémorisation encore en attente.*

### J4.1 — Fiabilité de l’application (objectif S49)

**Fait**
- Nous avons renforcé la validation des paramètres dans `app.py`. Le code INSEE reste
  une chaîne pour conserver les zéros initiaux, comme pour Briançon (05023).
  Un identifiant de culture nul ou négatif est rejeté avant toute connexion à MariaDB.
- Les erreurs des routes API sont renvoyées en JSON. Le navigateur distingue une saisie
  invalide (400), une combinaison absente (404) et une panne de connexion (503).
  Un bouton permet de réessayer après une interruption.
- Nous avons ajouté 21 tests Flask dans `tests/test_api_flask.py`. Ils simulent la
  connexion à la base et vérifient notamment les erreurs, la reprise et la lecture des valeurs.

**Bloquant et décision**
- La carte demandait les projections séparément pour les 16 communes. La nouvelle route
  `/api/carte` récupère les faits en un seul appel par culture, hors chargement des listes.
  Lors du changement de période, le navigateur réutilise la réponse sur la même page.
  Si l’appel échoue, il est retiré du cache pour permettre une nouvelle tentative.

### J4.2 — Affichage et incertitude (objectif S50)

**Fait**
- La page Choisir présente la moyenne et les bornes des modèles pour le gel, le stress
  thermique, le bilan hydrique et la maturité. Le détail de la maturité indique les GDD.
- Pour le maïs à Toulouse en 2021–2050, MRI donne 12,4 jours de stress par an et CMCC
  16,9. La moyenne affichée est de 14,7 jours. Seul CMCC dépasse le seuil de 15 jours.
  La confiance est donc plafonnée à « Modérée ». Cet indice ne donne pas une probabilité.
- La carte compare le verdict de chaque commune entre les deux périodes. Pour le blé
  tendre, Bordeaux passe de « Viable » à « À risque », Clermont-Ferrand suit le chemin
  inverse et Brest reste viable. Les 320 verdicts contrôlés dans le navigateur concordent
  avec le [CSV du pôle DATA](../../preuves/decalage_zones.csv).

**Bloquant et décision**
- À certaines largeurs, la quatrième carte se retrouvait seule sur une ligne. La grille
  affiche désormais une, deux ou quatre colonnes selon la largeur disponible. Les essais
  au clavier ont porté sur le menu mobile, les onglets du graphique et les communes de la carte.

### J4.3 — Mise en ligne et confidentialité (objectif S51)

**Fait**
- Une erreur 404 empêchait le chargement de la carte en ligne. Après rétablissement du
  service, la [requête pour la vigne](https://sae301-grp5.alwaysdata.net/api/carte?culture=9)
  a renvoyé 64 lignes distinctes, soit 16 communes × 2 horizons × 2 modèles.
- Les pages de confidentialité et de favoris décrivent l’utilisation sans compte.
  Les formulaires inactifs ont été retirés. Une option permet de demander la
  mémorisation du dernier choix.
- Le README, la conception DEV et le contrat d’interface ont été actualisés.
  Sur la version `0aa29c2`, la commande
  `python -m pytest -q tests/ scripts/test_purge_rgpd.py` a donné **117 tests et
  15 sous-tests réussis**, dont les 21 tests Flask.

**Bloquants rencontrés**
- L’équipe est passée de six membres au démarrage à deux ou trois membres actifs selon
  les périodes. La charge de développement, de vérification et de rédaction s’est
  concentrée sur les membres disponibles.
- Dans un navigateur vierge, le site enregistrait encore `af_choix` sans activation
  de la case. Les pages HTML avaient été mises à jour, mais les deux scripts associés
  manquaient dans le commit RGPD. Le contrôle Python ne couvre pas ce comportement.
- En chargeant les versions corrigées de `front/js/api.js` et `front/js/explorer.js`
  uniquement dans le navigateur de test, nous avons vérifié l’absence d’enregistrement
  par défaut, l’export JSON et l’effacement de `af_choix`, `af_memoire` et `af_favoris`.
  Cet essai concerne le stockage local. La purge des sessions MariaDB est indépendante.

**Correction et vérifications sur AlwaysData**
- Nous avons intégré les deux scripts corrigés dans le commit `615dd53`, puis vérifié
  le parcours sur [AgriFutur](https://sae301-grp5.alwaysdata.net/) après déploiement.
  Dans un profil vierge, aucun choix n’est enregistré par défaut. En cochant la case
  pour Toulouse, le code INSEE `31555` apparaît dans le stockage local. Il disparaît
  quand on décoche la case.
- Nous avons ajouté le maïs à Toulouse aux favoris et retrouvé la culture dans le
  fichier JSON exporté. Annuler l’effacement conserve les données. Après confirmation
  et rechargement, les trois clés d’AgriFutur ont disparu. La clé témoin ajoutée pour
  le test est restée en place.
- Sur le commit `a1b2d3d`, les **117 tests et 15 sous-tests** ont de nouveau réussi.
  Les résultats et les captures figurent dans la [fiche DEV du J4](../PDF_du_projet/Fiche_DEV_J4.pdf)
  ajoutée au commit `4670e5d` (pages 5 et 6).

**Points à suivre avant le rendu**
- Confirmer avec l’encadrement le périmètre sans compte. Vérifier les mentions légales,
  les droits SQL et les conditions de conservation des journaux de l’hébergeur.
- Après la réunion, compléter la [revue du sprint 2](REVUE-SPRINT-2.md) avec la date,
  les participants, leurs retours et la répartition des tâches reprises par l’équipe.
- Finaliser le journal IA commun et déposer les journaux individuels.
- Vérifier l’absence de secrets dans l’archive de rendu, y compris les archives
  imbriquées, puis poser le tag `jalon-4` sur la version validée par l’équipe.
