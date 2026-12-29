'use strict';
/* AlexandrIcam — démineur vanilla. Logique pure testable sous Node,
   branchement DOM gardé par typeof document. */

var NIVEAUX = {
  debutant: { lignes: 9, colonnes: 9, mines: 10, libelle: 'Débutant (9×9, 10 mines)' },
  intermediaire: { lignes: 16, colonnes: 16, mines: 40, libelle: 'Intermédiaire (16×16, 40 mines)' }
};

function grilleVide(lignes, colonnes) {
  var grille = [];
  for (var y = 0; y < lignes; y++) {
    var ligne = [];
    for (var x = 0; x < colonnes; x++) {
      ligne.push({ x: x, y: y, mine: false, ouverte: false, drapeau: false, voisins: 0 });
    }
    grille.push(ligne);
  }
  return grille;
}

function voisines(grille, x, y) {
  var res = [];
  for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
    if (dx === 0 && dy === 0) continue;
    var nx = x + dx, ny = y + dy;
    if (grille[ny] && grille[ny][nx]) res.push(grille[ny][nx]);
  }
  return res;
}

function calculerVoisins(grille) {
  grille.forEach(function (ligne) {
    ligne.forEach(function (c) {
      c.voisins = voisines(grille, c.x, c.y).filter(function (v) { return v.mine; }).length;
    });
  });
  return grille;
}

/**
 * Crée une grille minée dont le premier clic (x,y) est sûr : ni la case
 * ni ses voisines ne portent de mine (repli : la case seule si la grille
 * est trop dense). rng injectable pour les tests (défaut Math.random).
 */
function creerGrille(lignes, colonnes, nbMines, premierX, premierY, rng) {
  rng = rng || Math.random;
  if (!(lignes > 0 && colonnes > 0)) throw new RangeError('Dimensions invalides.');
  if (nbMines < 0 || nbMines >= lignes * colonnes) throw new RangeError('Nombre de mines invalide.');
  var grille = grilleVide(lignes, colonnes);
  var interdites = {};
  if (premierX !== undefined && premierY !== undefined) {
    interdites[premierX + ',' + premierY] = true;
    voisines(grille, premierX, premierY).forEach(function (c) {
      interdites[c.x + ',' + c.y] = true;
    });
    if (lignes * colonnes - Object.keys(interdites).length < nbMines) {
      interdites = {}; interdites[premierX + ',' + premierY] = true;
    }
  }
  var candidates = [];
  grille.forEach(function (ligne) {
    ligne.forEach(function (c) { if (!interdites[c.x + ',' + c.y]) candidates.push(c); });
  });
  /* Fisher-Yates partiel : on tire nbMines cases distinctes. */
  for (var i = 0; i < nbMines; i++) {
    var j = i + Math.floor(rng() * (candidates.length - i));
    var tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
    candidates[i].mine = true;
  }
  return calculerVoisins(grille);
}

/** Révèle (x,y) avec cascade sur les cases à 0 voisin.
 *  Retourne le nombre de cases nouvellement ouvertes (-1 si mine). */
function revelerCascade(grille, x, y) {
  var depart = grille[y] && grille[y][x];
  if (!depart || depart.ouverte || depart.drapeau) return 0;
  if (depart.mine) { depart.ouverte = true; return -1; }
  var ouvertes = 0, pile = [depart];
  while (pile.length) {
    var c = pile.pop();
    if (c.ouverte || c.drapeau || c.mine) continue;
    c.ouverte = true; ouvertes++;
    if (c.voisins === 0) {
      voisines(grille, c.x, c.y).forEach(function (v) {
        if (!v.ouverte && !v.mine) pile.push(v);
      });
    }
  }
  return ouvertes;
}

function compter(grille, predicat) {
  var n = 0;
  grille.forEach(function (ligne) {
    ligne.forEach(function (c) { if (predicat(c)) n++; });
  });
  return n;
}
/** Victoire : toutes les cases sans mine sont ouvertes. */
function estGagnee(grille) {
  return compter(grille, function (c) { return !c.mine && !c.ouverte; }) === 0;
}

