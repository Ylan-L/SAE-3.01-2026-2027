# -*- coding: utf-8 -*-
"""
Script d'effacement RGPD pour fact_indicateur (jalon 4, pôle DATA).

Met en oeuvre la section 2.4 de Conception_RGPD(DATA).pdf :
  1. Purge des sessions anonymes expirées (> 30 jours par défaut), sans jamais
     toucher à la grille pré-calculée ('global').
  2. Effacement sur demande d'un id_session précis (droit à l'effacement).

Par défaut, le script fonctionne en mode simulation (dry-run) : il compte les
lignes concernées sans rien supprimer. Ajouter --executer pour appliquer.

Usage, depuis la racine du dépôt :
    python "Dossier Partie DATA/purge_rgpd.py"
    python "Dossier Partie DATA/purge_rgpd.py" --executer
    python "Dossier Partie DATA/purge_rgpd.py" --session abc123 --executer
"""
import argparse
import os
import sys

import pymysql
from dotenv import load_dotenv


def valider_session(id_session):
    """Vérifie qu'un identifiant de session ciblé est non vide et distinct de 'global'."""
    propre = (id_session or "").strip()
    if not propre:
        raise ValueError("id_session vide interdit")
    if propre == "global":
        raise ValueError("Interdit de supprimer les faits de référence ('global')")
    return propre


def purger_sessions_expirees(cur, jours=30, executer=False):
    """Supprime les faits de session (hors 'global') plus anciens que `jours` jours.
    Retourne (nb_lignes_concernees, effectue)."""
    if jours <= 0:
        raise ValueError("La durée de rétention doit être strictement positive")
    cur.execute(
        "SELECT COUNT(*) AS n FROM fact_indicateur "
        "WHERE id_session <> 'global' AND date_calcul < NOW() - INTERVAL %s DAY",
        (jours,),
    )
    nb = cur.fetchone()["n"]
    if executer and nb > 0:
        cur.execute(
            "DELETE FROM fact_indicateur "
            "WHERE id_session <> 'global' AND date_calcul < NOW() - INTERVAL %s DAY",
            (jours,),
        )
        return nb, True
    return nb, False


def effacer_session(cur, id_session, executer=False):
    """Supprime tous les faits associés à un `id_session` donné (droit à l'effacement).
    Retourne (nb_lignes_concernees, effectue)."""
    cible = valider_session(id_session)
    cur.execute(
        "SELECT COUNT(*) AS n FROM fact_indicateur WHERE id_session = %s",
        (cible,),
    )
    nb = cur.fetchone()["n"]
    if executer and nb > 0:
        cur.execute(
            "DELETE FROM fact_indicateur WHERE id_session = %s",
            (cible,),
        )
        return nb, True
    return nb, False


def connexion():
    load_dotenv()
    manquants = [v for v in ("DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD") if not os.environ.get(v)]
    if manquants:
        sys.exit(f"Variables absentes du .env : {', '.join(manquants)}")
    return pymysql.connect(
        host=os.environ["DB_HOST"],
        database=os.environ["DB_NAME"],
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )


def main():
    ap = argparse.ArgumentParser(description="Purge et effacement RGPD sur fact_indicateur.")
    ap.add_argument("--session", help="Effacer un id_session précis (droit à l'effacement)")
    ap.add_argument("--jours", type=int, default=30, help="Durée de rétention en jours (défaut : 30)")
    ap.add_argument("--executer", action="store_true", help="Appliquer réellement le DELETE (sinon simulation)")
    args = ap.parse_args()

    con = connexion()
    try:
        with con.cursor() as cur:
            if args.session is not None:
                nb, effectue = effacer_session(cur, args.session, executer=args.executer)
                action = "supprimée(s)" if effectue else "trouvée(s) (simulation, aucune suppression)"
                print(f"Session '{args.session.strip()}' : {nb} ligne(s) {action}.")
            else:
                nb, effectue = purger_sessions_expirees(cur, jours=args.jours, executer=args.executer)
                action = "supprimée(s)" if effectue else "expirée(s) trouvée(s) (simulation, aucune suppression)"
                print(f"Purge > {args.jours} jours (hors 'global') : {nb} ligne(s) {action}.")
        if args.executer:
            con.commit()
    finally:
        con.close()


if __name__ == "__main__":
    main()
