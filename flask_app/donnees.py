# Fichier préparé par le pôle DEV 

# -*- coding: utf-8 -*-
"""Accès à la base (lecture seule). Requête du contrat DEV<->DATA §3, paramètres toujours séparés."""
import os

SQL_RESULTAT = """
SELECT c.nom_commune, k.nom AS culture, t.libelle AS horizon, m.code_api AS modele,
       f.gdd_saison_cj, f.maturite_atteinte_pct, f.jours_gel, f.jours_stress_thermique,
       f.jours_t_optimale, f.pluie_saison_mm, f.bilan_hydrique_mm, f.nb_annees_calculees
FROM fact_indicateur f
JOIN dim_commune c ON c.id_commune = f.id_commune
JOIN dim_culture k ON k.id_culture = f.id_culture
JOIN dim_temps   t ON t.id_temps   = f.id_temps
JOIN dim_modele  m ON m.id_modele  = f.id_modele
WHERE f.id_commune = %s AND f.id_culture = %s AND f.id_session IN ('global', %s)
ORDER BY t.annee_debut, m.code_api
"""
SQL_COMMUNES = "SELECT id_commune, nom_commune FROM dim_commune ORDER BY nom_commune"
SQL_CULTURES = "SELECT id_culture, nom FROM dim_culture ORDER BY nom"


class SourceMariaDB:
    """Lit la base. Identifiants dans les variables d'environnement (.env), jamais dans Git."""

    def __init__(self):
        self.config = dict(host=os.environ["DB_HOST"], user=os.environ["DB_USER"],
                           password=os.environ["DB_PASSWORD"], database=os.environ["DB_NAME"],
                           charset="utf8mb4")

    def _lire(self, sql, params=()):
        import pymysql                      # importé ici : les tests n'en ont pas besoin
        conn = pymysql.connect(cursorclass=pymysql.cursors.DictCursor, **self.config)
        try:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return list(cur.fetchall())
        finally:
            conn.close()

    def communes(self):
        return [(r["id_commune"], r["nom_commune"]) for r in self._lire(SQL_COMMUNES)]

    def cultures(self):
        disponibles = self._lire("""
            SELECT DISTINCT k.id_culture
            FROM fact_indicateur f
            JOIN dim_culture k ON k.id_culture = f.id_culture
            WHERE f.id_session = %s
        """, ("global",))

        ids_disponibles = {r["id_culture"] for r in disponibles}

        return [
        (r["id_culture"], r["nom"])
        for r in self._lire(SQL_CULTURES)
        if r["id_culture"] in ids_disponibles
    ]

    def resultat(self, id_commune, id_culture, id_session="global"):
        return self._lire(SQL_RESULTAT, (id_commune, id_culture, id_session))