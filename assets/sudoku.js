'use strict';
/* AlexandrIcam — sudoku vanilla. Logique pure testable sous Node,
   branchement DOM gardé par typeof document.
   Grille = tableau de 81 entiers, 0 = vide, index = ligne*9 + colonne.
   Génération : grille pleine par backtracking aléatoire, puis on creuse
   des trous en ne gardant que les retraits qui laissent une solution
   unique (comptage plafonné à 2, heuristique MRV + masques de bits). */

var SUDOKU_NIVEAUX = {
  facile:    { indices: 42, libelle: 'Facile' },
  moyen:     { indices: 34, libelle: 'Moyen' },
  difficile: { indices: 28, libelle: 'Difficile' }
};

function melangerSudoku(tab, rng) {
  for (var i = tab.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = tab[i]; tab[i] = tab[j]; tab[j] = t;
  }
  return tab;
}

/* Masques : bit d (1<<d) présent si le chiffre d est déjà utilisé. */
function masquesSudoku(grille) {
  var lignes = [0,0,0,0,0,0,0,0,0], colonnes = [0,0,0,0,0,0,0,0,0],
      blocs = [0,0,0,0,0,0,0,0,0];
  for (var i = 0; i < 81; i++) {
    var v = grille[i];
    if (!v) continue;
    var l = (i / 9) | 0, c = i % 9, b = ((l / 3) | 0) * 3 + ((c / 3) | 0);
    var bit = 1 << v;
    if ((lignes[l] & bit) || (colonnes[c] & bit) || (blocs[b] & bit)) return null;
    lignes[l] |= bit; colonnes[c] |= bit; blocs[b] |= bit;
  }
  return { lignes: lignes, colonnes: colonnes, blocs: blocs };
}

/* Choisit la case vide avec le moins de candidats (MRV).
   Retourne {index, candidats:[...]} ou null si grille pleine. */
function caseMRVSudoku(grille, m) {
  var meilleur = null;
  for (var i = 0; i < 81; i++) {
    if (grille[i]) continue;
    var l = (i / 9) | 0, c = i % 9, b = ((l / 3) | 0) * 3 + ((c / 3) | 0);
    var libres = ~(m.lignes[l] | m.colonnes[c] | m.blocs[b]) & 0x3FE;
    var candidats = [];
    for (var d = 1; d <= 9; d++) if (libres & (1 << d)) candidats.push(d);
    if (!meilleur || candidats.length < meilleur.candidats.length) {
      meilleur = { index: i, candidats: candidats };
      if (candidats.length <= 1) break;
    }
  }
  return meilleur;
}

function poserSudoku(grille, m, i, v) {
  var l = (i / 9) | 0, c = i % 9, b = ((l / 3) | 0) * 3 + ((c / 3) | 0);
  grille[i] = v;
  if (v) { var bit = 1 << v; m.lignes[l] |= bit; m.colonnes[c] |= bit; m.blocs[b] |= bit; }
}
function retirerSudoku(grille, m, i) {
  var v = grille[i]; if (!v) return;
  var l = (i / 9) | 0, c = i % 9, b = ((l / 3) | 0) * 3 + ((c / 3) | 0);
  var bit = ~(1 << v);
  m.lignes[l] &= bit; m.colonnes[c] &= bit; m.blocs[b] &= bit;
  grille[i] = 0;
}

/** Nombre de solutions, plafonné à limite (défaut 2). 0 si indices incohérents. */
function compterSolutionsSudoku(grille, limite) {
  limite = limite || 2;
  var copie = grille.slice(), m = masquesSudoku(copie);
  if (!m) return 0;
  var total = 0;
  (function chercher() {
    if (total >= limite) return;
    var choix = caseMRVSudoku(copie, m);
    if (!choix) { total++; return; }
    for (var k = 0; k < choix.candidats.length; k++) {
      poserSudoku(copie, m, choix.index, choix.candidats[k]);
      chercher();
      retirerSudoku(copie, m, choix.index);
      if (total >= limite) return;
    }
  })();
  return total;
}

/** Une solution (nouveau tableau) ou null si impossible. */
function resoudreSudoku(grille) {
  var copie = grille.slice(), m = masquesSudoku(copie);
  if (!m) return null;
  function chercher() {
    var choix = caseMRVSudoku(copie, m);
    if (!choix) return true;
    for (var k = 0; k < choix.candidats.length; k++) {
      poserSudoku(copie, m, choix.index, choix.candidats[k]);
      if (chercher()) return true;
      retirerSudoku(copie, m, choix.index);
    }
    return false;
  }
  return chercher() ? copie : null;
}

