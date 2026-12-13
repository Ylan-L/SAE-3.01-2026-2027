# -*- coding: utf-8 -*-
"""Tests unitaires hors-ligne pour purge_rgpd.py (sans connexion AlwaysData)."""
from scripts.purge_rgpd import effacer_session, purger_sessions_expirees


class FauxCurseur:
    """Simule un curseur PyMySQL DictCursor pour vérifier les requêtes et paramètres."""

    def __init__(self, nb_lignes=0):
        self.nb_lignes = nb_lignes
        self.requetes = []

    def execute(self, sql, params=None):
        self.requetes.append((sql, params))

    def fetchone(self):
        return {"n": self.nb_lignes}


def test_refus_suppression_global():
    cur = FauxCurseur(nb_lignes=640)
    try:
        effacer_session(cur, "global", executer=True)
        assert False, "ValueError attendue pour 'global'"
    except ValueError:
        pass
    assert cur.requetes == []


def test_refus_session_vide():
    cur = FauxCurseur()
    for valeur in ("", "   ", None):
        try:
            effacer_session(cur, valeur, executer=True)
            assert False, "ValueError attendue pour session vide"
        except ValueError:
            pass
    assert cur.requetes == []


def test_refus_duree_non_positive():
    cur = FauxCurseur()
    for j in (0, -5):
        try:
            purger_sessions_expirees(cur, jours=j, executer=True)
            assert False, "ValueError attendue pour jours <= 0"
        except ValueError:
            pass
    assert cur.requetes == []


def test_simulation_ne_supprime_rien():
    cur = FauxCurseur(nb_lignes=4)
    nb, effectue = purger_sessions_expirees(cur, jours=30, executer=False)
    assert nb == 4 and effectue is False
    assert len(cur.requetes) == 1
    assert cur.requetes[0][0].startswith("SELECT COUNT(*)")
    assert cur.requetes[0][1] == (30,)


def test_purge_expiree_parametree():
    cur = FauxCurseur(nb_lignes=3)
    nb, effectue = purger_sessions_expirees(cur, jours=30, executer=True)
    assert nb == 3 and effectue is True
    assert len(cur.requetes) == 2
    sql_del, params = cur.requetes[1]
    assert sql_del.startswith("DELETE FROM fact_indicateur")
    assert "id_session <> 'global'" in sql_del
    assert "INTERVAL %s DAY" in sql_del
    assert params == (30,)


def test_effacement_session_parametree():
    cur = FauxCurseur(nb_lignes=2)
    nb, effectue = effacer_session(cur, "sess_test_42", executer=True)
    assert nb == 2 and effectue is True
    assert len(cur.requetes) == 2
    sql_del, params = cur.requetes[1]
    assert sql_del == "DELETE FROM fact_indicateur WHERE id_session = %s"
    assert params == ("sess_test_42",)


def test_aucun_delete_si_zero_ligne():
    cur = FauxCurseur(nb_lignes=0)
    nb, effectue = purger_sessions_expirees(cur, jours=30, executer=True)
    assert nb == 0 and effectue is False
    assert len(cur.requetes) == 1


if __name__ == "__main__":
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for t in tests:
        t()
        print("OK ", t.__name__)
    print(f"{len(tests)} tests réussis")
