# Station RATP · Métro 1

Projet étudiant HETIC, non affilié à la RATP ni à Île-de-France Mobilités.

## Lancer le projet

Utilisez Node.js 24 ou 22.12 minimum. Aucune dépendance à installer.

1. Après clonage, copiez `.env.example` dans `.env`. Si le fichier existe déjà, conservez-le.
2. Renseignez `CLE_PRIM` avec une clé [PRIM](https://prim.iledefrance-mobilites.fr/) autorisée pour les prochains passages et Navitia. Ne la partagez pas sur GitHub.
3. Lancez `npm start` depuis la racine du dépôt. Sous PowerShell, utilisez `npm.cmd start` si les scripts sont désactivés.
4. Ouvrez [la station](http://127.0.0.1:3000/), choisissez une station et un écran puis cliquez sur Afficher.

Exemples pour Châtelet · [Quai A](http://127.0.0.1:3000/?station=71264&ecran=a) · [Quai B](http://127.0.0.1:3000/?station=71264&ecran=b) · [Ligne](http://127.0.0.1:3000/?station=71264&ecran=ligne) · [Station](http://127.0.0.1:3000/?station=71264&ecran=station)

Rechargez manuellement pour obtenir de nouvelles prévisions. L’heure de consultation est affichée en heure de Paris. Les attentes sont calculées à cette heure, en minutes entières. Pas de mise à jour automatique.

## Répartition

- **Anatole** maintient `backend/`, `api/info.js`, `scripts/` et le serveur local.
- **Adama** intègre le Figma dans `public/index.html` et `public/style.css`. Le rendu des données se trouve dans `public/ecrans.js`. Conservez les identifiants HTML utilisés par le script et la mention HETIC.
- Créez une branche par fonctionnalité et relisez les changements ensemble avant fusion.

## Chemin des données

```text
Navigateur → GET /api/info → serveur Node ou fonction Vercel
                              ├─ stations → donnees/stations.json
                              ├─ passages → PRIM stop-monitoring
                              └─ trafic   → PRIM Navitia traffic_reports
Navigateur ← JSON filtré ← serveur (clé PRIM côté serveur uniquement)
```

| Requête GET | Résultat |
| --- | --- |
| /api/info?type=stations | Tableau ordonné des stations avec id, nom, correspondances, sorties et services |
| /api/info?type=passages&station=71264 | date et resultat contenant Aller vers La Défense et Retour vers Château de Vincennes |
| /api/info?type=trafic | date et resultat contenant les alertes actives concernant la ligne |

Les dates sont en millisecondes Unix. Cache de 15 secondes par instance pour les données temps réel. Codes 400 pour une demande invalide, 405 pour une méthode refusée et 503 si la source ne répond pas. Une erreur de trafic ne signifie jamais que la circulation est normale.

## Sources et vérifications

- `npm test` lance les tests hors ligne avec des données de test isolées.
- `npm run verifier` interroge le trafic et les 25 stations. Cette commande consomme le quota PRIM.
- `npm run donnees` régénère le référentiel depuis les parcours Navitia et les jeux de données ouverts d’Île-de-France Mobilités. Relisez le diff avant de le publier.

Sources [Île-de-France Mobilités](https://data.iledefrance-mobilites.fr/) · [gares](https://data.iledefrance-mobilites.fr/explore/dataset/emplacement-des-gares-idf/), [relations des accès](https://data.iledefrance-mobilites.fr/explore/dataset/relations-acces/), [accès](https://data.iledefrance-mobilites.fr/explore/dataset/acces/), [points de vente](https://data.iledefrance-mobilites.fr/explore/dataset/points-de-vente/) et [sanitaires RATP](https://data.iledefrance-mobilites.fr/explore/dataset/sanitaires-reseau-ratp/). Premier import le 16 décembre 2026.

Les correspondances ferroviaires sont celles du même pôle IDFM. Les bus et les liaisons à pied vers un autre pôle ne sont pas inclus. Les services sont limités aux cinq plus proches dans un rayon de 500 m à vol d’oiseau. Le plan est une liste ordonnée à habiller dans Figma.

## Hébergement Vercel

Importez le dépôt à sa racine avec le préréglage Other, sans commande de compilation. Le dossier public contient les fichiers statiques. Définissez la variable serveur sensible `CLE_PRIM` dans les paramètres du projet avant de déployer. Ne lui ajoutez aucun préfixe public. Vérifiez les quatre liens sur le domaine obtenu et contrôlez que /.env répond 404. GitHub Pages seul ne peut pas exécuter le serveur.
