# AgriFutur — Climat & Cultures (SAÉ 3.01)
 
> **Comment le climat de ma commune va-t-il évoluer d'ici 2050, et quelles cultures y resteront viables ?**
 
Application web qui transforme des **projections climatiques** en **indicateurs agro-climatiques** compréhensibles et actionnables, à l'échelle d'une commune. Projet réalisé dans le cadre de la SAÉ 3.01 du BUT Informatique 2 (IUT de Créteil-Vitry, Université Paris-Est Créteil), année 2026-2027, inspiré de la démarche AgroClimat2050.
 
> **Attention : ce sont des projections, pas des prévisions.** Un seul modèle climatique est utilisé pour l'instant (MRI_AGCM3_2_S). La comparaison entre modèles, pour afficher l'incertitude, est prévue au jalon 4.
 
**Application déployée :** `https://sae301-grp5.alwaysdata.net/`
 
---
 
## État actuel (jalon 3 — MVP)
 
| Disponible | Prévu (jalon 4 et suivants) |
|---|---|
| Choix d'une **commune** (16 communes de référence), d'une **culture** et d'un **horizon** | Comparaison de plusieurs modèles climatiques (incertitude) |
| Affichage des **jours de gel**, lus dans la base | Autres indicateurs exposés dans l'interface : GDD, stress thermique, bilan hydrique |
| Verdict simple calculé dans l'interface à partir des seuils de l'indicateur | Décalage des zones de culture d'ici 2050 |
| Favoris (commune + culture) | Compte utilisateur complet et mesures RGPD |
 
Les faits précalculés couvrent **5 cultures** : blé tendre, orge, colza, maïs grain et vigne. Les cinq autres cultures du référentiel (betterave sucrière, pomme de terre, soja, tournesol, olivier) n'ont pas encore de faits en base.
 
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
- Le **précalcul** parcourt la grille et écrit les résultats dans `fact_indicateur` : **160 faits** (16 communes × 5 cultures × 2 horizons × 1 modèle). L'application ne recalcule rien, elle lit ces faits via l'API.
- **Contrat d'interface** DEV ↔ DATA : voir [`CONTRAT-INTERFACE.md`](CONTRAT-INTERFACE.md).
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
 
- **Jours de gel** : jours où `t_min < seuil_gel_c` (seuil strict, voir `Décisions_data.md`), dans la fenêtre de la culture (avril-mai pour le maïs, mars-mai pour les autres).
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
| `Fichiers .md/` | Documents de suivi (cahier de suivi, revue de sprint, journal d'usage de l'IA…) |
| `CONTRAT-INTERFACE.md` | Format d'échange entre les pôles DEV et DATA |
| `Décisions_data.md` | Décisions de calcul, dont la règle du seuil de gel |
| `17-poc-empreinte-ia.py` | Estimation de l'empreinte environnementale de l'usage de l'IA |
| `Trace Ecrite Commun SAE3.01.pdf` | Analyse du besoin, personas, backlog MoSCoW |
 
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
 
**Tester le module de calcul, hors ligne et sans API ni base :**
 
```bash
python -m pytest -q
```
 
Les 16 tests comparent le résultat du module à des valeurs calculées à la main (GDD avec plafond, seuil de gel strict, valeur manquante, année sans gel, entrées invalides…).
 
## Vérification des données
 
Pour s'assurer que les valeurs affichées sont bien celles de la base, `verifier_grille.py` retélécharge les séries réelles, recalcule les 160 faits avec le même code que le précalcul, puis les compare à `fact_indicateur` et à ce que renvoie l'API.
 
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
| J4 | S49–S51 | Enrichissement : indicateurs, incertitude, RGPD | En cours |
| J5 | S01–S03 | Mise en production, rapport, soutenance | À venir |
 
Chaque jalon est publié dans l'onglet **Releases** (tags `Jalon-1`, `Jalon-2`, `jalon-3`…).
 
## Limites connues
 
- Un seul modèle climatique : aucune incertitude entre modèles n'est affichée pour l'instant.
- Un seul indicateur (jours de gel) est présenté dans l'interface.
- 5 cultures sur 10 sans faits précalculés.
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
 
