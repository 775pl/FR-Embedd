# Stremio · VF et sous-titres français

Déployer le projet sur Vercel avec UPSTREAM_ADDONS (URL des manifestes sources séparées par des virgules) et éventuellement UPSTREAM_TIMEOUT_MS (8000 par défaut).

Dans Stremio, désinstaller l’ancien FR Embedded First puis installer une ou deux adresses en remplaçant le domaine par celui du déploiement.

- https://votre-projet.vercel.app/manifest.json — VF uniquement. Cette extension conserve l’identifiant historique.
- https://votre-projet.vercel.app/stfr/manifest.json — VOSTFR en premier, puis ST FR lorsque la version originale reste à confirmer.

Chaque liste privilégie les indices les plus fiables puis la résolution. Un fichier proposant les deux options peut figurer dans les deux listes. Les noms et les métadonnées permettent une estimation sans inspection vidéo. MULTI seul et les liens de sous-titres externes seuls sont insuffisants.

Les anciens réglages KEEP_UNKNOWN_STREAMS, PRIORITIZE_FRENCH_AUDIO, ANNOTATE_STREAMS et ANNOTATE_FRENCH_AUDIO sont ignorés.

Pour vérifier localement, exécuter npm install puis npm test.
