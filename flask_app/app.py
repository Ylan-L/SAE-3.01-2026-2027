#Fichier fait par le pôle DEV 

# -*- coding: utf-8 -*-
"""AgriFutur : application Flask (sprint 1). Lecture seule de la base pré-calculée."""
from flask import Flask, abort, render_template, request
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

def create_app(source=None):
    app = Flask(__name__)
    if source is None:
        from donnees import SourceMariaDB
        source = SourceMariaDB()

    def choisir(nom, valeurs):
        """Liste blanche : l'identifiant reçu doit exister dans la base, sinon erreur 400."""
        brut = request.args.get(nom, "")
        if not (brut.isascii() and brut.isdigit()):
            abort(400, f"paramètre « {nom} » invalide")
        ident = int(brut)
        for i, libelle in valeurs:
            if i == ident:
                return i, libelle
        abort(400, f"« {nom} » inconnu")

    @app.get("/")
    def accueil():
        return render_template("index.html")

    @app.get("/explorer")
    def explorer():
        return render_template("explorer.html", communes=source.communes(), cultures=source.cultures())

    @app.get("/rgpd")
    def rgpd():
        return render_template("rgpd.html")

    @app.get("/mentions")
    def mentions():
        return render_template("mentions.html")

    @app.get("/methodologie")
    def methodologie():
        return render_template("methodologie.html")

    @app.get("/aide")
    def aide():
        return render_template("aide.html")

    @app.get("/apropos")
    def apropos():
        return render_template("apropos.html")

    @app.get("/resultat")
    def resultat():
        id_commune, nom_commune = choisir("commune", source.communes())
        id_culture, nom_culture = choisir("culture", source.cultures())
        lignes = source.resultat(id_commune, id_culture)
        return render_template("resultat.html", commune=nom_commune, culture=nom_culture, lignes=lignes)

    @app.errorhandler(400)
    def erreur_400(e):
        return render_template("erreurs.html", message=e.description), 400

    @app.errorhandler(404)
    def erreur_404(e):
        return render_template("erreurs.html", message="Page introuvable."), 404

    return app