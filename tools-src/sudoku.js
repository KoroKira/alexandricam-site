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

/* ---------- Notes / candidats ----------
   notes = tableau de 81 masques de bits (bit d présent = candidat d noté).
   Fonctions pures : elles retournent un nouveau tableau, sans muter l'entrée. */

function notesVidesSudoku() {
  var notes = [];
  for (var i = 0; i < 81; i++) notes.push(0);
  return notes;
}

/** Liste triée des candidats d'un masque, ex. [2, 5, 9]. */
function listeNotesSudoku(masque) {
  var liste = [];
  for (var d = 1; d <= 9; d++) if (masque & (1 << d)) liste.push(d);
  return liste;
}

/** Les 20 cases paires d'une case : même ligne, colonne ou bloc 3x3. */
function pairsSudoku(index) {
  var l = (index / 9) | 0, c = index % 9, pairs = [], vus = {};
  var bl = ((l / 3) | 0) * 3, bc = ((c / 3) | 0) * 3, k, i;
  for (k = 0; k < 9; k++) { vus[l * 9 + k] = true; vus[k * 9 + c] = true; }
  for (var dl = 0; dl < 3; dl++) for (var dc = 0; dc < 3; dc++) {
    vus[(bl + dl) * 9 + bc + dc] = true;
  }
  delete vus[index];
  for (i in vus) pairs.push(Number(i));
  return pairs.sort(function (a, b) { return a - b; });
}

/** Ajoute ou retire le candidat `chiffre` (1..9) dans la case. */
function basculerNoteSudoku(notes, index, chiffre) {
  var copie = notes.slice();
  if (chiffre >= 1 && chiffre <= 9) copie[index] ^= (1 << chiffre);
  return copie;
}

function effacerNotesSudoku(notes, index) {
  var copie = notes.slice();
  copie[index] = 0;
  return copie;
}

/** Quand un chiffre est placé : vide les notes de la case et retire ce
    candidat des notes de ses 20 paires (ligne, colonne, bloc). */
function nettoyerNotesSudoku(notes, index, chiffre) {
  var copie = notes.slice();
  copie[index] = 0;
  if (chiffre >= 1 && chiffre <= 9) {
    var bit = ~(1 << chiffre);
    pairsSudoku(index).forEach(function (pair) { copie[pair] &= bit; });
  }
  return copie;
}

/** Chiffre 1-9 d'un événement clavier, 0 sinon. Pavé numérique sans
    NumLock : Numpad4 vaut ArrowLeft en ev.key, la flèche gagne. ev.code
    couvre AZERTY (Maj+1 donne « ! » en ev.key) et le pavé numérique. */
