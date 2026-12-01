import os
from pathlib import Path

import pymysql
from dotenv import load_dotenv
from flask import Flask, jsonify

load_dotenv(Path(__file__).resolve().parent / ".env")
app = Flask(__name__)


def connexion():
    return pymysql.connect(
        host=os.environ["DB_HOST"], database=os.environ["DB_NAME"],
        user=os.environ["DB_USER"], password=os.environ["DB_PASSWORD"],
        charset="utf8mb4")


@app.route("/")
def accueil():
    return "Hello Flask : AgriFutur"


@app.route("/sante")
def sante():
    try:
        with connexion() as c, c.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM dim_commune")
            return jsonify(statut="ok", communes=cur.fetchone()[0])
    except Exception:
        app.logger.exception("Erreur sur /sante")
        return jsonify(statut="erreur base"), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)