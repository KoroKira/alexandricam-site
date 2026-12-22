# AlexandrIcam

Bibliothèque de fiches originales pour étudiants ingénieurs et prépas, par des étudiants, pour des étudiants. Site étudiant non officiel, sans affiliation avec l'ICAM.

**En ligne (GitHub Pages)** : https://korokira.github.io/alexandricam-site/

## Le principe : double couche

- **Public** : fiches originales relues (mécanique, maths, physique, thermodynamique, électricité, informatique), outils de calcul, recettes étudiantes, jeux. C'est cette couche qui pourra porter de la publicité.
- **Espace ICAM** : annales et documents réservés aux étudiants ICAM connectés, sans publicité, non indexés. Sur GitHub Pages, cette partie est une présentation avec connexion de démonstration étiquetée : aucun document réel n'est hébergé ici. Le vrai espace arrive avec l'hébergement définitif.

Règle absolue : aucun document d'enseignant ne passe jamais dans la partie publique.

## Structure

- `content/fiches/<slug>.html` : corps HTML de chaque fiche (sections : L'idée, Méthode, Formules à retenir, Exemple traité, Exercice, Erreurs classiques).
- `content/fiches-meta-*.json` : métadonnées des fiches (titre, matière, niveau, résumé, temps de lecture).
- `tools-src/` : sources des modules interactifs (outils, démineur, recettes).
- `build.py` : générateur statique. `python3 build.py` régénère tout le site à la racine (pages, sitemap, robots). Aucune dépendance.
- `assets/` : CSS et JS servis.

## Activer GitHub Pages

Settings → Pages → Build and deployment → Source : **Deploy from a branch**, branche `main`, dossier `/ (root)`. Le fichier `.nojekyll` est présent, les chemins sont relatifs : le site fonctionne sous `/alexandricam-site/` comme sur un domaine propre.

## Contribuer

1. Propose une fiche via une issue : titre, matière, niveau, résumé en une phrase, texte ou plan.
2. Un relecteur vérifie formules, exemple et exercice. Rien n'est publié sans relecture nommée.
3. La fiche part en ligne avec le nom de son auteur, s'il le souhaite.
4. Une erreur repérée : issue ou correction directe, l'historique reste visible.

Format d'une fiche : 600 à 1000 mots, exemple chiffré entièrement calculé, exercice avec correction dépliable (`<details>`), erreurs classiques. Formules en texte lisible dans `<span class="f">…</span>`.

## Transmission

Le site est fait pour être repris de promo en promo : code et fiches dans ce repo public, deux administrateurs minimum, guide de modération ci-dessus. Quand une promo part, la suivante prend les clés.

## Design

Catalogue dense et utilitaire : recherche immédiate, listes en lignes, zéro pitch. Fond papier chaud, accent brique tampon de bibliothèque, mode sombre neutre, pensé téléphone d'abord. Tout ajout doit passer le test : est-ce que ça aide à trouver une fiche plus vite ?

## Journal

`MISTRAL-LOG.md` trace l'usage de Mistral pendant la construction initiale (modèles, objets, tokens). Chaque fiche générée avec assistance a été relue et corrigée avant publication.