/** Grille pleine valide tirée au hasard (rng injectable pour les tests). */
function grilleCompleteSudoku(rng) {
  rng = rng || Math.random;
  var grille = [], i;
  for (i = 0; i < 81; i++) grille.push(0);
  var m = masquesSudoku(grille);
  (function remplir() {
    var choix = caseMRVSudoku(grille, m);
    if (!choix) return true;
    var candidats = melangerSudoku(choix.candidats.slice(), rng);
    for (var k = 0; k < candidats.length; k++) {
      poserSudoku(grille, m, choix.index, candidats[k]);
      if (remplir()) return true;
      retirerSudoku(grille, m, choix.index);
    }
    return false;
  })();
  return grille;
}

/** Vrai si chaque ligne/colonne/bloc contient 1..9 exactement une fois. */
function grilleValideSudoku(grille) {
  if (!grille || grille.length !== 81) return false;
  for (var i = 0; i < 81; i++) if (!(grille[i] >= 1 && grille[i] <= 9)) return false;
  return masquesSudoku(grille) !== null;
}

/**
 * Génère un puzzle à solution unique visant nbIndicesCible indices.
 * Le creusage peut s'arrêter un peu au-dessus de la cible si plus aucun
 * retrait ne préserve l'unicité : le nombre réel est retourné.
 * Retourne { puzzle, solution, indices }.
 */
function genererSudoku(nbIndicesCible, rng) {
  rng = rng || Math.random;
  var solution = grilleCompleteSudoku(rng);
  var puzzle = solution.slice();
  var ordre = [], i;
  for (i = 0; i < 81; i++) ordre.push(i);
  melangerSudoku(ordre, rng);
  var indices = 81, progres = true;
  while (indices > nbIndicesCible && progres) {
    progres = false;
    for (var k = 0; k < ordre.length && indices > nbIndicesCible; k++) {
      var idx = ordre[k];
      if (!puzzle[idx]) continue;
      var garde = puzzle[idx];
      puzzle[idx] = 0;
      if (compterSolutionsSudoku(puzzle, 2) === 1) { indices--; progres = true; }
      else puzzle[idx] = garde;
    }
  }
  return { puzzle: puzzle, solution: solution, indices: indices };
}

