# AgriFutur · Équipe 5 · Revue du sprint 2

**Jalon 4, semaines 49 à 51** · Préparation à la revue. La date de réunion, les participants et leurs retours seront consignés après la séance.

## 1. Objectifs

Fiabiliser la consultation, montrer l’écart entre les modèles et permettre à un visiteur de gérer ses données locales. Suivi GitHub dans les tickets [28](https://github.com/Ylan-L/SAE-3.01-2026-2027/issues/28), [30](https://github.com/Ylan-L/SAE-3.01-2026-2027/issues/30), [32](https://github.com/Ylan-L/SAE-3.01-2026-2027/issues/32) et [33](https://github.com/Ylan-L/SAE-3.01-2026-2027/issues/33).

## 2. Réalisations

- **DATA** · Grille de 640 faits, vérification des indicateurs, comparaison des modèles, étude du décalage sur 160 couples commune et culture, documentation RGPD.
- **DEV** · API en lecture, validation des paramètres, erreurs JSON, carte groupée, cache de page, fourchettes, détails GDD, navigation clavier et gestion des favoris.
- **Intégration** · Les 320 verdicts produits par le navigateur correspondent aux deux colonnes de période du fichier `preuves/decalage_zones.csv`. Ces contrôles vérifient la cohérence entre les pôles. Les seuils restent des conventions du projet.

## 3. Démonstration à mener

1. Choisir Toulouse et le maïs. Montrer les deux valeurs de stress, 12,4 et 16,9 jours par an, puis expliquer le seuil strict de 15 et la confiance modérée.
2. Comparer les périodes. Sur la carte du blé tendre, sélectionner Bordeaux et montrer le passage de « Viable » à « À risque ».
3. Enregistrer un favori, exporter le JSON puis effacer les données locales. Distinguer cette action de la purge de sessions MariaDB.
4. Montrer la [preuve de reprise sur erreur](../PDF_du_projet/Fiche_DEV_J4.pdf). La panne est simulée dans le navigateur.

## 4. Obstacles et décisions

L’équipe est passée de six membres à deux ou trois actifs selon les périodes. Les priorités retenues couvrent le parcours public et les essais reproductibles. Le document d’analyse exclut les comptes. Le ticket 28 mentionne l’authentification, point à confirmer avec l’encadrement.

## 5. Contrôles de sortie

- [x] Essais locaux, comparaison au CSV et captures.
- [ ] Relire les modifications et consigner les retours des participants.
- [ ] Confirmer le responsable de publication, le contact, les journaux de l’hébergeur et le périmètre de l’authentification.
- [ ] Vérifier les droits SQL et rejouer le parcours sur AlwaysData après déploiement.
- [ ] Faire valider les usages IA par leurs auteurs et créer le tag `jalon-4` sur le commit retenu.
