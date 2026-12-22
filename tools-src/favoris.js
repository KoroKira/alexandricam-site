'use strict';
/* AlexandrIcam — fiches favorites (étoile), 100 % local.
   Stockage : localStorage, clé « alexandricam-favoris-v1 », tableau
   de slugs. Aucun cookie, aucun tracker, rien ne quitte le navigateur.
   À charger avec defer APRÈS assets/app.js (voir note d'intégration) :
   le filtre « Mes fiches » se réapplique après le filtre du catalogue.
   Fonctions pures testables sous Node ; branchement DOM gardé. */

var CLE_FAVORIS = 'alexandricam-favoris-v1';

function lireFavoris(stockage) {
  try {
    var brut = stockage && stockage.getItem(CLE_FAVORIS);
    var liste = brut ? JSON.parse(brut) : [];
    return Array.isArray(liste)
      ? liste.filter(function (s) { return typeof s === 'string'; }) : [];
  } catch (e) { return []; }   /* stockage bloqué (navigation privée…) */
}
function ecrireFavoris(stockage, liste) {
  try {
    if (stockage) stockage.setItem(CLE_FAVORIS, JSON.stringify(liste));
    return true;
  } catch (e) { return false; }
}
function estFavori(liste, slug) { return liste.indexOf(slug) !== -1; }
/** Retourne une NOUVELLE liste, slug ajouté ou retiré. */
function basculerFavori(liste, slug) {
  return estFavori(liste, slug)
    ? liste.filter(function (s) { return s !== slug; })
    : liste.concat([slug]);
}
/** Slug depuis un href de fiche (« fiches/torseurs.html »,
 *  « ../fiches/torseurs.html »…) ou un chemin de page ; sinon null. */
function slugDepuisHref(href) {
  var m = /fiches\/([a-z0-9][a-z0-9-]*)\.html(?:[?#].*)?$/.exec(href || '');
  return m ? m[1] : null;
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    var stockage = null;
    try { stockage = window.localStorage; } catch (e) { /* ignoré */ }
    var favoris = lireFavoris(stockage);

    function boutonEtoile(slug, avecTexte) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fav-btn' + (avecTexte ? ' fav-fiche' : '');
      btn.dataset.slug = slug;
      majBouton(btn);
      btn.addEventListener('click', function () {
        favoris = basculerFavori(favoris, slug);
        ecrireFavoris(stockage, favoris);
        document.querySelectorAll('.fav-btn').forEach(majBouton);
        appliquerFiltreFavoris();
      });
      return btn;
    }
    function majBouton(btn) {
      var actif = estFavori(favoris, btn.dataset.slug);
      var texte = btn.classList.contains('fav-fiche');
      btn.textContent = (actif ? '★' : '☆') +
        (texte ? (actif ? ' Fiche gardée' : ' Garder cette fiche') : '');
      btn.setAttribute('aria-pressed', actif ? 'true' : 'false');
      btn.setAttribute('aria-label',
        (actif ? 'Retirer des favoris' : 'Ajouter aux favoris'));
      btn.title = actif ? 'Retirer des favoris' : 'Ajouter aux favoris';
    }

    /* Étoiles sur les lignes de fiches (accueil + catalogue). */
    document.querySelectorAll('ul.rows li > a[href]').forEach(function (a) {
      var slug = slugDepuisHref(a.getAttribute('href'));
      if (slug) a.parentNode.insertBefore(boutonEtoile(slug, false), a);
    });

    /* Bouton sur la page fiche elle-même (article.fiche + h1). */
    var article = document.querySelector('article.fiche');
    var h1 = document.querySelector('main h1');
    if (article && h1) {
      var m = /\/([a-z0-9][a-z0-9-]*)\.html$/.exec(location.pathname);
      if (m) h1.parentNode.insertBefore(boutonEtoile(m[1], true), h1.nextSibling);
    }

    /* Filtre « Mes fiches » dans le catalogue. */
    var liste = document.getElementById('cat-liste');
    var filtres = document.querySelector('.filters');
    var caseFavoris = null;
    if (liste && filtres) {
      var label = document.createElement('label');
      caseFavoris = document.createElement('input');
      caseFavoris.type = 'checkbox';
      caseFavoris.id = 'cat-favoris';
      if (new URLSearchParams(location.search).get('favoris') === '1') {
        caseFavoris.checked = true;
      }
      label.appendChild(caseFavoris);
      label.appendChild(document.createTextNode(' Mes fiches ★'));
      filtres.appendChild(label);
      caseFavoris.addEventListener('change', appliquerFiltreFavoris);
      /* app.js filtre d'abord (chargé avant) ; on réapplique ensuite
         pour que « Mes fiches » survive à la recherche et aux filtres. */
      ['cat-q', 'cat-matiere', 'cat-niveau'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) {
          el.addEventListener('input', appliquerFiltreFavoris);
          el.addEventListener('change', appliquerFiltreFavoris);
        }
      });
    }
    var reaffichageEnCours = false;
    function appliquerFiltreFavoris() {
      if (!liste || !caseFavoris) return;
      if (!caseFavoris.checked) {
        /* Décocher doit réafficher : on relance le filtre du catalogue
           (app.js écoute « input » sur cat-q), gardé contre la boucle
           puisque ce même événement nous rappelle. */
        if (reaffichageEnCours) return;
        var q = document.getElementById('cat-q');
        if (q) {
          reaffichageEnCours = true;
          q.dispatchEvent(new Event('input', { bubbles: true }));
          reaffichageEnCours = false;
        }
        return;
      }
      var n = 0;
      Array.prototype.forEach.call(liste.children, function (li) {
        var a = li.querySelector('a[href]');
        var slug = a && slugDepuisHref(a.getAttribute('href'));
        if (!estFavori(favoris, slug)) li.hidden = true;
        if (!li.hidden) n++;
      });
      var compteur = document.getElementById('cat-compteur');
      if (compteur) compteur.textContent = n + ' fiche' + (n > 1 ? 's' : '');
      var vide = document.getElementById('cat-vide');
      if (vide) vide.hidden = n !== 0;
    }
    appliquerFiltreFavoris();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CLE_FAVORIS: CLE_FAVORIS, lireFavoris: lireFavoris,
    ecrireFavoris: ecrireFavoris, estFavori: estFavori,
    basculerFavori: basculerFavori, slugDepuisHref: slugDepuisHref };
}
