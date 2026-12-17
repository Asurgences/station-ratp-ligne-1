# Station RATP · Ligne 1

Projet étudiant HETIC, non affilié à la RATP ni à Île-de-France Mobilités.

- Anatole développe le serveur et les appels à PRIM dans `backend/`.
- Adama développe les quatre écrans dans `frontend/`.

## Lancer le serveur local

Avec Node.js installé, ouvrez un terminal dans `backend/`. Lancez `npm ci` pour installer les dépendances, puis `npm start` pour démarrer le serveur.

Ouvrez [localhost:3000](http://localhost:3000/) pour lire « Le serveur fonctionne ! ». Si vous avez défini `PORT` dans `.env`, utilisez ce port. Cette première route fonctionne sans clé PRIM.

## Tester la connexion à PRIM

Avec Node.js 22 ou 24, renseignez `CLE_PRIM` dans le fichier local `.env` à la racine du dépôt, puis redémarrez le serveur. Ouvrez [GET /api/test-prim](http://localhost:3000/api/test-prim). Chaque ouverture interroge le service PRIM de prochains passages pour Châtelet sur la ligne 1 et consomme une requête du quota.

La réponse contient la date de réponse de PRIM, le nombre de passages et le tableau `passages`. Chaque élément indique la `destination` du métro et son `heureArriveePrevue` à Châtelet au format ISO 8601. Si PRIM omet une de ces valeurs, elle vaut `null`.

Pour alimenter les deux écrans de Châtelet, utilisez directement les tableaux de la même réponse.

| Tableau | Sens PRIM | Direction |
| --- | --- | --- |
| `quaiA` | `Aller` | La Défense |
| `quaiB` | `Retour` | Château de Vincennes |

Le tableau `passages` conserve tous les passages, y compris ceux dont le champ `sens` est absent ou inconnu. Ceux-ci ne sont affectés à aucun quai. `nombrePassages` compte chaque passage une seule fois.

Chaque tableau conserve l’ordre de PRIM. Le premier élément n’est donc pas forcément le prochain métro. Sans passage annoncé, les trois tableaux sont vides et `nombrePassages` vaut 0.

Le serveur renvoie 503 si la clé manque, 502 si la requête échoue ou si PRIM signale une erreur, et 504 après dix secondes sans réponse.

## Travailler à deux

Depuis `main`, récupérez les changements avec `git pull --ff-only`. Créez une branche par tâche, par exemple `git switch -c backend/premiere-route` ou `git switch -c frontend/structure`. Ouvrez ensuite une pull request pour faire relire votre travail.

La clé PRIM reste côté serveur dans le fichier local `.env` à la racine du dépôt.
