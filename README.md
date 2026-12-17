# Station RATP · Ligne 1

Projet étudiant HETIC, non affilié à la RATP ni à Île-de-France Mobilités.

- Anatole développe le serveur et les appels à PRIM dans `backend/`.
- Adama développe les quatre écrans dans `frontend/`.

## Lancer le serveur local

Avec Node.js installé, ouvrez un terminal dans `backend/`. Lancez `npm ci` pour installer les dépendances, puis `npm start` pour démarrer le serveur.

Ouvrez [localhost:3000](http://localhost:3000/) pour lire « Le serveur fonctionne ! ». Si vous avez défini `PORT` dans `.env`, utilisez ce port. Cette première route fonctionne sans clé PRIM.

## Tester la connexion à PRIM

Avec Node.js 22 ou 24, renseignez `CLE_PRIM` dans le fichier local `.env` à la racine du dépôt, puis redémarrez le serveur. Ouvrez [GET /api/test-prim](http://localhost:3000/api/test-prim). Chaque ouverture interroge le service PRIM de prochains passages pour Châtelet sur la ligne 1 et consomme une requête du quota.

La réponse contient la date de réponse de PRIM, le nombre de passages et le tableau `passages`. Chaque élément indique la `destination` du métro (ou `null` si inconnue), son `heureArriveePrevue` à Châtelet au format ISO 8601 et son `tempsAttente` en minutes entières. Affichez « Moins de 1 min » pour 0. Le serveur recalcule les durées à chaque requête.

Pour alimenter les deux écrans de Châtelet, utilisez directement les tableaux de la même réponse.

| Tableau | Sens PRIM | Direction |
| --- | --- | --- |
| `quaiA` | `Aller` | La Défense |
| `quaiB` | `Retour` | Château de Vincennes |

Le serveur écarte les arrivées passées, les horaires absents ou invalides et les passages annulés. Les passages sans sens connu restent uniquement dans `passages`. `nombrePassages` compte chaque passage retenu une seule fois.

Les trois tableaux sont triés par heure d’arrivée croissante. Par exemple, `quaiA[0]?.tempsAttente` donne l’attente du prochain métro vers La Défense. Si le quai est vide, cette expression vaut `undefined`. Lancez `node --test` dans `backend/` pour vérifier les calculs hors ligne.

Le serveur renvoie 503 si la clé manque, 502 si la requête échoue ou si PRIM signale une erreur, et 504 après dix secondes sans réponse.

## Travailler à deux

Depuis `main`, récupérez les changements avec `git pull --ff-only`. Créez une branche par tâche, par exemple `git switch -c backend/premiere-route` ou `git switch -c frontend/structure`. Ouvrez ensuite une pull request pour faire relire votre travail.

La clé PRIM reste côté serveur dans le fichier local `.env` à la racine du dépôt.
