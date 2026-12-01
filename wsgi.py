import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent
for dossier in (RACINE, RACINE / "Dossier Partie DEV", RACINE / "Dossier Partie DATA"):
    sys.path.insert(0, str(dossier))

from app import app as application