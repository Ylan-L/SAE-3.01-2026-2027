"""Contrôle de plausibilité des modèles climatiques (jalon 4, pôle DATA).

Question : sur le PASSÉ, les modèles donnent-ils un nombre de jours de gel et de forte chaleur
réaliste ? On compare MRI_AGCM3_2_S et CMCC_CM2_VHR4 à la réanalyse ERA5-Land (observations
reconstituées, fournies par l'API Historical Weather d'Open-Meteo) sur Toulouse, 1991-2020.

Les séries des modèles sont lues via series_contrat.py : ce sont les mêmes que celles de la grille
(elles sont déjà dans le cache disque, donc normalement aucun appel de plus à l'API Climate).
Un seul appel est fait à l'API Historical Weather.

Usage, depuis la racine du dépôt : python "Dossier Partie DATA/plausibilite_modeles.py"

Choix : jours comptés sur l'ANNÉE CIVILE entière (gel : t_min < 0 °C ; chaleur : t_max > 30 °C),
et non sur les fenêtres de saison d'indicateurs.py. Ce contrôle sert à juger les modèles, pas à
reproduire un indicateur de culture. Les jours où t_min > t_max sont écartés (décision n°2).
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

CODE_INSEE = "31555"                       # Toulouse
MODELES = ("MRI_AGCM3_2_S", "CMCC_CM2_VHR4")
AN_DEBUT, AN_FIN = 1991, 2020              # mêmes bornes que l'horizon de référence
SOUS_PERIODE = (2006, 2010)                # période citée dans le document « Modèles climatiques »
SEUIL_GEL_C = 0.0
SEUIL_CHALEUR_C = 30.0
URL_OBS = "https://archive-api.open-meteo.com/v1/archive"


def jours_par_an(dates, t_min, t_max):
    """Retourne {annee: (jours_de_gel, jours_de_chaleur)} pour AN_DEBUT..AN_FIN.
    Un jour sans valeur, ou avec t_min > t_max, n'est pas compté."""
    gel, chaleur, vus = {}, {}, {}
    for d, tn, tx in zip(dates, t_min, t_max):
        an = int(d[:4])
        if not AN_DEBUT <= an <= AN_FIN:
            continue
        gel.setdefault(an, 0)
        chaleur.setdefault(an, 0)
        vus.setdefault(an, 0)
        if tn is None or tx is None or tn > tx:
            continue
        vus[an] += 1
        if tn < SEUIL_GEL_C:
            gel[an] += 1
        if tx > SEUIL_CHALEUR_C:
            chaleur[an] += 1
    return {an: (gel[an], chaleur[an]) for an in sorted(gel)}


def moyenne(par_an, debut=AN_DEBUT, fin=AN_FIN):
    """Moyenne par an (gel, chaleur) sur debut..fin."""
    annees = [a for a in par_an if debut <= a <= fin]
    if not annees:
        return None
    n = len(annees)
    return (sum(par_an[a][0] for a in annees) / n, sum(par_an[a][1] for a in annees) / n)


def observations(latitude, longitude):
    """ERA5-Land via l'API Historical Weather (un seul appel)."""
    params = urllib.parse.urlencode({
        "latitude": latitude, "longitude": longitude,
        "start_date": f"{AN_DEBUT}-01-01", "end_date": f"{AN_FIN}-12-31",
        "daily": "temperature_2m_min,temperature_2m_max",
        "models": "era5_land", "timezone": "UTC",
    })
    with urllib.request.urlopen(f"{URL_OBS}?{params}", timeout=60) as r:
        data = json.load(r)
    j = data["daily"]
    return j["time"], j["temperature_2m_min"], j["temperature_2m_max"]


def main():
    import pymysql
    from dotenv import load_dotenv
    racine = Path(__file__).resolve().parent.parent
    sys.path += [str(racine), str(racine / "Dossier Partie DEV")]
    from series_contrat import recuperer_series

    load_dotenv()
    con = pymysql.connect(host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
                          user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
                          charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor)
    cur = con.cursor()
    cur.execute("SELECT id_commune, nom_commune, latitude, longitude FROM dim_commune WHERE code_insee = %s",
                (CODE_INSEE,))
    c = cur.fetchone()
    con.close()
    if not c:
        sys.exit(f"Commune {CODE_INSEE} introuvable dans dim_commune")
    lat, lon = float(c["latitude"]), float(c["longitude"])
    print(f"Commune : {c['nom_commune']} ({lat}, {lon}) | {AN_DEBUT}-{AN_FIN}")

    t, tn, tx = observations(lat, lon)
    resultats = {"ERA5-Land (réanalyse)": jours_par_an(t, tn, tx)}
    for m in MODELES:
        serie = recuperer_series(c["id_commune"], lat, lon, AN_DEBUT, AN_FIN, m)["lignes"]
        resultats[m] = jours_par_an([l["date"] for l in serie],
                                    [l["t_min"] for l in serie], [l["t_max"] for l in serie])

    a, b = SOUS_PERIODE
    ref = {k: (moyenne(v), moyenne(v, a, b)) for k, v in resultats.items()}
    print(f"\n{'Source':<24}{'Gel/an '+str(AN_DEBUT)+'-'+str(AN_FIN):>18}{'Gel/an '+str(a)+'-'+str(b):>18}"
          f"{'Chaleur/an '+str(AN_DEBUT)+'-'+str(AN_FIN):>26}")
    for nom, (tout, sous) in ref.items():
        print(f"{nom:<24}{tout[0]:>18.1f}{sous[0]:>18.1f}{tout[1]:>26.1f}")

    obs_gel, obs_chaud = ref["ERA5-Land (réanalyse)"][0]
    print("\nÉcart des modèles à la réanalyse (période complète) :")
    for m in MODELES:
        g, ch = ref[m][0]
        print(f"  {m:<16} gel : {g - obs_gel:+.1f} j/an ({(g - obs_gel) / obs_gel * 100:+.0f} %)"
              f" | chaleur : {ch - obs_chaud:+.1f} j/an"
              + (f" ({(ch - obs_chaud) / obs_chaud * 100:+.0f} %)" if obs_chaud else ""))


if __name__ == "__main__":
    main()