function chiffreClavierSudoku(ev) {
  if (/^(Arrow|Home|End|Page)/.test(ev.key || '')) return 0;
  var m = /^(?:Digit|Numpad)([1-9])$/.exec(ev.code || '');
  if (m) return Number(m[1]);
  if (ev.key >= '1' && ev.key <= '9') return Number(ev.key);
  return 0;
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
    var btnNotes = document.getElementById('sud-notes');

    var puzzle = [], solution = [], saisie = [], donne = [];
    var notes = notesVidesSudoku(), modeNotes = false;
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
        if (saisie[i]) {
          btn.textContent = String(saisie[i]);
        } else if (notes[i]) {
          /* Mini-grille 3x3 : chaque candidat à sa place fixe, lisible
             même en petit sur mobile. */
          var mini = document.createElement('span');
          mini.className = 'sud-notes';
          mini.setAttribute('aria-hidden', 'true');
          for (var d = 1; d <= 9; d++) {
            var cellule = document.createElement('span');
            cellule.textContent = (notes[i] & (1 << d)) ? String(d) : '';
            mini.appendChild(cellule);
          }
          btn.appendChild(mini);
        }
        btn.setAttribute('aria-label',
          'Ligne ' + (l + 1) + ', colonne ' + (c + 1) +
          (donne[i] ? ', indice ' + saisie[i]
            : saisie[i] ? ', ' + saisie[i]
            : notes[i] ? ', candidats ' + listeNotesSudoku(notes[i]).join(', ')
            : ', vide'));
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

    function basculerModeNotes() {
      modeNotes = !modeNotes;
      if (btnNotes) btnNotes.setAttribute('aria-pressed', String(modeNotes));
      if (elMessage) elMessage.textContent = modeNotes
        ? 'Mode notes : les chiffres saisis deviennent des candidats dans la case.'
        : 'Mode normal : les chiffres saisis remplissent la case.';
    }

    /* forcerNotes : Maj+chiffre au clavier note un candidat sans basculer
       durablement en mode notes. */
    function saisir(chiffre, forcerNotes) {
      if (terminee || selection < 0 || donne[selection]) return;
      if (chiffre === 0) {
        demarrerChrono();
        if (saisie[selection]) saisie[selection] = 0;
        else notes = effacerNotesSudoku(notes, selection);
        dessiner();
        return;
      }
      if (modeNotes || forcerNotes) {
        if (saisie[selection]) {
          if (elMessage) elMessage.textContent =
            'Case déjà remplie : efface-la avant de noter des candidats.';
          return;
        }
        demarrerChrono();
        notes = basculerNoteSudoku(notes, selection, chiffre);
        dessiner();
        return;
      }
      demarrerChrono();
      if (saisie[selection] !== chiffre &&
          chiffre !== solution[selection]) erreurs++;
      saisie[selection] = chiffre;
      notes = nettoyerNotesSudoku(notes, selection, chiffre);
      dessiner();
      verifierFin();
    }

    function nouvellePartie() {
      var niveau = SUDOKU_NIVEAUX[elNiveau && elNiveau.value] || SUDOKU_NIVEAUX.facile;
      var partie = genererSudoku(niveau.indices);
      puzzle = partie.puzzle; solution = partie.solution;
      saisie = puzzle.slice();
      donne = puzzle.map(function (v) { return v !== 0; });
      notes = notesVidesSudoku();
      modeNotes = false;
      if (btnNotes) btnNotes.setAttribute('aria-pressed', 'false');
      selection = -1; erreurs = 0; terminee = false;
      secondes = 0; demarre = false; arreterChrono();
      if (elMessage) elMessage.textContent =
        'Grille ' + niveau.libelle.toLowerCase() + ' (' + partie.indices +
        ' indices, solution unique). Touche une case, puis un chiffre.';
      dessiner();
    }

    /* Focus clavier = sélection : Tab dans la grille sélectionne la case
       focalisée, sinon les flèches agissaient sur une autre case que
       celle qu'on regarde. Mise à jour en place, sans reconstruire la
       grille (reconstruire détruirait l'élément focalisé). Le clic, lui,
       passe par pointerdown : on ignore le focusin qu'il provoque, sinon
       le premier clic sélectionnerait puis le click désélectionnerait. */
    var focusParPointeur = 0;
    elGrille.addEventListener('pointerdown', function () {
      focusParPointeur = Date.now();
    });
    elGrille.addEventListener('focusin', function (ev) {
      var btn = ev.target.closest && ev.target.closest('.sud-cell');
      if (!btn || Date.now() - focusParPointeur < 500) return;
      var index = Number(btn.dataset.index);
      if (index === selection) return;
      selection = index;
      var valeurSel = saisie[selection];
      Array.prototype.forEach.call(elGrille.children, function (cellule, i) {
        cellule.classList.toggle('sud-sel', i === selection);
        cellule.classList.toggle('sud-meme',
          !!(valeurSel && saisie[i] === valeurSel && i !== selection));
        if (i === selection) cellule.setAttribute('aria-current', 'true');
        else cellule.removeAttribute('aria-current');
      });
    });

    elGrille.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.sud-cell');
      if (!btn) return;
      var index = Number(btn.dataset.index);
      /* Re-cliquer la case sélectionnée la désélectionne (permet ensuite
         « Révéler » sur toute la grille). */
      selection = index === selection ? -1 : index;
      dessiner();
      /* Le focus reste sur la case cliquée, même désélectionnée :
         dessiner() reconstruit la grille, sans ça le focus partait
         sur body et le clavier ne répondait plus. */
      var nouveau = elGrille.children[index];
      if (nouveau) nouveau.focus();
    });

    function chiffreClavier(ev) { return chiffreClavierSudoku(ev); }
    function clavier(ev) {
      /* Ctrl/Meta/Alt : raccourcis du navigateur ou du système
         (copier, imprimer, changer d'onglet), jamais le jeu. */
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === 'Escape') {
        var avant = selection;
        selection = -1; dessiner();
        /* Focus rendu à la case désélectionnée, pas perdu sur body. */
        if (avant >= 0 && elGrille.children[avant]) {
          elGrille.children[avant].focus();
        }
        return;
      }
      if (ev.key === 'n' || ev.key === 'N') {
        ev.preventDefault(); basculerModeNotes(); return;
      }
      if (selection < 0) return;
      var l = (selection / 9) | 0, c = selection % 9, bouge = true;
      var chiffre = chiffreClavier(ev);
      if (chiffre) saisir(chiffre, ev.shiftKey);
      else if (ev.key === 'Backspace' || ev.key === 'Delete' || ev.key === '0') saisir(0);
      else if (ev.key === 'ArrowLeft') c = Math.max(0, c - 1);
      else if (ev.key === 'ArrowRight') c = Math.min(8, c + 1);
      else if (ev.key === 'ArrowUp') l = Math.max(0, l - 1);
      else if (ev.key === 'ArrowDown') l = Math.min(8, l + 1);
      else if (ev.key === 'Home') c = 0;
      else if (ev.key === 'End') c = 8;
      else if (ev.key === 'PageUp') l = 0;
      else if (ev.key === 'PageDown') l = 8;
      else bouge = false;
      if (bouge) {
        ev.preventDefault();
        selection = l * 9 + c;
        dessiner();
        var nouveau = elGrille.children[selection];
        if (nouveau) nouveau.focus();
      }
    }
    elGrille.addEventListener('keydown', clavier);
    if (elPad) elPad.addEventListener('keydown', clavier);
    if (btnNotes) btnNotes.addEventListener('click', function () {
      basculerModeNotes();
      if (selection >= 0 && elGrille.children[selection]) {
        elGrille.children[selection].focus({ preventScroll: true });
      }
    });

    if (elPad) elPad.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-chiffre]');
      if (!btn) return;
      saisir(Number(btn.dataset.chiffre));
      /* Le focus revient sur la case : le clavier enchaîne sans re-cliquer. */
      if (selection >= 0 && elGrille.children[selection]) {
        elGrille.children[selection].focus({ preventScroll: true });
      }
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
      /* Révèle la case sélectionnée ; toute la grille seulement si rien
         n'est choisi. Une case donnée sélectionnée ne doit pas tout révéler. */
      if (selection >= 0 && donne[selection]) {
        if (elMessage) elMessage.textContent =
          'Cette case est un indice de départ. Sélectionne une case vide à révéler, ou désélectionne pour révéler toute la solution.';
      } else if (selection >= 0 && !donne[selection]) {
        saisie[selection] = solution[selection];
        notes = nettoyerNotesSudoku(notes, selection, solution[selection]);
        dessiner();
        if (!verifierFin() && elMessage)
          elMessage.textContent = 'Case révélée. À toi pour la suite.';
      } else {
        saisie = solution.slice();
        notes = notesVidesSudoku();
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
    grilleValideSudoku: grilleValideSudoku, genererSudoku: genererSudoku,
    notesVidesSudoku: notesVidesSudoku, listeNotesSudoku: listeNotesSudoku,
    pairsSudoku: pairsSudoku, basculerNoteSudoku: basculerNoteSudoku,
    effacerNotesSudoku: effacerNotesSudoku,
    nettoyerNotesSudoku: nettoyerNotesSudoku,
    chiffreClavierSudoku: chiffreClavierSudoku };
}
