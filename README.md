# Station RATP · Ligne 1

Projet étudiant HETIC, non affilié à la RATP ni à Île-de-France Mobilités.

- Anatole développe le serveur et les appels à PRIM dans `backend/`.
- Adama développe les quatre écrans dans `frontend/`.

Les deux dossiers sont vides. Aucune installation à faire pour le moment.

## Travailler à deux

Depuis `main`, récupérez les changements avec `git pull --ff-only`. Créez une branche par tâche, par exemple `git switch -c backend/premiere-route` ou `git switch -c frontend/structure`. Ouvrez ensuite une pull request pour faire relire votre travail.

La clé PRIM reste côté serveur dans le fichier local `.env` à la racine du dépôt. Si ce fichier manque, copiez `.env.example` dans `.env` avant de renseigner la clé.
