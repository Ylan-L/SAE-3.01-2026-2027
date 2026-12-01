#developpe par le pole DEV

# -*- coding: utf-8 -*-
r"""Convertit des pages de la maquette en gabarits Jinja (hérite de base.html).
Ne remplace JAMAIS un gabarit déjà présent dans le dossier de sortie."""
import re
import sys
from pathlib import Path

PAGES = {                      # fichier maquette -> (nom du gabarit, route Flask)
    "rgpd.html": ("rgpd.html", "/rgpd"),
    "mentions.html": ("mentions.html", "/mentions"),
    "methode.html": ("methodologie.html", "/methodologie"),
    "aide.html": ("aide.html", "/aide"),
    "apropos.html": ("apropos.html", "/apropos"),
}
LIENS = {"index.html": "/", "explorer.html": "/explorer", "erreurs.html": "/aide"}
LIENS.update({src: route for src, (_, route) in PAGES.items()})

DEBUT = re.compile(r'<div id="site-header"></div>')
FIN = re.compile(r'<div id="site-footer"></div>')
TITRE = re.compile(r"<title>(.*?)</title>", re.S)


def convertir(texte):
    debut, fin, titre = DEBUT.search(texte), FIN.search(texte), TITRE.search(texte)
    if not (debut and fin and titre and debut.end() < fin.start()):
        raise ValueError("structure inattendue (site-header / site-footer / title)")
    contenu = texte[debut.end():fin.start()].strip("\n")
    for src, route in LIENS.items():
        contenu = contenu.replace(f'href="{src}', f'href="{route}')
    contenu = contenu.replace('src="img/', 'src="/static/img/')
    return ("{% extends \"base.html\" %}\n"
            "{% block title %}" + titre.group(1).strip() + "{% endblock %}\n"
            "{% block content %}\n" + contenu + "\n{% endblock %}\n")


def main(maquette, sortie):
    maquette, sortie = Path(maquette), Path(sortie)
    for source, (gabarit, _) in PAGES.items():
        cible = sortie / gabarit
        if not (maquette / source).exists():
            print(f"ABSENT   {source} (introuvable dans la maquette)")
        elif cible.exists():
            print(f"IGNORÉ   {gabarit} existe déjà")
        else:
            try:
                cible.write_text(convertir((maquette / source).read_text(encoding="utf-8")), encoding="utf-8")
                print(f"CRÉÉ     {gabarit}")
            except ValueError as e:
                print(f"ERREUR   {source} : {e}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("usage : convertir_pages.py <dossier maquette> <dossier templates>")
    main(sys.argv[1], sys.argv[2])