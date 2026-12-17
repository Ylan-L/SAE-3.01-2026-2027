"""Contrat HTTP du site, sans connexion à une base distante."""
from decimal import Decimal
from unittest.mock import MagicMock

import pymysql
import pytest

import app as site


@pytest.fixture
def api(monkeypatch):
    ouvrir = MagicMock()
    monkeypatch.setattr(site, "connexion", ouvrir)
    cur = ouvrir.return_value.__enter__.return_value.cursor.return_value.__enter__.return_value
    return site.app.test_client(), ouvrir, cur


@pytest.mark.parametrize("route", [
    "/api/communes", "/api/cultures", "/sante", "/api/carte?culture=4",
    "/api/indicateurs?commune=31555&culture=4",
])
def test_panne_et_reprise(api, route):
    client, ouvrir, cur = api
    ouvrir.side_effect = pymysql.err.OperationalError(2003, "detail confidentiel")
    r = client.get(route)
    assert r.status_code == 503 and r.json["erreur"]
    assert "confidentiel" not in r.text and r.cache_control.no_store
    ouvrir.side_effect = None
    cur.fetchall.return_value = [("31555", "Toulouse")]
    assert client.get("/api/communes").json == [{"nom": "Toulouse", "code_insee": "31555"}]


@pytest.mark.parametrize("params", [
    "", "commune=31555", "culture=4", "commune=abcde&culture=4",
    "commune=5023&culture=1", "commune=31555&culture=0",
    "commune=31555&culture=-2", "commune=31555&culture=2.1",
    "commune=31555&culture=2147483648", "commune=31555&culture=1&culture=2",
    "commune=31555&commune=05023&culture=1",
])
def test_refus_avant_connexion(api, params):
    client, ouvrir, _ = api
    r = client.get("/api/indicateurs?" + params)
    assert r.status_code == 400 and r.json["erreur"]
    ouvrir.assert_not_called()


@pytest.mark.parametrize("route", ["gel", "indicateurs"])
def test_lecture(api, route):
    client, _, cur = api
    ligne = dict.fromkeys(site.COLONNES)
    ligne.update(jours_gel=Decimal("3.2"), code_insee="05023")
    cur.fetchall.return_value = [ligne]
    r = client.get(f"/api/{route}?commune=05023&culture=1")
    sql, valeurs = cur.execute.call_args.args
    assert valeurs == (1, "05023") and "BINARY f.id_session = 'global'" in sql
    assert "t.est_horizon = TRUE" in sql
    assert r.json[0]["jours_gel"] == 3.2 and r.json[0]["maturite_atteinte_pct"] is None


def test_carte(api):
    client, _, cur = api
    cur.fetchall.return_value = [dict.fromkeys(site.COLONNES, 1) | {"code_insee": c}
                                for c in ("31555", "05023")]
    r = client.get("/api/carte?culture=1")
    assert [l["code_insee"] for l in r.json] == ["31555", "05023"]
    cur.execute.assert_called_once()
    assert cur.execute.call_args.args[1] == (1,)


def test_absence_et_methode(api):
    client, _, cur = api
    cur.fetchall.return_value = []
    assert client.get("/api/carte?culture=0").status_code == 400
    for url in ("/api/inconnue", "/api/indicateurs?commune=00000&culture=100"):
        r = client.get(url)
        assert r.status_code == 404 and r.json["erreur"]
    r = client.post("/api/carte")
    assert r.status_code == 405 and r.is_json and "GET" in r.allow


def test_erreur_interne(api):
    client, ouvrir, _ = api
    ouvrir.side_effect = RuntimeError("interne confidentiel")
    r = client.get("/api/cultures")
    assert r.status_code == 500 and r.is_json and "confidentiel" not in r.text
