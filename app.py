import os
import re
from pathlib import Path

import pymysql
import pymysql.cursors
from werkzeug.exceptions import HTTPException
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory


BASE_DIR = Path(__file__).resolve().parent
MAQUETTE_DIR = BASE_DIR / "front"

load_dotenv(BASE_DIR / ".env")
app = Flask(__name__)

# Colonnes DECIMAL de fact_indicateur à convertir en nombres pour le JSON
COLONNES = ("jours_gel", "gdd_saison_cj", "maturite_atteinte_pct",
            "jours_stress_thermique", "jours_t_optimale",
            "pluie_saison_mm", "bilan_hydrique_mm")


def connexion():
    return pymysql.connect(
        host=os.environ["DB_HOST"],
        database=os.environ["DB_NAME"],
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        charset="utf8mb4",
        connect_timeout=3, read_timeout=5, write_timeout=5,
    )


@app.route("/")
def index():
    return send_from_directory(MAQUETTE_DIR / "html", "index.html")


@app.route("/<page>.html")
def page_html(page):
    return send_from_directory(MAQUETTE_DIR / "html", page + ".html")


@app.route("/css/<path:filename>")
def fichiers_css(filename):
    return send_from_directory(MAQUETTE_DIR / "css", filename)


@app.route("/js/<path:filename>")
def fichiers_js(filename):
    return send_from_directory(MAQUETTE_DIR / "js", filename)


@app.route("/img/<path:filename>")
def fichiers_img(filename):
    return send_from_directory(MAQUETTE_DIR / "img", filename)


@app.after_request
def securiser(reponse):
    reponse.headers["X-Content-Type-Options"] = "nosniff"
    reponse.headers["Referrer-Policy"] = "same-origin"
    reponse.headers["Content-Security-Policy"] = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
    if reponse.status_code >= 400:
        reponse.headers["Cache-Control"] = "no-store"
    return reponse


@app.errorhandler(HTTPException)
def erreur_http(exc):
    if not request.path.startswith("/api/"):
        return exc
    reponse = exc.get_response()
    reponse.data = app.json.dumps({"erreur": "Route inconnue" if exc.code == 404 else exc.name})
    reponse.content_type = "application/json"
    return reponse


@app.errorhandler(pymysql.err.OperationalError)
@app.errorhandler(pymysql.err.InterfaceError)
def indisponible(exc):
    app.logger.warning("Base indisponible sur %s (%s)", request.path, type(exc).__name__)
    return jsonify(erreur="Service momentanément indisponible. Réessayez dans un instant."), 503


@app.errorhandler(500)
def erreur_interne(exc):
    if request.path.startswith("/api/") or request.path == "/sante":
        return jsonify(erreur="Erreur interne du service."), 500
    return exc


@app.route("/sante")
def sante():
    with connexion() as c, c.cursor() as cur:
        cur.execute("SELECT COUNT(*) FROM dim_commune")
        return jsonify(statut="ok", communes=cur.fetchone()[0])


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


def identifiant_culture():
    valeurs = request.args.getlist("culture")
    if len(valeurs) != 1 or not re.fullmatch(r"[1-9][0-9]{0,9}", valeurs[0]):
        return None
    numero = int(valeurs[0])
    return numero if numero <= 2147483647 else None


@app.route("/api/gel")
@app.route("/api/indicateurs")
def api_indicateurs():
    codes = request.args.getlist("commune")
    if len(codes) != 1 or not re.fullmatch(r"(?:[0-9]{5}|2[AB][0-9]{3})", codes[0]):
        return jsonify(erreur="Code INSEE invalide."), 400
    return lire_indicateurs(codes[0])


@app.route("/api/carte")
def api_carte():
    """Un seul aller-retour SQL pour toutes les communes de la culture."""
    return lire_indicateurs()


def lire_indicateurs(code=None):
    culture = identifiant_culture()
    if culture is None:
        return jsonify(erreur="Identifiant de culture invalide."), 400

    sql = """
        SELECT c.code_insee, c.nom_commune, k.nom AS culture, t.libelle AS horizon,
               t.annee_debut, m.code_api AS modele,
               f.jours_gel, f.gdd_saison_cj, f.maturite_atteinte_pct,
               f.jours_stress_thermique, f.jours_t_optimale,
               f.pluie_saison_mm, f.bilan_hydrique_mm,
               f.nb_annees_calculees
        FROM fact_indicateur f
        JOIN dim_commune c ON c.id_commune = f.id_commune
        JOIN dim_culture k ON k.id_culture = f.id_culture
        JOIN dim_temps   t ON t.id_temps   = f.id_temps
        JOIN dim_modele  m ON m.id_modele  = f.id_modele
        WHERE f.id_culture = %s AND BINARY f.id_session = 'global'
              AND t.est_horizon = TRUE
    """
    parametres = [culture]
    if code is not None:
        sql += " AND c.code_insee = %s"
        parametres.append(code)
    sql += " ORDER BY c.code_insee, t.annee_debut, m.code_api"
    with connexion() as c, c.cursor(pymysql.cursors.DictCursor) as cur:
        cur.execute(sql, tuple(parametres))
        lignes = cur.fetchall()

    if not lignes:
        return jsonify(erreur="pas de données pour cette combinaison"), 404
    for ligne in lignes:
        for col in COLONNES:
            if ligne[col] is not None:
                ligne[col] = float(ligne[col])
    return jsonify(lignes)


if __name__ == "__main__":
    app.run(port=5000)
