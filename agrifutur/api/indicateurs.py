"""
À AJOUTER dans l'application Flask (à côté des routes /api/communes, /api/cultures et /api/gel).

Nouvelle route : GET /api/indicateurs?commune=<code_insee>&culture=<id_culture>

Elle renvoie TOUS les indicateurs de fact_indicateur (gel, chaleur, eau, maturité) pour la
commune et la culture demandées, avec les infos de la commune et de la culture.
Le site (api.js) l'utilise automatiquement ; si la route n'existe pas encore, il retombe
sur /api/gel et n'affiche que le gel.

Adaptez uniquement la ligne qui ouvre la connexion (comme dans vos autres routes).
"""
from flask import jsonify, request

SQL_FAITS = """
SELECT t.libelle AS horizon, t.annee_debut, t.annee_fin, m.code_api AS modele,
       f.gdd_saison_cj, f.maturite_atteinte_pct, f.jours_gel, f.jours_stress_thermique,
       f.jours_t_optimale, f.pluie_saison_mm, f.bilan_hydrique_mm, f.nb_annees_calculees
FROM fact_indicateur f
JOIN dim_temps  t ON t.id_temps  = f.id_temps
JOIN dim_modele m ON m.id_modele = f.id_modele
JOIN dim_commune c ON c.id_commune = f.id_commune
WHERE c.code_insee = %s AND f.id_culture = %s AND f.id_session = 'global'
ORDER BY t.annee_debut, t.annee_fin, m.code_api
"""
SQL_COMMUNE = """SELECT nom_commune, code_insee, nom_dept, nom_region, latitude, longitude, altitude_moy
                 FROM dim_commune WHERE code_insee = %s"""
SQL_CULTURE = """SELECT id_culture, nom, seuil_gel_c, seuil_stress_thermique_c, besoin_eau_mm, gdd_maturite_cj
                 FROM dim_culture WHERE id_culture = %s"""


def enregistrer(app, get_connection):
    """Appel : enregistrer(app, get_connection) où get_connection() renvoie une connexion MariaDB."""

    @app.route("/api/indicateurs")
    def api_indicateurs():
        code = (request.args.get("commune") or "").zfill(5)
        try:
            id_culture = int(request.args.get("culture", ""))
        except ValueError:
            return jsonify({"erreur": "Paramètre culture invalide"}), 400
        conn = get_connection()
        try:
            cur = conn.cursor(dictionary=True)   # mysql.connector ; avec PyMySQL : cursor(pymysql.cursors.DictCursor)
            cur.execute(SQL_COMMUNE, (code,))
            commune = cur.fetchone()
            cur.execute(SQL_CULTURE, (id_culture,))
            culture = cur.fetchone()
            if not commune or not culture:
                return jsonify({"erreur": "Commune ou culture inconnue"}), 404
            cur.execute(SQL_FAITS, (code, id_culture))
            lignes = cur.fetchall()
        finally:
            conn.close()

        def propre(d):  # Decimal -> float pour le JSON
            return {k: (float(v) if hasattr(v, "as_tuple") else v) for k, v in d.items()}

        return jsonify({"commune": propre(commune), "culture": propre(culture),
                        "lignes": [propre(l) for l in lignes]})

# Exemple dans votre fichier principal :
#   from agrifutur.api.indicateurs import enregistrer
#   enregistrer(app, get_connection)