/* ---------- Branchement DOM ---------- */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    var elGrille = document.getElementById('dem-grille');
    if (!elGrille) return;
    var elNiveau = document.getElementById('dem-niveau');
    var elCompteur = document.getElementById('dem-compteur');
    var elChrono = document.getElementById('dem-chrono');
    var elMessage = document.getElementById('dem-message');
    var btnDrapeau = document.getElementById('dem-drapeau');
    var btnRecommencer = document.getElementById('dem-recommencer');

    var grille = null, niveau = NIVEAUX.debutant, commencee = false,
      terminee = false, modeDrapeau = false, secondes = 0, minuteur = null;

    function majCompteur() {
      var drapeaux = grille ? compter(grille, function (c) { return c.drapeau; }) : 0;
      if (elCompteur) elCompteur.textContent = 'Mines restantes : ' + (niveau.mines - drapeaux);
    }
    function majChrono() {
      if (elChrono) elChrono.textContent = 'Temps : ' + secondes + ' s';
    }
    function demarrerChrono() {
      if (minuteur) return;
      minuteur = setInterval(function () { secondes++; majChrono(); }, 1000);
    }
    function arreterChrono() {
      if (minuteur) { clearInterval(minuteur); minuteur = null; }
    }

    function dessiner() {
      elGrille.innerHTML = '';
      /* 1fr : la grille tient dans l'écran (390 px compris), les cases
       débutant font alors ~40 px ; en intermédiaire 16 colonnes
       restent forcément plus petites. */
      elGrille.style.gridTemplateColumns =
        'repeat(' + niveau.colonnes + ', minmax(0, 1fr))';
      grille.forEach(function (ligne) {
        ligne.forEach(function (c) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'dem-cell' + (c.ouverte ? ' dem-open' : '') +
            (c.drapeau && !c.ouverte ? ' dem-flag' : '') +
            (c.ouverte && c.mine ? ' dem-mine' : '');
          btn.dataset.x = c.x; btn.dataset.y = c.y;
          if (c.ouverte && c.mine) btn.textContent = '💣';
          else if (c.drapeau && !c.ouverte) btn.textContent = '🚩';
          else if (c.ouverte && c.voisins > 0) {
            btn.textContent = c.voisins; btn.dataset.voisins = c.voisins;
          }
          btn.setAttribute('aria-label',
            'Case ' + (c.x + 1) + ', ' + (c.y + 1) +
            (c.ouverte ? (c.mine ? ', mine' : ', ' + c.voisins + ' mine(s) voisine(s)')
              : c.drapeau ? ', drapeau' : ', fermée'));
          btn.disabled = terminee;
          elGrille.appendChild(btn);
        });
      });
      majCompteur();
    }

    function nouvellePartie() {
      niveau = NIVEAUX[elNiveau && elNiveau.value] || NIVEAUX.debutant;
      grille = grilleVide(niveau.lignes, niveau.colonnes);
      commencee = false; terminee = false; secondes = 0;
      arreterChrono(); majChrono();
      if (elMessage) elMessage.textContent =
        'Clique une case pour commencer : le premier clic est toujours sûr.';
      dessiner();
    }

    function refocaliser(x, y) {
      var enfants = elGrille.children;
      for (var i = 0; i < enfants.length; i++) {
        if (Number(enfants[i].dataset.x) === x &&
            Number(enfants[i].dataset.y) === y && !enfants[i].disabled) {
          enfants[i].focus({ preventScroll: true });
          return;
        }
      }
    }

    function basculerDrapeau(x, y) {
      var c = grille[y][x];
      if (terminee || c.ouverte) return;
      c.drapeau = !c.drapeau;
      dessiner();
      refocaliser(x, y);
    }

    function jouer(x, y) {
      if (terminee) return;
      if (modeDrapeau) { basculerDrapeau(x, y); return; }
      if (grille[y] && grille[y][x] && grille[y][x].drapeau) return;
      if (!commencee) {
        /* Les drapeaux posés avant le premier clic sont conservés. */
        var drapeaux = [];
        grille.forEach(function (ligne, yy) {
          ligne.forEach(function (c, xx) { if (c.drapeau) drapeaux.push([xx, yy]); });
        });
        grille = creerGrille(niveau.lignes, niveau.colonnes, niveau.mines, x, y);
        drapeaux.forEach(function (d) { grille[d[1]][d[0]].drapeau = true; });
        commencee = true; demarrerChrono();
      }
      var resultat = revelerCascade(grille, x, y);
      if (resultat === -1) {
        terminee = true; arreterChrono();
        grille.forEach(function (ligne) {
          ligne.forEach(function (c) { if (c.mine) c.ouverte = true; });
        });
        if (elMessage) elMessage.textContent =
          '💥 Boom ! Partie perdue en ' + secondes + ' s. Recommence, tu feras mieux.';
      } else if (estGagnee(grille)) {
        terminee = true; arreterChrono();
        grille.forEach(function (ligne) {
          ligne.forEach(function (c) { if (c.mine) c.drapeau = true; });
        });
        if (elMessage) elMessage.textContent =
          '🎉 Victoire en ' + secondes + ' s ! Toutes les mines sont évitées.';
      } else if (elMessage) {
        elMessage.textContent = 'À toi de jouer…';
      }
      dessiner();
      refocaliser(x, y);
    }

    elGrille.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.dem-cell');
      if (btn) jouer(Number(btn.dataset.x), Number(btn.dataset.y));
    });
    /* Flèches : déplacer le focus ; F : drapeau sur la case focalisée. */
    elGrille.addEventListener('keydown', function (ev) {
      /* Ctrl/Meta/Alt : raccourcis du navigateur (Ctrl+F chercher),
         jamais le jeu. */
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var btn = ev.target.closest('.dem-cell');
      if (!btn) return;
      var x = Number(btn.dataset.x), y = Number(btn.dataset.y);
      if (ev.key === 'f' || ev.key === 'F') {
        ev.preventDefault(); basculerDrapeau(x, y); return;
      }
      var deltas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                     ArrowUp: [0, -1], ArrowDown: [0, 1] };
      var d = deltas[ev.key];
      if (!d) return;
      var nx = x + d[0], ny = y + d[1];
      if (nx < 0 || ny < 0 || nx >= niveau.colonnes || ny >= niveau.lignes) return;
      ev.preventDefault();
      refocaliser(nx, ny);
    });
    elGrille.addEventListener('contextmenu', function (ev) {
      var btn = ev.target.closest('.dem-cell');
      if (!btn) return;
      ev.preventDefault();
      basculerDrapeau(Number(btn.dataset.x), Number(btn.dataset.y));
    });
    if (btnDrapeau) btnDrapeau.addEventListener('click', function () {
      modeDrapeau = !modeDrapeau;
      btnDrapeau.setAttribute('aria-pressed', String(modeDrapeau));
      btnDrapeau.textContent = modeDrapeau ? '🚩 Mode drapeau : activé' : '🚩 Mode drapeau';
    });
    if (btnRecommencer) btnRecommencer.addEventListener('click', nouvellePartie);
    if (elNiveau) elNiveau.addEventListener('change', nouvellePartie);
    nouvellePartie();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { NIVEAUX: NIVEAUX, grilleVide: grilleVide, voisines: voisines,
    calculerVoisins: calculerVoisins, creerGrille: creerGrille,
    revelerCascade: revelerCascade, compter: compter, estGagnee: estGagnee };
}
