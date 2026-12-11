# -*- coding: utf-8 -*-
"""Tests de gdd_saison (calcul_gdd.py) : résultats attendus calculés à la main.
Lancer :  python test_gdd.py     (sans base ni API)"""
import datetime

from agrifutur.calcul.calcul_gdd import gdd_saison

MAIS = {"nom": "Maïs grain", "t_base_c": 6, "gdd_maturite_cj": 1600}


def serie(debut, fin, t_min, t_max):
    """Série journalière à températures constantes entre deux dates incluses."""
    d, f = datetime.date.fromisoformat(debut), datetime.date.fromisoformat(fin)
    jours = []
    while d <= f:
        jours.append({"date": d.isoformat(), "t_min": t_min, "t_max": t_max})
        d += datetime.timedelta(days=1)
    return jours


def test_saison_complete():
    # (10+20)/2 - 6 = 9 par jour ; 1er avril au 31 octobre = 214 jours ; 9 x 214 = 1926
    s = serie("2001-04-01", "2001-10-31", 10, 20)
    assert gdd_saison(s, MAIS, 2001, 2001) == (1926.0, 120.4, 1)


def test_plafond_30_degres():
    # t_max 38 ramenée à 30 : (14+30)/2 - 6 = 16 ; 16 x 214 = 3424
    s = serie("2001-04-01", "2001-10-31", 14, 38)
    assert gdd_saison(s, MAIS, 2001, 2001) == (3424.0, 214.0, 1)


def test_jamais_negatif():
    # (2+8)/2 - 6 = -1, ramené à 0
    s = serie("2001-04-01", "2001-10-31", 2, 8)
    assert gdd_saison(s, MAIS, 2001, 2001) == (0.0, 0.0, 1)


def test_moyenne_sur_deux_ans():
    # 2001 : 9 x 214 = 1926 ; 2002 : 11 x 214 = 2354 ; moyenne = 2140
    s = (serie("2001-04-01", "2001-10-31", 10, 20)
         + serie("2002-04-01", "2002-10-31", 12, 22))
    gdd, _, n = gdd_saison(s, MAIS, 2001, 2002)
    assert (gdd, n) == (2140.0, 2)


def test_campagne_incomplete():
    # la série commence en mai : la saison 2001 est incomplète
    s = serie("2001-05-01", "2001-10-31", 10, 20)
    try:
        gdd_saison(s, MAIS, 2001, 2001)
        assert False, "une erreur était attendue"
    except ValueError:
        pass


if __name__ == "__main__":
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for t in tests:
        t()
        print("OK ", t.__name__)
    print(f"{len(tests)} tests réussis")