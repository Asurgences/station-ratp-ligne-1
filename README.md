# Station RATP · Ligne 1

Projet étudiant HETIC, non affilié à la RATP ni à Île-de-France Mobilités.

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

La réponse contient la date de réponse de PRIM, le nombre de passages et le tableau `passages`. Chaque élément indique la `destination` du métro (ou `null` si inconnue), son `heureArriveePrevue` à Châtelet au format ISO 8601 et son `tempsAttente` en minutes entières. Affichez « Moins de 1 min » pour 0. Le serveur recalcule les durées à chaque requête.

Pour alimenter les deux écrans de la station sélectionnée, utilisez directement les tableaux de la même réponse.

| Tableau | Sens PRIM | Direction |
| --- | --- | --- |
| `quaiA` | `Aller` | La Défense |
| `quaiB` | `Retour` | Château de Vincennes |

Le serveur écarte les arrivées passées, les horaires absents ou invalides et les passages annulés. Les passages sans sens connu restent uniquement dans `passages`. `nombrePassages` compte chaque passage retenu une seule fois.

Les trois tableaux sont triés par heure d’arrivée croissante. Par exemple, `quaiA[0]?.tempsAttente` donne l’attente du prochain métro vers La Défense. Si le quai est vide, cette expression vaut `undefined`. Lancez `node --test` dans `backend/` pour vérifier les calculs hors ligne.

Le serveur renvoie 503 si la clé manque, 502 si la requête échoue ou si PRIM signale une erreur, et 504 après dix secondes sans réponse.

## Info trafic de la ligne 1

[GET /api/trafic](http://localhost:3000/api/trafic) consulte le rapport Navitia de PRIM au chargement, sans paramètre de station. Utilisez le champ `etat` pour choisir le message du troisième écran.

| État | Affichage |
| --- | --- |
| `perturbe` | Afficher chaque `message` de `perturbations` et, si disponible, son `titre`. Le champ `effet` contient le code PRIM ou `null`. |
| `aucune_perturbation_signalee` | Aucune perturbation en cours signalée sur la ligne 1. |
| `indisponible` | Info trafic indisponible. Même traitement si le serveur est inaccessible ou si la réponse HTTP est en erreur. |

Utilisez `textContent` pour les messages. La date de consultation est en UTC. Les alertes futures, terminées ou étiquetées « Ascenseur » sont exclues. Une alerte de station sans précision de ligne est retenue si PRIM la rattache au rapport de la ligne 1 et à une de ses stations. Les erreurs 502, 503 et 504 ne permettent pas de conclure sur l’état du trafic.

## Travailler à deux

Depuis `main`, récupérez les changements avec `git pull --ff-only`. Créez une branche par tâche, par exemple `git switch -c backend/premiere-route` ou `git switch -c frontend/structure`. Ouvrez ensuite une pull request pour faire relire votre travail.

La clé PRIM reste côté serveur dans le fichier local `.env` à la racine du dépôt.
