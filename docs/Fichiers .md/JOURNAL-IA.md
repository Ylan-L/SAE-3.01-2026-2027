# 📓 Journal d'usage de l'IA — Équipe `5`

> **SAÉ 3.01 « Climat & Cultures »** — à tenir **au fil de l'eau**, versionné dans le dépôt Git, annexé au livrable final.
> Membres : Adrien GARRIGON-VIRAMOUTOU, Thenujan NANTHAKUMAR, Samuel MIHAILA, Ylan LEANG, Adam MURDAKHAIEV, Nabil MERZOUK

## Rappel express des règles
- L'IA est un **copilote, pas un sous-traitant**. 🔑 *« Si tu ne peux pas l'expliquer, tu ne peux pas le rendre. »*
- **Tout outil est autorisé** (Claude fourni, ChatGPT, Gemini, Copilot…) — **à condition d'être déclaré**.
- **Une ligne par usage significatif** (code/requête/texte intégré, debug qui change la solution, choix orienté, tests, refactor).
- **Nominatif** : chaque ligne identifie son auteur.
- **Jamais** de données personnelles dans les prompts.
- La colonne **Justification** est le cœur : *pourquoi* + ce que vous avez **vérifié / corrigé / testé**.

---

## ⌨️ Déclaration permanente — assistants ambiants

> **À remplir en J0, une fois pour toutes.** Un assistant d'autocomplétion (Copilot, Tabnine, IA intégrée à l'IDE…) produit des suggestions **en continu** : impossible de les journaliser une par une. On le déclare donc **globalement** ici.
> ⚠️ La règle d'or continue de s'appliquer : ce que vous intégrez, vous devez savoir l'expliquer.

| Équipier | Outil ambiant utilisé | Où (IDE / éditeur) | Depuis quand |
|---|---|---|---|
| Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (Web) | IDE VSCODE | 30/09/2026 |
| Thenujan NANTHAKUMAR | Haiku 4.5 | VS Code| 17/10/2026 |
| Samuel MIHAILA | [à compléter ou « Aucun »] | | |
| Ylan LEANG | GitHub Copilot | VS Code | Fin 2025 |
| Adam MURDAKHAIEV | Haiku 4.5 / Chat GPT  | VS Code| 05/10/2026 |
| Nabil MERZOUK | [à compléter ou « Aucun »] | | |

*Aucun assistant ambiant utilisé ? Écrivez-le explicitement : « Aucun » — une case vide n'est pas une déclaration.*

---

## Journal

