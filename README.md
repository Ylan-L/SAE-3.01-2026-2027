# AgriFutur — Climat & Cultures (SAÉ 3.01)
 
> **Comment le climat de ma commune va-t-il évoluer d'ici 2050, et quelles cultures y resteront viables ?**
 
Application web qui transforme des **projections climatiques** en **indicateurs agro-climatiques** compréhensibles et actionnables, à l'échelle d'une commune. Projet réalisé dans le cadre de la SAÉ 3.01 du BUT Informatique 2 (IUT de Créteil-Vitry, Université Paris-Est Créteil), année 2026-2027, inspiré de la démarche AgroClimat2050.
 
> Les résultats décrivent des projections climatiques. La fourchette indique les valeurs extrêmes des modèles disponibles.

**Site de l’équipe** · https://sae301-grp5.alwaysdata.net/
**J4** · La carte est accessible sur le site hébergé. La revue d’équipe reste à valider.

## État du sprint 2

- 16 communes, 10 cultures, 2 horizons de 30 ans et 2 modèles (MRI et CMCC).
- Gel, stress thermique, bilan hydrique et maturité. Les degrés-jours de croissance figurent dans le détail de la maturité.
- Comparaison, évolution et carte par culture. La confiance tient compte des désaccords.
- Utilisation sans compte. Favoris locaux exportables et effaçables. Dernier choix mémorisé sur demande.
- [Suivi du projet](docs/Fichiers%20.md/Cahier_suivi.md) et [comparaison des zones de culture](preuves/decalage_zones.csv).

## Architecture
 
```
Open-Meteo Climate API ──(séries brutes journalières, non stockées)──┐
                                                                     ▼
                                              Précalcul des indicateurs (Python)
                                                                     │
   Dim_Culture · Dim_Commune · Dim_Temps · Dim_Modele ───────────────┤
                                                                     ▼
                                                  Fact_Indicateur (MariaDB)
                                                                     │
                                                                     ▼
                                         API Flask  ──►  Application web (HTML / CSS / JS)
```
 
- **Schéma en étoile** (datamart) : 4 dimensions + 1 table de faits `fact_indicateur` (granularité commune × culture × horizon × modèle).
- Les **séries climatiques brutes** sont récupérées via l'API Open-Meteo (cache et gestion des erreurs), servent au calcul, puis ne sont pas conservées en base.
- Le **précalcul** parcourt la grille et écrit les résultats dans `fact_indicateur` : **640 faits de référence** (16 communes × 10 cultures × 2 horizons × 2 modèles). L'application ne recalcule rien, elle lit ces faits via l'API.
- **Contrat d'interface** DEV ↔ DATA : voir [`CONTRAT-INTERFACE.md`](docs/Fichiers%20.md/CONTRAT-INTERFACE.md).
- Le pôle **DEV** produit les séries, le pôle **DATA** produit les faits.
 
## Technologies
 
