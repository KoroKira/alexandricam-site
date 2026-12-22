# Intégration lot OUTILS + RECETTES + POLISH (coordinateur)

État livré dans `tools-src/` : `outils.js` + `outils.html-fragment.html`
(6 outils), `recettes-data.json` + copie embarquée de `recettes.js`
(16 recettes, logique inchangée), `print.css`, `favoris.js`,
`test-outils.js` étendu (vert : `cd tools-src && node test-outils.js`).
`build.py`, `assets/style.css`, `assets/app.js` non touchés.

## 1. Outils + recettes : rien à coder, juste rebuild

`build.py` copie déjà `tools-src/outils.js`, `recettes.js` vers
`assets/` et `recettes-data.json` à la racine : un rebuild suffit.
Deux retouches de texte conseillées dans `build.py` (page Outils) :

- `<p class="muted">Trois calculateurs qui calculent vraiment…` →
  « Six calculateurs qui calculent vraiment, dans ton navigateur,
  sans rien envoyer nulle part. »
- meta description Outils : ajouter « statistiques, équation du
  second degré et torseurs » à la liste existante.
- Accueil, accès rapide Outils : la desc peut devenir « Flexion de
  poutre, conversions, rendements, statistiques, second degré,
  torseurs. » (optionnel)

Recettes : `recettes.js` gère 16 entrées sans aucun changement de
logique (rendu et panier bouclent sur le tableau). Seule la copie
embarquée `RECETTES` a été resynchronisée avec le JSON (nécessaire
au mode `file://` et au test d'égalité JSON/copie). Schéma gardé
exactement : pas de champ `difficulte` ajouté (il n'existait pas) ;
si on le veut un jour, ajouter la clé aux 16 recettes + l'afficher
dans `dessinerRecettes` (meta), rien d'autre.

## 2. print.css

Option A (recommandée) : dans `page()` de `build.py`, après le lien
`style.css` :

```html
<link rel="stylesheet" href="{p}assets/print.css" media="print">
```

et ajouter `print.css` à la copie d'assets en fin de `build()`
(à côté de la boucle `["outils.js", "demineur.js", "recettes.js"]`,
par exemple `shutil.copyfile(ROOT/"tools-src"/"print.css",
ROOT/"assets"/"print.css")`).

Option B : coller le contenu de `print.css` en fin de
`assets/style.css` (tout est déjà dans `@media print` + `@page`,
aucun effet écran). Ne pas faire les deux.

Renfort correction d'exercice : le CSS force l'affichage du
`<details>` fermé (`::details-content` + repli), mais tous les
navigateurs ne le respectent pas encore. Ajouter dans
`assets/app.js` (5 lignes, aucune donnée) :

```js
window.addEventListener("beforeprint", function () {
  document.querySelectorAll("details:not([open])").forEach(function (d) {
    d.open = true;
  });
});
```

## 3. favoris.js

Dans `page()` de `build.py`, après le script `app.js` (l'ordre
`defer` garantit que le filtre catalogue d'`app.js` tourne avant
la réapplication « Mes fiches ») :

```html
<script src="{p}assets/favoris.js" defer></script>
```

et copier `tools-src/favoris.js` vers `assets/` comme les autres
(ajouter `"favoris.js"` à la boucle de copie). Aucun changement
dans `app.js` : les étoiles sont ajoutées aux lignes `ul.rows`
dont le lien vise `fiches/<slug>.html`, le bouton « Garder cette
fiche » après le `h1` des pages fiche, la case « Mes fiches ★ »
dans `.filters` du catalogue (aussi activable par
`fiches/?favoris=1`). Stockage `localStorage`
(`alexandricam-favoris-v1`, tableau de slugs), aucun cookie.

CSS à ajouter en fin de `assets/style.css` (sinon boutons par
défaut du navigateur, fonctionnels mais moches) :

```css
.fav-btn{background:none;border:0;color:var(--muted);cursor:pointer;
  font-size:1.05rem;line-height:1;padding:2px 4px}
.fav-btn[aria-pressed="true"]{color:var(--brick)}
.fav-fiche{border:1px solid var(--line);border-radius:2px;
  padding:8px 12px;font-size:.95rem;color:var(--ink);margin:6px 0}
.fav-fiche[aria-pressed="true"]{border-color:var(--brick);color:var(--brick)}
```

Mention confidentialité : la page dit « aucun cookie de mesure,
aucun tracker » ; les favoris restent dans le navigateur, on peut
ajouter une phrase : « Tes fiches favorites sont gardées dans ton
navigateur (localStorage), jamais envoyées. »

## 4. Recherche globale d'en-tête : absente, proposition minimale

Constat : l'en-tête (`page()`) n'a que logo + nav ; la recherche
n'existe qu'en hero d'accueil et dans le catalogue. Le catalogue
lit déjà `?q=` (app.js), donc le minimum est un formulaire GET
dans l'en-tête, zéro JS nouveau. Dans `page()`, après
`<nav class="main">{nav}</nav>` :

```html
<form class="searchbox searchbox-head" action="{p}fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
```

CSS à ajouter à `style.css` (compact, téléphone d'abord ; sur
petit écran il passe sous la nav grâce au `flex-wrap` existant de
`header.site .wrap`) :

```css
.searchbox-head{margin:0;flex:1 1 220px;max-width:340px}
.searchbox-head input[type=search]{padding:7px 10px;font-size:.95rem}
.searchbox-head button{padding:7px 12px;font-size:.95rem}
@media (max-width:640px){.searchbox-head{max-width:none;flex-basis:100%}}
```

Non implémenté ici (périmètre : note seulement). Si retenu,
penser à retirer ou garder le hero d'accueil (doublon acceptable,
le hero reste l'entrée principale sur mobile).

## 5. Vérifications faites

- `node tools-src/test-outils.js` : vert (anciens outils, démineur,
  16 recettes, statistiques, second degré, torseurs, favoris,
  print.css).
- IDs du fragment croisés avec les références de `outils.js` :
  aucun manquant, 6 `data-action` toutes branchées.
- Pas de test navigateur réel dans ce lot : à l'intégration,
  ouvrir `outils.html` (6 résultats pré-remplis affichés),
  `recettes.html` (16 cartes), une fiche (étoile + aperçu avant
  impression), le catalogue (étoiles + « Mes fiches »).