/* ---------- Branchement DOM ---------- */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    var elGrille = document.getElementById('sud-grille');
    if (!elGrille) return;
    var elNiveau = document.getElementById('sud-niveau');
    var elChrono = document.getElementById('sud-chrono');
    var elErreurs = document.getElementById('sud-erreurs');
    var elMessage = document.getElementById('sud-message');
    var elPad = document.getElementById('sud-pad');

    var puzzle = [], solution = [], saisie = [], donne = [];
    var selection = -1, erreurs = 0, terminee = false;
    var secondes = 0, minuteur = null, demarre = false;

    function formatTemps(s) {
      var mn = Math.floor(s / 60), sec = s % 60;
      return mn + ' min ' + (sec < 10 ? '0' : '') + sec + ' s';
    }
    function majInfos() {
      if (elChrono) elChrono.textContent = 'Temps : ' + formatTemps(secondes);
      if (elErreurs) elErreurs.textContent = 'Erreurs : ' + erreurs;
    }
    function demarrerChrono() {
      if (minuteur || demarre) return;
      demarre = true;
      minuteur = setInterval(function () { secondes++; majInfos(); }, 1000);
    }
    function arreterChrono() {
      if (minuteur) { clearInterval(minuteur); minuteur = null; }
    }

    function dessiner() {
      elGrille.innerHTML = '';
      var valeurSel = selection >= 0 ? saisie[selection] : 0;
      for (var i = 0; i < 81; i++) {
        var btn = document.createElement('button');
        btn.type = 'button';
        var l = (i / 9) | 0, c = i % 9;
        btn.className = 'sud-cell' +
          (donne[i] ? ' sud-donne' : '') +
          (i === selection ? ' sud-sel' : '') +
          (valeurSel && saisie[i] === valeurSel && i !== selection ? ' sud-meme' : '') +
          (!donne[i] && saisie[i] && saisie[i] !== solution[i] ? ' sud-erreur' : '') +
          (c % 3 === 2 && c !== 8 ? ' sud-bord-d' : '') +
          (l % 3 === 2 && l !== 8 ? ' sud-bord-b' : '');
        btn.dataset.index = i;
        btn.textContent = saisie[i] ? String(saisie[i]) : '';
        btn.setAttribute('aria-label',
          'Ligne ' + (l + 1) + ', colonne ' + (c + 1) +
          (donne[i] ? ', indice ' + saisie[i]
            : saisie[i] ? ', ' + saisie[i] : ', vide'));
        if (i === selection) btn.setAttribute('aria-current', 'true');
        elGrille.appendChild(btn);
      }
      majInfos();
    }

    function verifierFin() {
      for (var i = 0; i < 81; i++) if (saisie[i] !== solution[i]) return false;
      terminee = true; arreterChrono();
      if (elMessage) elMessage.textContent =
        'Grille terminée en ' + formatTemps(secondes) + ', ' + erreurs +
        ' erreur(s). Nouvelle partie quand tu veux.';
      return true;
    }

    function saisir(chiffre) {
      if (terminee || selection < 0 || donne[selection]) return;
      demarrerChrono();
      if (chiffre !== 0 && saisie[selection] !== chiffre &&
          chiffre !== solution[selection]) erreurs++;
      saisie[selection] = chiffre;
      dessiner();
      verifierFin();
    }

    function nouvellePartie() {
      var niveau = SUDOKU_NIVEAUX[elNiveau && elNiveau.value] || SUDOKU_NIVEAUX.facile;
      var partie = genererSudoku(niveau.indices);
      puzzle = partie.puzzle; solution = partie.solution;
      saisie = puzzle.slice();
      donne = puzzle.map(function (v) { return v !== 0; });
      selection = -1; erreurs = 0; terminee = false;
      secondes = 0; demarre = false; arreterChrono();
      if (elMessage) elMessage.textContent =
        'Grille ' + niveau.libelle.toLowerCase() + ' (' + partie.indices +
        ' indices, solution unique). Touche une case, puis un chiffre.';
      dessiner();
    }

    elGrille.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.sud-cell');
      if (!btn) return;
      selection = Number(btn.dataset.index);
      dessiner();
      var nouveau = elGrille.children[selection];
      if (nouveau) nouveau.focus();
    });

    elGrille.addEventListener('keydown', function (ev) {
      if (selection < 0) return;
      var l = (selection / 9) | 0, c = selection % 9, bouge = true;
      if (ev.key >= '1' && ev.key <= '9') { saisir(Number(ev.key)); }
      else if (ev.key === 'Backspace' || ev.key === 'Delete' || ev.key === '0') saisir(0);
      else if (ev.key === 'ArrowLeft') c = Math.max(0, c - 1);
      else if (ev.key === 'ArrowRight') c = Math.min(8, c + 1);
      else if (ev.key === 'ArrowUp') l = Math.max(0, l - 1);
      else if (ev.key === 'ArrowDown') l = Math.min(8, l + 1);
      else bouge = false;
      if (bouge) {
        ev.preventDefault();
        selection = l * 9 + c;
        dessiner();
        var nouveau = elGrille.children[selection];
        if (nouveau) nouveau.focus();
      }
    });

    if (elPad) elPad.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-chiffre]');
      if (btn) saisir(Number(btn.dataset.chiffre));
    });

    var btnNouvelle = document.getElementById('sud-nouvelle');
    if (btnNouvelle) btnNouvelle.addEventListener('click', nouvellePartie);
    if (elNiveau) elNiveau.addEventListener('change', nouvellePartie);

    var btnVerifier = document.getElementById('sud-verifier');
    if (btnVerifier) btnVerifier.addEventListener('click', function () {
      var fausses = 0, vides = 0;
      for (var i = 0; i < 81; i++) {
        if (!saisie[i]) vides++;
        else if (saisie[i] !== solution[i]) fausses++;
      }
      if (elMessage) elMessage.textContent = fausses === 0 && vides === 0
        ? 'Tout est juste.'
        : 'Vérification : ' + fausses + ' case(s) fausse(s) (en brique), ' +
          vides + ' case(s) encore vide(s).';
      dessiner();
    });

    var btnReveler = document.getElementById('sud-reveler');
    if (btnReveler) btnReveler.addEventListener('click', function () {
      /* Révèle la case sélectionnée, ou toute la grille si rien n'est choisi. */
      if (selection >= 0 && !donne[selection]) {
        saisie[selection] = solution[selection];
        dessiner();
        if (!verifierFin() && elMessage)
          elMessage.textContent = 'Case révélée. À toi pour la suite.';
      } else {
        saisie = solution.slice();
        terminee = true; arreterChrono(); dessiner();
        if (elMessage) elMessage.textContent =
          'Solution affichée. Lance une nouvelle partie pour retenter.';
      }
    });

    nouvellePartie();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SUDOKU_NIVEAUX: SUDOKU_NIVEAUX,
    compterSolutionsSudoku: compterSolutionsSudoku,
    resoudreSudoku: resoudreSudoku, grilleCompleteSudoku: grilleCompleteSudoku,
    grilleValideSudoku: grilleValideSudoku, genererSudoku: genererSudoku };
}