| Domaine | Choix |
|---|---|
| Back-end | Python (Flask) |
| Front-end | HTML / CSS / JavaScript |
| Base de données | MariaDB sur AlwaysData |
| Données climatiques | [Open-Meteo Climate API](https://open-meteo.com/en/docs/climate-api) (CMIP6, ~10 km) |
| Hébergement | AlwaysData |
| Versionnage | Git / GitHub |
 
## Calcul des indicateurs
 
Le module `indicateurs.py` calcule, pour une commune, une culture et un horizon :
 
- **Jours de gel** : jours où `t_min < seuil_gel_c` (seuil strict, voir `decisions_data.md`), dans la fenêtre de la culture (avril-mai pour le maïs, mars-mai pour les autres).
- **Jours de stress thermique** : jours où `t_max` dépasse le seuil de la culture.
- **GDD** (degrés-jours) : chaleur accumulée sur la saison, avec un plafond de 30 °C pour le maïs.
- **Bilan hydrique** : pluie moins ET0, avec ET0 estimée par la méthode de Hargreaves (l'API ne la fournit pas).
 
Les résultats sont calculés année par année, puis moyennés sur l'horizon. Une année est ignorée si la série ne couvre pas toute sa fenêtre ; `nb_annees_calculees` indique combien d'années ont servi.
 
Les fenêtres de campagne et les seuils de verdict affichés sont des **choix d'équipe**, pas des valeurs sourcées.
 
## Structure du dépôt
 
| Élément | Contenu |
|---|---|
| `agrifutur/` | Package Python structuré par fonction (`calcul/`, `clients/`, `contrat/`) |
| `scripts/` | Scripts exécutables en mode module (`precalcul_grille.py`, `verifier_grilles.py`, etc.) |
| `tests/` | Suite de tests unitaires et d'intégration (`pytest`) |
| `data/` | Jeux de données de référence, échantillons et cache local |
| `sql/` | Scripts SQL de création et d'alimentation des tables |
| `app.py` / `wsgi.py` | Application Flask et point d'entrée WSGI |
| `docs/Fichiers .md/` | Documents de suivi (cahier de suivi, revue de sprint, journal d'usage de l'IA…) |
| `CONTRAT-INTERFACE.md` | Format d'échange entre les pôles DEV et DATA |
| `decisions_data.md` | Décisions de calcul, dont la règle du seuil de gel |
| `17-poc-empreinte-ia.py` | Estimation de l'empreinte environnementale de l'usage de l'IA |
| `docs/PDF_du_projet/Trace Ecrite Commun SAE3.01_J2.pdf` | Analyse du besoin, personas, backlog MoSCoW |
 
## Lancer le projet en local
 
```bash
# 1. Cloner le dépôt
git clone https://github.com/Ylan-L/SAE-3.01-2026-2027.git
cd SAE-3.01-2026-2027
 
# 2. Créer un environnement virtuel et installer les dépendances
python -m venv venv
source venv/bin/activate        # Windows : venv\Scripts\activate
pip install -r requirements.txt
```
 
**Connexion à la base.** Les identifiants de la base ne sont jamais versionnés. Crée un fichier `.env` à la racine, avec les mêmes variables que celles lues par le code (hôte, utilisateur, mot de passe, nom de la base). Le `.env` est dans le `.gitignore`. La base `bddsae_agri` est hébergée sur AlwaysData : sans accès à cette base, utilise les jeux d'essais ci-dessous.
 
### Tests et démarrage

Depuis la racine du dépôt, dans un environnement Python 3.12 ou plus récent, lancer les tests hors ligne.

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q tests/ scripts/test_purge_rgpd.py
```

Pour le site, renseigner `DB_HOST`, `DB_USER`, `DB_PASSWORD` et `DB_NAME` dans le fichier local `.env`. Utiliser une base déjà alimentée et un utilisateur limité à la lecture des tables utiles. Ne pas rejouer le script de création sur une base existante.

```bash
python app.py
```

Ouvrir http://127.0.0.1:5000/sante puis http://127.0.0.1:5000/.

### Vérifications du sprint 2

- **API** · La suite locale exécutée sur la version `31afc9d` a donné 117 tests et 15 sous-tests réussis, dont 21 tests Flask. Ces derniers simulent la connexion à MariaDB.
- **Carte** · [Tester la vigne](https://sae301-grp5.alwaysdata.net/api/carte?culture=9). La réponse attendue contient 64 lignes distinctes pour 16 communes, deux horizons et deux modèles. Lors du changement de période, les données déjà chargées sont réutilisées sur la page.
- **Incertitude** · [Choisir le maïs à Toulouse](https://sae301-grp5.alwaysdata.net/explorer.html?commune=31555&culture=4&h=2021). Les deux modèles donnent 12,4 et 16,9 jours de stress thermique par an. Le seuil de 15 jours sépare leurs statuts. La confiance est plafonnée à « Modérée ».
- **Vie privée** · Dans un profil de test, activer la mémorisation, ajouter un favori et exporter le JSON. Après effacement, vérifier la disparition des clés locales `af_favoris`, `af_choix` et `af_memoire`. Le téléchargement reste sur l’appareil.

## Vérification des données
 
Pour s'assurer que les valeurs affichées sont bien celles de la base, `verifier_grilles.py` retélécharge les séries réelles, recalcule les 160 faits avec le même code que le précalcul, puis les compare à `fact_indicateur` et à ce que renvoie l'API.
 
```bash
python -m scripts.verifier_grilles [adresse_du_site] [--commune Nom]
```
 
Résultat du jalon 3 : **160 faits sur 160 identiques** à la base, et jours de gel renvoyés par l'API identiques à la base. Le rapport est dans `rapport_verification.md`. Cette vérification prouve la reproductibilité du calcul et la cohérence base / API ; la justesse des formules est vérifiée par `test_indicateurs.py`.
 
## Avancement
 
| Jalon | Semaines | Contenu | État |
|---|---|---|---|
| J0 | S38 | Lancement, dépôt Git, hello world déployé | Fait |
| J1 | S39–S40 | Analyse, personas, backlog, premiers tests API | Fait |
| J2 | S41–S45 | Conception : modèle en étoile, BDD, indicateurs, maquettes | Fait |
| J3 | S46–S48 | MVP : client API + calcul + affichage de bout en bout | Fait |
| J4 | S49–S51 | Enrichissement : indicateurs, incertitude, RGPD | Recette locale effectuée, revue à valider |
| J5 | S01–S03 | Mise en production, rapport, soutenance | À venir |
 
Chaque jalon est publié dans l'onglet **Releases** (tags `Jalon-1`, `Jalon-2`, `jalon-3`…).
 
## Limites connues
 
- Deux modèles donnent une indication de dispersion. Cette fourchette ne constitue pas un intervalle de confiance statistique.
- Les 16 communes ne délimitent pas des zones agricoles continues.
- Les favoris restent dans le navigateur. Les comptes sont hors du scénario documenté.
- Quelques jours de température incohérents dans les séries sont écartés avant le calcul.
- Les fenêtres de campagne et les seuils de verdict sont des conventions d'équipe.
 
## Usage de l'IA
 
L'IA est utilisée comme copilote, jamais comme source. Tout usage significatif est tracé dans le journal d'usage de l'IA, et son empreinte environnementale est estimée avec `17-poc-empreinte-ia.py`. Les clés d'API et identifiants ne sont jamais versionnés (`.env` est dans le `.gitignore`).
 
## Équipe (groupe 5)
 
| Membre | Pôle |
|---|---|
| Adam Murdakhaiev | DATA |
| Nabil Merzouk | DATA |
| Samuel Mihaila | DEV |
| Ylan Leang | DATA |
| Adrien Garrigon-Viramoutou | DEV |
| Thenujan Nanthakumar | DEV |
 
## Sources
 
- [Open-Meteo Climate API](https://open-meteo.com/en/docs/climate-api)
- Seuils agronomiques : ECOCROP, FAO-56, Arvalis, instituts techniques (sources citées dans `dim_culture`)
 
---
 
*SAÉ 3.01 « Climat & Cultures » — BUT Informatique 2 — IUT de Créteil-Vitry, UPEC — 2026-2027*
 
