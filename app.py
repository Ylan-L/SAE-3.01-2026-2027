import os
from pathlib import Path

import pymysql
import pymysql.cursors
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory


BASE_DIR = Path(__file__).resolve().parent
MAQUETTE_DIR = BASE_DIR / "Dossier Partie DEV" / "SAE301_Code_maquette"

load_dotenv(BASE_DIR / ".env")
app = Flask(__name__)


def connexion():
    return pymysql.connect(
        host=os.environ["DB_HOST"],
        database=os.environ["DB_NAME"],
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        charset="utf8mb4",
    )


@app.route("/")
def index():
    return send_from_directory(MAQUETTE_DIR, "index.html")


@app.route("/<path:filename>")
def fichiers_maquette(filename):
    return send_from_directory(MAQUETTE_DIR, filename)


@app.route("/api/communes")
def api_communes():
    with connexion() as c, c.cursor() as cur:
        cur.execute("SELECT code_insee, nom_commune FROM dim_commune ORDER BY nom_commune")
        return jsonify([{"code_insee": r[0], "nom": r[1]} for r in cur.fetchall()])


@app.route("/api/cultures")
def api_cultures():
    with connexion() as c, c.cursor() as cur:
        cur.execute("SELECT id_culture, nom FROM dim_culture ORDER BY nom")
        return jsonify([{"id_culture": r[0], "nom": r[1]} for r in cur.fetchall()])


@app.route("/api/projection")
def api_projection():
    code = request.args.get("commune", "").strip()
    if len(code) != 5 or not code.isalnum():
        return jsonify(erreur="commune invalide"), 400
    try:
        id_culture = int(request.args.get("culture", ""))
    except ValueError:
        return jsonify(erreur="culture invalide"), 400

    sql = """
        SELECT c.code_insee, c.nom_commune, c.latitude, c.longitude,
               k.id_culture, k.nom AS culture,
               t.id_temps, t.libelle AS horizon, t.annee_debut, t.annee_fin,
               m.code_api AS modele,
               f.jours_gel, f.jours_stress_thermique, f.jours_t_optimale,
               f.pluie_saison_mm, f.bilan_hydrique_mm,
               f.gdd_saison_cj, f.maturite_atteinte_pct, f.nb_annees_calculees
        FROM fact_indicateur f
        JOIN dim_commune c ON c.id_commune = f.id_commune
        JOIN dim_culture k ON k.id_culture = f.id_culture
        JOIN dim_temps   t ON t.id_temps   = f.id_temps
        JOIN dim_modele  m ON m.id_modele  = f.id_modele
        WHERE c.code_insee = %s AND f.id_culture = %s AND f.id_session = 'global'
        ORDER BY t.annee_debut, m.code_api
    """
    try:
        with connexion() as c, c.cursor(pymysql.cursors.DictCursor) as cur:
            cur.execute(sql, (code, id_culture))
            lignes = cur.fetchall()
    except Exception:
        app.logger.exception("Erreur sur /api/projection")
        return jsonify(erreur="service indisponible"), 500

    if not lignes:
        return jsonify(erreur="pas de données pour cette combinaison"), 404

    champs_numeriques = (
        "latitude", "longitude", "jours_gel", "jours_stress_thermique",
        "jours_t_optimale", "pluie_saison_mm", "bilan_hydrique_mm",
        "gdd_saison_cj", "maturite_atteinte_pct"
    )
    for l in lignes:
        for ch in champs_numeriques:
            if l.get(ch) is not None:
                l[ch] = float(l[ch])
    return jsonify(lignes)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)