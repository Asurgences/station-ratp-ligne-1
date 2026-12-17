# Station RATP · Ligne 1

Projet étudiant HETIC, non affilié à la RATP ni à Île-de-France Mobilités.

## Site en ligne

[Ouvrir le site](https://station-ratp-ligne-1.vercel.app/) · [Tester les 100 écrans et comparer les données](VERIFICATION.md)

Les projets Vercel [site](https://vercel.com/anatole12/station-ratp-ligne-1) et [API](https://vercel.com/anatole12/station-ratp-ligne-1-api) sont déployés séparément. La publication est manuelle. Pour republier le site avec la CLI Vercel connectée au bon compte, se placer dans `frontend/`, exécuter `vercel link --project station-ratp-ligne-1 --scope anatole12` puis `vercel --prod --scope anatole12`. Ne jamais publier la racine du dépôt. La variable de production `CLE_PRIM` doit rester dans le projet API uniquement.

## API publique

Adresse de base : `https://station-ratp-ligne-1-api.vercel.app`

| Écran | Lien de test | Données |
| --- | --- | --- |
| Quais A et B | [Passages à Bastille](https://station-ratp-ligne-1-api.vercel.app/api/passages?station=bastille) | Une seule réponse contient `quaiA` et `quaiB`. |
| Ligne | [Stations](https://station-ratp-ligne-1-api.vercel.app/api/stations) et [trafic](https://station-ratp-ligne-1-api.vercel.app/api/trafic) | Liste ordonnée et alertes de la ligne 1 |
| Station | [Fiche de Bastille](https://station-ratp-ligne-1-api.vercel.app/api/station?station=bastille) | Correspondances, sorties et services |

Utilisez le champ `adresse` de la liste des stations à la place de `bastille`. Les appels publics ne demandent aucune clé. Les quotas quotidiens observés sont de 1 000 requêtes pour les passages et 1 000 pour Navitia. Un tableau vide signifie qu’aucun passage n’est annoncé. Une erreur HTTP signifie que les données ne sont pas disponibles.

- Anatole développe le serveur et les appels à PRIM dans `backend/`.
- Adama développe les quatre écrans dans `frontend/`.

## Lancer le serveur local

Avec Node.js installé, ouvrez un terminal dans `backend/`. Lancez `npm ci` pour installer les dépendances, puis `npm start` pour démarrer le serveur.

Ouvrez [localhost:3000](http://localhost:3000/) pour lire « Le serveur fonctionne ! ». Si vous avez défini `PORT` dans `.env`, utilisez ce port. Cette première route fonctionne sans clé PRIM.

## Choisir une station

Avec Node.js 22 ou 24, renseignez `CLE_PRIM` dans le fichier local `.env` à la racine du dépôt, puis redémarrez le serveur.

1. [GET /api/stations](http://localhost:3000/api/stations) renvoie les 25 stations dans l’ordre de La Défense à Château de Vincennes, sans consommer de requête PRIM. Pour le sélecteur, utilisez `nom` comme libellé et `adresse` comme valeur.
2. [GET /api/passages?station=bastille](http://localhost:3000/api/passages?station=bastille) interroge PRIM une seule fois pour les deux sens. La réponse contient la station sélectionnée dans `station`. L’adresse, le nom complet et l’identifiant sont acceptés. Par exemple, `la-defense`, `La Défense` et `71517` désignent la même station.

Un paramètre absent, vide ou répété donne une erreur 400. Une station inconnue donne une erreur 404. L’ancienne route [GET /api/test-prim](http://localhost:3000/api/test-prim) reste disponible pour Châtelet.

Le fichier `backend/stations.json` provient de l’API Navitia de PRIM (parcours de la ligne C01371). Pour actualiser cette liste, lancez `node importer-stations.js` dans `backend/`, puis redémarrez le serveur.

La réponse contient la date de réponse de PRIM, le nombre de passages et le tableau `passages`. Chaque élément indique la `destination` du métro (ou `null` si inconnue), les heures prévues d’arrivée et de départ au format ISO 8601 si disponibles, et le `tempsAttente` en minutes entières. À La Défense et Château de Vincennes, `heurePassage` correspond au départ prévu. Dans les 23 stations intermédiaires, elle correspond à l’arrivée prévue. Le serveur recalcule les durées à chaque requête. Zéro signifie « Moins de 1 min ».

Pour alimenter les deux écrans de la station sélectionnée, utilisez directement les tableaux de la même réponse.

| Tableau | Sens PRIM | Direction |
| --- | --- | --- |
| `quaiA` | `Aller` | La Défense |
| `quaiB` | `Retour` | Château de Vincennes |

Le serveur écarte les passages passés, les horaires absents ou invalides, les passages annulés et les rames sans embarquement. Les passages sans sens connu restent uniquement dans `passages`. `nombrePassages` compte chaque passage retenu une seule fois.

Les trois tableaux sont triés par heure de passage croissante. Par exemple, `quaiA[0]?.tempsAttente` donne l’attente du prochain métro vers La Défense. Si le quai est vide, cette expression vaut `undefined`. Lancez `node --test` dans `backend/` pour vérifier les calculs hors ligne.

Le serveur renvoie 503 si la clé manque, 502 si la requête échoue ou si PRIM signale une erreur, et 504 après dix secondes sans réponse.

## Info trafic de la ligne 1

[GET /api/trafic](http://localhost:3000/api/trafic) consulte le rapport Navitia de PRIM au chargement, sans paramètre de station. Utilisez le champ `etat` pour choisir le message du troisième écran.

| État | Affichage |
| --- | --- |
| `perturbe` | Afficher chaque `message` de `perturbations` et, si disponible, son `titre`. Le champ `effet` contient le code PRIM ou `null`. |
| `aucune_perturbation_signalee` | Aucune perturbation en cours signalée sur la ligne 1. |
| `indisponible` | Info trafic indisponible. Même traitement si le serveur est inaccessible ou si la réponse HTTP est en erreur. |

Utilisez `textContent` pour les messages. La date de consultation est en UTC. Les alertes futures, terminées ou étiquetées « Ascenseur » sont exclues. Une alerte de station sans précision de ligne est retenue si PRIM la rattache au rapport de la ligne 1 et à une de ses stations. Les erreurs 502, 503 et 504 ne permettent pas de conclure sur l’état du trafic.

## Écran 4 · Fiche station

[GET /api/station?station=bastille](http://localhost:3000/api/station?station=bastille) accepte les mêmes noms, adresses et identifiants que les passages. La réponse contient quatre champs.

| Champ | Utilisation |
| --- | --- |
| `station` | Identifiant, nom et adresse de la station choisie |
| `correspondances` | Numéros de ligne regroupés par mode, hors métro 1. Un mode absent n’a pas de ligne répertoriée sur ce pôle. |
| `sorties` | Tableau des sorties du pôle avec `numero` (parfois `null`) et `nom` |
| `services` | Jusqu’à cinq points de vente et sanitaires publics, avec `type`, `nom` et `distance` approximative en mètres à vol d’oiseau dans un rayon de 500 m |

Les fiches reflètent les données importées le 17 décembre 2026. Elles ne garantissent pas qu’un service est ouvert ni qu’une ligne circule actuellement. Les correspondances à pied vers un autre pôle ne sont pas incluses. La lecture des fiches ne consomme aucune requête PRIM.

Pour actualiser les fiches, lancez `node importer-fiches.js` dans `backend/` avec la clé PRIM configurée, puis `node --test` et redémarrez le serveur. L’import fait une requête Navitia par station et utilise les données ouvertes d’Île-de-France Mobilités sur les [gares](https://data.iledefrance-mobilites.fr/explore/dataset/emplacement-des-gares-idf/), [relations d’accès](https://data.iledefrance-mobilites.fr/explore/dataset/relations-acces/), [accès](https://data.iledefrance-mobilites.fr/explore/dataset/acces/), [points de vente](https://data.iledefrance-mobilites.fr/explore/dataset/points-de-vente/) et [sanitaires RATP](https://data.iledefrance-mobilites.fr/explore/dataset/sanitaires-reseau-ratp/).

## Vérifier et déployer l’API seule

Depuis `backend/`, lancez `npm test` pour les tests hors ligne. Avec le serveur lancé, `node verifier-api.js` vérifie les 25 fiches, les erreurs, le trafic et les passages à trois stations. Cette vérification consomme quatre appels PRIM. Les tableaux peuvent être vides hors service.

Vercel héberge uniquement `backend/`. Le fichier `index.js` exporte le serveur Express. La variable sensible `CLE_PRIM` est configurée en production. Le déploiement est manuel. Depuis `backend/` lié au projet Vercel, exécutez `npx vercel deploy --prod` après les modifications du serveur. Un push GitHub seul ne met pas à jour la production.

Après publication, lancez `node verifier-api.js https://station-ratp-ligne-1-api.vercel.app` ou le test manuel « Vérifier l’API publique » dans GitHub Actions. Vérifiez aussi les départs pendant le service.

Les routes GET de l’API sont publiques, sans cookies. Les navigateurs peuvent lire leurs réponses depuis une autre origine. Les appels aux passages et au trafic utilisent le quota du compte PRIM configuré sur le serveur.

## Travailler à deux

Depuis `main`, récupérez les changements avec `git pull --ff-only`. Créez une branche par tâche, par exemple `git switch -c backend/premiere-route` ou `git switch -c frontend/structure`. Ouvrez ensuite une pull request pour faire relire votre travail.

La clé PRIM reste côté serveur dans le fichier local `.env` à la racine du dépôt.

## Interface frontend

Le dossier `frontend/` contient la page d’accueil et les vues des quais, du plan de la ligne et de la fiche station. Depuis l’accueil, choisissez une station pour accéder à ses informations :

- **Quai A** affiche les prochains passages vers La Défense.
- **Quai B** affiche les prochains passages vers Château de Vincennes.
- **Ligne** affiche la station sélectionnée parmi ses voisines et l’état du trafic de la ligne 1.
- **Station** affiche les correspondances, les sorties et les services répertoriés.

Pour visualiser le site localement depuis la racine du dépôt avec Python installé, lancer `python -m http.server 8080 --bind 127.0.0.1 --directory frontend` puis ouvrir [l’accueil local](http://127.0.0.1:8080/). Le site utilise l’API publique, même en local. Pour tester séparément le serveur local, suivre les instructions plus haut.

L’attente est recalculée chaque seconde à partir des horaires reçus. Garder l’horloge de l’appareil à l’heure. Les écrans visibles interrogent les passages toutes les 100 secondes et le trafic toutes les deux minutes. Le retour sur l’onglet relance la lecture. Plusieurs écrans ouverts simultanément peuvent épuiser le quota partagé.
