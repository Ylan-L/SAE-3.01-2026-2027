# 📓 Journal d'usage de l'IA — Équipe `AgriFutur (Equipe 5)`

> **SAÉ 3.01 « Climat & Cultures »** — à tenir **au fil de l'eau**, versionné dans le dépôt Git, annexé au livrable final.
> Membres : `[Thenujan NANTHAKUMAR]`
            `[Samuel MIHAILA]`
            `[Adrien GARRIGON-VIRAMOUTOU]`
            `[Ylan LEANG]`
            `[Nabil MERZOUK]`
            `[Adam MURDAKHAIEV]`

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
| `[Thenujan NANTHAKUMAR]` | *Claude AI* | *VS Code* | *17/09* |
| `[Thenujan NANTHAKUMAR]` | *Claude AI Version personnel Sonnet 5.5* | *Navigateur Chrome* | *Depuis début Jalon 4*  |
|  |  |  |  |

*Aucun assistant ambiant utilisé ? Écrivez-le explicitement : « Aucun » — une case vide n'est pas une déclaration.*

---

## Journal

| Date | Équipier | Outil/modèle | Tâche / contexte | Prompt (résumé) | Sortie IA | Gardé / modifié / rejeté | Justification (vérif. / correction / test) | Tokens (≈) |
|---|---|---|---|---|---|---|---|---|
| 17/10 | Thenujan | claude-haiku-4-5 | Test de la clé API | Dis bonjour en une phrase. | Salutation | Rejeté | Test de connexion, aucune sortie intégrée au projet | ~45 (entrée 16 / sortie 29) |
| 17/10 | Thenujan | claude-haiku-4-5 | Test de la clé API | Dis : « Es-tu prêt à commencer ? » | Réponse de Claude (non conservée) | Rejeté | Test de connexion, aucune sortie intégrée au projet | Tokens non relevés (erreur d'écriture du journal) |
| 17/10 | Thenujan | claude-haiku-4-5 | Utile pour test_indicateurs.py | Propose 5 cas limites pour tester une fonction qui compte les jours de canicule. | Proposition de 5 cas limites, avec exemples de tests Python | Gardé | Les cas proposés servent de pistes pour compléter les tests de test_indicateurs.py. | ~330 (entrée 30 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Test de connexion de Claude IUT dans le nouveau projet SAÉ 3.01 | Présente-toi en une phrase. | Présentation de Claude comme assistant IA créé par Anthropic | Gardé | Permet de vérifier si Claude répondait après un changement de dossier. | ~61 (entrée 17 / sortie 44) |
| 24/11 | Thenujan | claude-haiku-4-5 | Audit de l'avancement du pôle DEV avant le rendu J2 du 25 novembre 2026 | Présentation du projet SAÉ 3.01, de l'équipe et du rôle de responsable DEV | Claude confirme avoir compris le contexte du projet et se dit prêt à aider | Rejeté | La réponse était uniquement introductive et ne réalisait pas l'audit demandé. | ~350 (entrée 50 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Audit complet de l'avancement du pôle DEV | Demande d'audit de l'avancement du pôle DEV de la SAÉ 3.01 | Réponse introductive demandant des informations sur le projet | Rejeté | La réponse était incomplète et ne permettait pas d'évaluer l'avancement du pôle DEV. | ~351 (entrée 51 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Vérification technique initiale du pôle DEV avant le rendu J2 du 25 novembre 2026 | Présentation du contexte et demande d'analyse des fichiers DEV | Claude indique être prêt à analyser les fichiers DEV et demande leur transmission | Rejeté | Aucune analyse technique n'a été réalisée : Claude attendait les fichiers du projet. | ~521 (entrée 221 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Re-test de la vérification technique du pôle DEV | Même demande d'analyse des fichiers DEV que précédemment | Claude indique à nouveau être prêt à analyser les fichiers | Rejeté | Le résultat était identique au précédent et ne fournissait aucune vérification technique supplémentaire. | ~521 (entrée 221 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Comprendre le mécanisme de fonctionnement pour travailler sur app.py et tester son fonctionnement | Comment relier le fonctionnement entre la partie DATA et la partie DEV en Python ? | Présentation de plusieurs approches pour connecter les traitements DATA et DEV | Modifié | Les explications donnent des pistes de compréhension, mais doivent être adaptées à l'organisation réelle des modules et aux contrats d'interface du projet. | ~327 (entrée 27 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Comprendre le fonctionnement d'une API REST | Peux-tu expliquer simplement le fonctionnement d'une API REST ? | Explication du rôle d'une API REST et des échanges entre applications | Gardé | Explication utilisée pour mieux comprendre le fonctionnement d'une API et les échanges avec un service externe. | ~328 (entrée 28 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Comprendre la gestion des erreurs lors d'un appel API | Comment gérer proprement les erreurs lors d'un appel API en Python ? | Présentation de la gestion des erreurs avec try-except et des bonnes pratiques | Modifié | Les principes de gestion des erreurs sont utiles, mais les exemples doivent être adaptés à l'utilisation de urllib dans le client Open-Meteo. | ~325 (entrée 25 / sortie 300) |
| 24/11 | Thenujan | claude-haiku-4-5 | Préparer des tests sur une fonction qui récupère des données météorologiques | Quels tests simples peut-on réaliser sur une fonction qui récupère des données météorologiques ? | Proposition de tests de réussite et de cas d'erreur pour une fonction météo | Modifié | Les propositions constituent une base de réflexion. Les tests doivent être adaptés aux fonctions réellement présentes et exécutés pour confirmer leur validité. | ~333 (entrée 33 / sortie 300) |
| 13/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | Réorganisation par fonction : pytest recréait series_test.csv à la racine | « Après pytest, un series_test.csv réapparaît à la racine, pourquoi ? » | Diagnostic : pytest collecte les fichiers *_test.py, donc le générateur s'exécutait à l'import ; proposition d'une fonction generer(), d'une garde __main__ et d'une écriture dans data/ | Gardé | Vérifié : sortie du générateur identique à data/series_test.csv (cmp), date de modification du fichier racine contrôlée, pytest relancé (43 passed) ; fichier parasite supprimé seulement après la comparaison. Commits 9726cba et dc7338a | non mesurable |
| 13/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | .gitignore : la règle preuves/ ignorait tout le dossier | J'ai collé le contenu du .gitignore et demandé s'il était correct | Remplacement de preuves/ par preuves/grilles/serie_*.json et retrait de deux règles périmées | Gardé | Vérifié avec git check-ignore (nouveau JSON ignoré, nouveau rapport .md non ignoré) et git ls-files preuves (21 fichiers suivis) ; ancien fichier sauvegardé hors dépôt. Commit eb27775 | non mesurable |
| 13/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | Fusion de main : le test RGPD d'Adam échouait (ModuleNotFoundError purge_rgpd) | J'ai collé l'erreur de pytest | Explication : import écrit pour un autre mode de lancement ; lecture seule demandée avant toute modification | Gardé (1 import et 3 lignes de mode d'emploi) | J'ai lu le test avant de le modifier : faux curseur, aucune connexion à la base, suppression seulement avec --executer ; après correction 50 passed ; python -m scripts.purge_rgpd --help s'affiche ; logique d'Adam inchangée. Commit e9ee73a | non mesurable |
| 13/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | Front rangé en html/css/js | « Je souhaite réorganiser le front en html, css, js » | Plan : git mv, sed sur les balises link et script, routes Flask explicites à la place de la route fourre-tout, script de contrôle avec le client de test | Gardé | Vérifié avec le client de test Flask : 15 pages et 17 ressources en 200, /capture_maquette.zip en 404, page inconnue en 404 ; la seule erreur signalée était un faux positif de mon contrôle (du JavaScript dans compte.html), analysé et écarté ; 50 passed. Commit 641a5bd | non mesurable |
| 19/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | Mise à jour avec le travail d'Adam | « Comment être à jour sur le dossier GitHub ? » | git fetch en lecture seule, puis git pull --ff-only | Gardé | Liste des 14 commits et des 51 fichiers lue avant le pull ; pull sans fusion ; 117 passed ; chemins RGPD vérifiés intacts ; branche Branch_dev_J4 sans commit en plus de main | non mesurable |
| 19/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | Test de l'interface en local avant le rendu | Liste de contrôle : fourchette entre modèles, olivier, commune invalide, consentement | python app.py puis parcours dans le navigateur | Gardé | Journal du serveur : toutes les ressources en 200 ou 304, seul favicon.ico en 404 ; fourchettes entre les 2 modèles et confiance « Modérée » visibles ; olivier sans onglet Maturité ; 3 défauts relevés : graduations répétées de l'axe, phrase « restent stables » alors que la valeur baisse, commune invalide remplacée par Reims sans message | non mesurable |
| 19/12/2026 | Thenujan NANTHAKUMAR | Claude (session de code, modèle configuré claude-sonnet-5-5) | Tag jalon-4 | Question sur le planning J4 puis commandes de création du tag | Commandes git tag et git push du tag | Modifié | Tag posé avant le test d'interface, donc trop tôt ; contrôlé avec show-ref et ls-remote (commit 4f5d199) ; supprimé ensuite en local et sur GitHub (ls-remote vide le 20/12) pour être reposé sur le commit final | non mesurable |
*(Ajoutez autant de lignes que nécessaire.)*

---

## 🌱 Synthèse environnementale (à compléter pour le rendu final)

> Méthode et exemple de calcul : voir `poc-empreinte-ia.py`. Manier avec **esprit critique** (forte incertitude).

- **Total tokens** sur le projet : `[…]` (entrée : `[…]` / sortie : `[…]`)
- **Énergie estimée** : `[…]` Wh
- **CO₂e estimé** : `[…]` g
- **Équivalence parlante** : ≈ `[…]` (ex. m/km en voiture, via facteur ADEME)
- **Hypothèses retenues** : `[Wh/1k tokens, intensité carbone du réseau, modèle…]`
- **Périmètre de la mesure** : `[quels usages ai-je pu compter, lesquels non ?]`
  > ℹ️ La colonne **Tokens** n'est renseignable que pour le compte API fourni. Un usage sur ChatGPT, Gemini ou Copilot n'expose pas ses tokens : **écrivez « non mesurable »** dans la colonne et dites-le ici. Annoncer ce qu'on n'a **pas** pu mesurer fait partie d'une mesure honnête — c'est valorisé, pas pénalisé.
- **Discussion de l'incertitude** : `[pourquoi ces chiffres varient d'un facteur ~10 ?]`
- **Regard coût/bénéfice** : `[cet usage de l'IA en valait-il la peine ? où aurait-on pu être plus sobre ?]`