| Date | Équipier | Outil/modèle | Tâche / contexte | Prompt (résumé) | Sortie IA | Gardé/modifié/rejeté | Justification (vérif. / correction / test) | Tokens (≈) |
|---|---|---|---|---|---|---|---|---|
| 30/09/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Maquette IHM : lister le contenu du site | « Liste ce qu'on doit mettre dans le projet, d'après les documents fournis » (énoncé, présentations, feuille de route, note sur les indicateurs, cahier de réponses) | Liste structurée (écrans, indicateurs, règles d'esprit critique, RGPD, priorités) + fichier Word | `[gardé / modifié]` | `[Ce que tu as comparé à l'énoncé §2-§6, ce que tu as ajouté / retiré / corrigé]` | ~30 000 |
| 30/09/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Rendre la liste lisible par l'équipe | « Simplifie pour des étudiants, en check-list » | Version courte à cocher (6 écrans, 4 indicateurs, 5 règles) | `[gardé / modifié]` | `[Vérifié : vocabulaire « projection », cohérence avec le backlog]` | ~3 000 |
| 30/09/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Découper le site en pages | « Une fiche par page, avec TOUTES les pages nécessaires » | Plan de 16 pages (rôle, contenu à cocher, navigation, priorité) + fichier Word | `[gardé / modifié]` | `[Pages ajoutées / retirées, vérification avec la maquette HTML réalisée]` | ~7 000 |
| `[date]` | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Nom du site | « 26 noms et slogans » | 26 propositions | `[rejeté / gardé]` | `[Ex. : nom final AgriFutur choisi par l'équipe, non issu de la liste. À confirmer]` | ~800 |
| 17/10/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | J2 DEV : plan du document de conception | Capture de l'énoncé J2 : « aide-moi à rendre ça ce soir » | Plan : architecture, client API, cache, erreurs, plan de tests | `[gardé / modifié]` | `[Comparé à la capture et à l'énoncé §6]` | ~4 000 |
| 17/10/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Analyse du dépôt Git + écarts + script d'export | Envoi du zip du dépôt | Bilan fait/manquant ; écarts relevés (id_commune ≠ INSEE, comptes en « Won't have » vs maquette, modèle par défaut EC-Earth3 dans la maquette, horizons ≠ dim_temps) ; correction de deux conseils précédents de l'IA ; script `exporter_echantillon.py` | `[gardé / modifié]` | `[Chaque écart vérifié dans les fichiers : communes-reference.csv, indicateurs.py, script_création.sql, document_analyse.md, PDF de la maquette. Script lancé ? résultat ?]` | ~28 000 |
| 17/10/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Livrables J2 : liste de ce qu'il faut rendre, contrat d'interface, plan du document de conception | « Qu'est-ce que je dois rendre ? » puis liste officielle des livrables | Bilan par rapport au dépôt, structure du zip, `CONTRAT-INTERFACE.md`, plan de `CONCEPTION-DEV` | `[gardé / modifié]` | `[Contrat relu avec DATA ? texte adapté à votre stack ?]` | ~4 500 |
| 17/10/2026 | Adrien GARRIGON-VIRAMOUTOU | Claude Sonnet 5.5 (claude.ai) | Mise en forme du journal d'usage (gabarit) | Envoi du gabarit `JOURNAL-IA.md` | Brouillon de journal | `[modifié]` | `[Champs complétés et corrigés par moi]` | ~2 500 |
| 05/10/2026 | Adam | Haiku 4.5 | Test de la clé A et du script d'empreinte Explique en 3 phrases ce qu'est une base de données relationnelle | (question par défaut du script) | Définition d'une BDD relationnelle | **rejeté** (juste un test, pas intégré au projet) | Vérifié que la clé est bien vue et que le comptage de tokens s'affiche | 172 |
| 12/10/2026 | Adam | Haiku 4.5 | Comprendre le schéma en étoile avant de modéliser la BDD (SAÉ) | « Explique en quelques phrases ce qu'est un schéma en étoile, avec un exemple simple » | Définition (table de faits centrale + tables de dimensions) et exemple d'une boutique : faits = ventes ; dimensions = produit, temps, client, magasin ; schéma exemple | **gardé** (compris, non copié dans le livrable) | Comparé à quelque recherche que j'ai fait ; je vais relié cela à notre propre schéma (dim_commune, dim_culture, Fact_Indicateur) pour vérifier que j'ai compris le rôle de chaque table | 336 |
| 17/11/2026 | Adam | Haiku 4.5 (API, script poc-empreinte-ia.py) | Savoir écrire et lancer un SELECT dans phpMyAdmin pour la base bddsae_agri | « Explique-moi en quelques phrases comment faire un SELECT sur phpMyAdmin » | Deux méthodes (interface graphique « Parcourir », onglet SQL) avec des exemples génériques (`ma_table`, `utilisateurs`) | **gardé** (compris, exemples non copiés tels quels) | [À CONFIRMER avant rendu : testé un SELECT dans l'onglet SQL sur bddsae_agri (ex. `SELECT * FROM dim_commune`) ; exemples génériques adaptés à nos tables.] | 317 (entrée 26 / sortie 291) |
| 01/12/2026 | Adam | Haiku 4.5 (compte API fourni) | Comprendre l'erreur 429 rencontrée pendant le pré-calcul de la grille (Sprint 1) | « Explique en quelques phrases ce que signifie l'erreur 429 d'une API et comment un programme doit réagir » | Définition (trop de requêtes en peu de temps) et conseils : attendre (`Retry-After`), backoff exponentiel, réduire la fréquence, mettre en cache | **gardé** (compris, non copié dans le livrable) | Relié à notre cas réel : le client du pôle DEV réessaie plusieurs fois avec des pauses, puis s'arrête avec une erreur 429 ; nous avons attendu avant de relancer, et le cache disque a évité de redemander les communes déjà récupérées | 340 |
| 01/12/2026 | Adam | Haiku 4.5 (compte API fourni) | Vérifier ma méthode de calcul de la moyenne de jours de gel sur 30 ans | « Explique en quelques phrases comment calculer une moyenne de jours de gel par an sur 30 ans à partir de données journalières » | Compter chaque année les jours où la température minimale est ≤ 0 °C, additionner, puis diviser par 30 | **modifié** (principe gardé, détails rejetés) | Comparé à notre `indicateurs.py` : le principe (compter par année puis faire la moyenne) est le même, mais la réponse est trop simple. Chez nous, un jour de gel est un jour où `t_min` est strictement inférieur au seuil de gel de la culture (pas ≤ 0 °C), compté sur la fenêtre de campagne de la culture (pas l'année civile), et on divise par le nombre de campagnes utilisables (`nb_annees_calculees`, contrôlé en SQL : 30 pour le maïs). Vérifié à la main sur Reims (1, 1 et 3 jours, soit 5 / 3 ≈ 1,7 par an) | 241 |
| 01/12/2026 | Adam | Haiku 4.5 (compte API fourni) | Expliquer dans ma fiche le rôle du cache disque du client Open-Meteo | « Explique en quelques phrases ce qu'est un cache disque pour les réponses d'une API et à quoi il sert » | Définition d'un cache disque, quatre usages (performances, charge, bande passante, continuité) et un exemple de site météo | **gardé** (compris, non copié dans le livrable) | Relié à notre client `openmeteo_client.py` : une série déjà récupérée est relue sur le disque au lieu d'être redemandée à l'API, ce qui a permis de reprendre le pré-calcul après l'erreur 429 sans refaire les communes déjà obtenues | 288 |
| 01/12/2026 | Adam | Haiku 4.5 (compte API fourni) | Même question que la ligne précédente (cache disque), relancée | Identique à la ligne précédente | Sortie identique à celle de la ligne précédente | **rejeté** (doublon) | Aucune nouvelle information ; l'appel a bien eu lieu, donc ses tokens sont comptés dans le total | 288 |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - GDD du maïs | Quel est l’effet du plafond de 30 °C ? | 16 °C·j avec plafond, 20 sans. | **gardé** | Avec 14 et 38 °C, le calcul donne (14 + 30) / 2 − 6 = 16, comme dans le test du plafond. | 459 (entrée 159 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Données incohérentes | Faut-il ignorer ou inverser les températures ? | Risque de biais et inversion possible. | **modifié** | Sur 22 099 jours, 806 sont incohérents. La cause étant inconnue, nous les écartons sans inverser les valeurs (décision nº 2). | 461 (entrée 161 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Contrôle de la grille | Pourquoi 644 lignes au lieu de 640 ? | Limites de COUNT(*) et requête incomplète. | **modifié** | Le script vérifie les 640 combinaisons attendues et compte à part les 4 lignes de test du J3. | 470 (entrée 170 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Confiance | Comment interpréter le désaccord entre MRI et CMCC ? | Exemple de changement de statut près du seuil. | **gardé** | À Toulouse, 12,4 et 16,9 jours encadrent le seuil de 15. La confiance est plafonnée à « Modérée » (décision nº 4). | 489 (entrée 189 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Zones de culture | Deux modèles stables peuvent-ils donner une dégradation globale ? | Statuts individuels stables et moyenne initiale de 1 jour de gel. | **complété** | La moyenne passe de 1 à 1,5 jour et franchit le seuil. Ce cas est vérifié dans test_decalage_zones.py. | 507 (entrée 207 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Bilan hydrique | Pourquoi multiplier le rayonnement par 0,408 ? | Conversion de l’énergie en équivalent d’eau. | **complété** | Le calcul donne 16,596 mm/j, puis une ET0 de 3,959 mm/j. Avec 5 mm de pluie, le bilan vaut +1,041 mm. | 525 (entrée 225 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Stress thermique | Combien de jours dépassent 35 °C sur sept jours ? | Trois jours à 36, 38 et 40 °C. | **gardé** | Le seuil est strict. Le test exclut 35 °C et le plafond du GDD ne s’applique pas au stress. | 454 (entrée 154 / sortie 300) |
| 14/12/2026 | Adam | Haiku 4.5 (compte API fourni) | J4 - Purge RGPD | Vérifier la limite de 30 jours et la protection de global. | Doutes sur la date limite et les dates nulles. | **corrigé** | À exactement 30 jours, la ligne reste en base. Le schéma interdit les dates nulles et la requête exclut global. | 489 (entrée 189 / sortie 300) |
| 14/12/2026 | Adam | ChatGPT / Codex | Décalage des cultures | Préparer le script et les tests des verdicts. | Calcul, export CSV et cas limites. | **modifié** | 32 tests réussis. L’export contient 13 améliorations, 12 dégradations et 135 verdicts stables. | non mesurable |
| 14/12/2026 | Adam | ChatGPT / Codex | Tests Python | Résoudre les erreurs d’import. | Lancer python -m pytest depuis la racine. | **gardé** | Les tests trouvent les modules scripts et agrifutur. | non mesurable |
| 14/12/2026 | Adam | ChatGPT / Codex | Bilan hydrique | Expliquer Hargreaves et préparer les tests. | Calcul de l’ET0 et exemples de vérification. | **modifié** | 7 tests réussis, dont deux exemples de la FAO-56. | non mesurable |
| 14/12/2026| Adam | ChatGPT / Codex | Stress thermique | Distinguer le GDD du stress et tester le seuil. | Cas limites et explication des résultats SQL. | **modifié** | 7 tests réussis avec la température maximale d’origine. | non mesurable |
| 14/12/2026 | Adam | ChatGPT / Codex | Conception RGPD | Relire la fiche et préciser les contrôles. | Propositions de texte sur les sessions et la purge. | **modifié** | Les 7 tests simulés ne prouvent pas un effacement réel en base. | non mesurable |
| 17/10/2026 | Thenujan NANTHAKUMAR | claude-haiku-4-5 | Préparation des tests de test_indicateurs.py | Propose 5 cas limites pour tester une fonction qui compte les jours de canicule. | Proposition de 5 cas limites avec des exemples de tests Python | **Gardé** | Les cas proposés constituent des pistes pour compléter les tests de la fonction. Leur pertinence doit être vérifiée par rapport à son fonctionnement réel. | ~330 (entrée 30 / sortie 300) |
| 24/11/2026 | Thenujan NANTHAKUMAR | claude-haiku-4-5 | Comprendre le lien entre les pôles DATA et DEV pour travailler sur app.py | Comment relier le fonctionnement entre la partie DATA et la partie DEV en Python ? | Présentation de plusieurs approches pour connecter les traitements DATA et DEV | **Modifié** | Les explications ont servi de base de compréhension. Les solutions doivent être adaptées aux modules et aux contrats d'interface réellement utilisés dans le projet. | ~327 (entrée 27 / sortie 300) |
| 24/11/2026 | Thenujan NANTHAKUMAR | claude-haiku-4-5 | Comprendre le fonctionnement d'une API REST | Peux-tu expliquer simplement le fonctionnement d'une API REST ? | Explication du rôle d'une API REST et des échanges entre applications | **Gardé** | Explication utilisée pour comprendre le principe des échanges avec un service externe. Aucun code directement repris dans le projet. | ~328 (entrée 28 / sortie 300) |
| 24/11/2026 | Thenujan NANTHAKUMAR | claude-haiku-4-5 | Comprendre la gestion des erreurs lors d'un appel API | Comment gérer proprement les erreurs lors d'un appel API en Python ? | Présentation de la gestion des erreurs avec try-except et des bonnes pratiques | **Modifié** | Les principes proposés sont utiles, mais les exemples doivent être adaptés à notre client Open-Meteo qui utilise urllib. | ~325 (entrée 25 / sortie 300) |
| 24/11/2026 | Thenujan NANTHAKUMAR | claude-haiku-4-5 | Préparer les tests d'une fonction de récupération de données météorologiques | Quels tests simples peut-on réaliser sur une fonction qui récupère des données météorologiques ? | Proposition de tests de réussite et de cas d'erreur pour une fonction météo | **Modifié** | Les propositions servent de pistes pour préparer les tests. Elles doivent être adaptées aux fonctions réellement présentes et exécutées pour confirmer leur validité. | ~333 (entrée 33 / sortie 300) |
| 25/11/2026 | Ylan LEANG | Claude-haiku-4-5 | Test de la clé API | Définition d'un GDD | Définition d'un GDD	| **rejeté** (juste un test, pas intégré au projet) | Vérifier que l'appel fonctionne et que le comptage de tokens s'affiche | 117 |
*(Ajoutez autant de lignes que nécessaire — notamment celles des autres membres de l'équipe.)*

---

## 🌱 Synthèse environnementale (à compléter pour le rendu final)

> Méthode et exemple de calcul : voir `17-poc-empreinte-ia.py`. Manier avec **esprit critique** (forte incertitude).

- **Total tokens** : ≈ 7 596 sur le compte API (5 836 pour Adam, 117 pour Ylan et ≈ 1 643 pour Thenujan). Environ 1 623 en entrée, 4 191 en sortie et 1 782 sans détail.
- **Énergie estimée** : ≈ 2,28 Wh (fourchette de 0,76 à 4,56 Wh)
- **CO₂e estimé** : ≈ 0,866 g (fourchette de 0,038 à 2,19 g)
- **Équivalence parlante** : ≈ 7,22 m en voiture thermique, à 120 g CO₂e/km.
- **Hypothèses retenues** : Haiku 4.5, 0,3 Wh pour 1 000 tokens (0,1 à 0,6) et 380 g CO₂e/kWh (50 à 480).
- **Périmètre de la mesure** : Le total provisoire couvre uniquement les appels API chiffrés. Les estimations de claude.ai
  > ℹ️ La colonne **Tokens** n'est renseignable que pour le compte API fourni. Un usage sur ChatGPT, Gemini ou Copilot n'expose pas ses tokens : **écrivez « non mesurable »** dans la colonne et dites-le ici. Annoncer ce qu'on n'a **pas** pu mesurer fait partie d'une mesure honnête — c'est valorisé, pas pénalisé.
- **Discussion de l'incertitude** : Le matériel et le lieu d’exécution sont inconnus. La consommation et les émissions varient donc selon les hypothèses du script.
- **Regard coût/bénéfice** : Les vérifications ont aidé à repérer des erreurs de calcul ou d’interprétation. Des questions ciblées limiteraient les réponses coupées et les relances.
