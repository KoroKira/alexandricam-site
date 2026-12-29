'use strict';
/* AlexandrIcam — tetris vanilla. Logique pure testable sous Node,
   branchement DOM gardé par typeof document.
   Plateau = 20 lignes × 10 colonnes d'entiers (0 vide, 1..7 = pièce posée).
   Rotations SRS (tables de kicks officielles JLSTZ et I, orientations
   0/R/2/L), réserve (hold, une fois par pièce), délai de verrouillage
   500 ms avec au plus 15 resets par déplacement/rotation au sol.
   Rendu canvas aux couleurs papier/brique du site, aucun néon. */

var TETRIS_COLONNES = 10, TETRIS_LIGNES = 20;

/* Formes de départ des 7 tétraminos (matrices carrées, rotation horaire
   autour du centre). L'index + 1 sert de valeur dans le plateau. */
var TETRIS_PIECES = {
  I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1],[0,0,0]],
  S: [[0,1,1],[1,1,0],[0,0,0]],
  Z: [[1,1,0],[0,1,1],[0,0,0]],
  J: [[1,0,0],[1,1,1],[0,0,0]],
  L: [[0,0,1],[1,1,1],[0,0,0]]
};
var TETRIS_ORDRE = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

function plateauVideTetris() {
  var plateau = [];
  for (var y = 0; y < TETRIS_LIGNES; y++) {
    var ligne = [];
    for (var x = 0; x < TETRIS_COLONNES; x++) ligne.push(0);
    plateau.push(ligne);
  }
  return plateau;
}

function copierFormeTetris(forme) {
  return forme.map(function (ligne) { return ligne.slice(); });
}

/** Rotation horaire d'une matrice carrée (nouvelle matrice). */
function rotationHoraireTetris(forme) {
  var n = forme.length, res = [];
  for (var y = 0; y < n; y++) {
    var ligne = [];
    for (var x = 0; x < n; x++) ligne.push(forme[n - 1 - x][y]);
    res.push(ligne);
  }
  return res;
}

/** Rotation antihoraire d'une matrice carrée (nouvelle matrice). */
function rotationAntihoraireTetris(forme) {
  var n = forme.length, res = [];
  for (var y = 0; y < n; y++) {
    var ligne = [];
    for (var x = 0; x < n; x++) ligne.push(forme[x][n - 1 - y]);
    res.push(ligne);
  }
  return res;
}

/* Orientations SRS : 0 = départ, 1 = R (horaire), 2 = demi-tour, 3 = L.
   Les matrices de départ ci-dessus sont les orientations 0 du SRS et la
   rotation de matrice autour du centre cycle exactement par R, 2, L.
   Tables de kicks officielles, converties en coordonnées écran
   (y vers le bas, donc dy inversé par rapport à la notation SRS). */
var TETRIS_ORIENTATIONS = ['0', 'R', '2', 'L'];
var TETRIS_KICKS_JLSTZ = {
  '0>R': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  'R>0': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
  'R>2': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
  '2>R': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '2>L': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
  'L>2': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  'L>0': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '0>L': [[0,0],[1,0],[1,-1],[0,2],[1,2]]
};
var TETRIS_KICKS_I = {
  '0>R': [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
  'R>0': [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
  'R>2': [[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
  '2>R': [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
  '2>L': [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
  'L>2': [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
  'L>0': [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
  '0>L': [[0,0],[-1,0],[2,0],[-1,-2],[2,1]]
};

function formesEgalesTetris(a, b) {
  if (a.length !== b.length) return false;
  for (var y = 0; y < a.length; y++) {
    if (a[y].join('') !== b[y].join('')) return false;
  }
  return true;
}

/** Retrouve {lettre, orientation} d'une forme (hors O, invariante).
    Permet d'appeler essayerRotationTetris sans contexte, comme avant. */
function identifierPieceTetris(forme) {
  for (var i = 0; i < TETRIS_ORDRE.length; i++) {
    var lettre = TETRIS_ORDRE[i], f = TETRIS_PIECES[lettre];
    for (var o = 0; o < 4; o++) {
      if (formesEgalesTetris(f, forme)) return { lettre: lettre, orientation: o };
      f = rotationHoraireTetris(f);
    }
  }
  return null;
}

/** Vrai si la forme placée en (x,y) sort du plateau ou chevauche un bloc.
    Les cellules au-dessus du plateau (y < 0) sont tolérées. */
function collisionTetris(plateau, forme, x, y) {
  for (var dy = 0; dy < forme.length; dy++) {
    for (var dx = 0; dx < forme[dy].length; dx++) {
      if (!forme[dy][dx]) continue;
      var px = x + dx, py = y + dy;
      if (px < 0 || px >= TETRIS_COLONNES || py >= TETRIS_LIGNES) return true;
      if (py >= 0 && plateau[py][px]) return true;
    }
  }
  return false;
}

/** Tente une rotation SRS. options : {lettre, orientation, sens}
    (sens 1 = horaire, -1 = antihoraire) ; sans options, la pièce et son
    orientation sont déduites de la forme et le sens est horaire.
    Applique les 5 kicks officiels dans l'ordre.
    Retourne {forme, x, y, orientation, kick} ou null si impossible. */
function essayerRotationTetris(plateau, forme, x, y, options) {
  options = options || {};
  var sens = options.sens === -1 ? -1 : 1;
  var lettre = options.lettre, orientation = options.orientation;
  if (!lettre || orientation === undefined) {
    var id = identifierPieceTetris(forme);
    if (!id) return null;
    lettre = lettre || id.lettre;
    if (orientation === undefined) orientation = id.orientation;
  }
  if (lettre === 'O') {
    return collisionTetris(plateau, forme, x, y) ? null
      : { forme: copierFormeTetris(forme), x: x, y: y, orientation: 0, kick: 0 };
  }
  var nouvelleOrientation = (orientation + sens + 4) % 4;
  var tournee = sens === 1 ? rotationHoraireTetris(forme)
                           : rotationAntihoraireTetris(forme);
  var cle = TETRIS_ORIENTATIONS[orientation] + '>' +
            TETRIS_ORIENTATIONS[nouvelleOrientation];
  var kicks = (lettre === 'I' ? TETRIS_KICKS_I : TETRIS_KICKS_JLSTZ)[cle];
  for (var i = 0; i < kicks.length; i++) {
    var nx = x + kicks[i][0], ny = y + kicks[i][1];
    if (!collisionTetris(plateau, tournee, nx, ny)) {
      return { forme: tournee, x: nx, y: ny,
               orientation: nouvelleOrientation, kick: i };
    }
  }
  return null;
}

/** Vrai si une rotation aboutit au même placement (pièce O) : elle ne
    doit pas relancer le délai de verrouillage, rien n'a bougé. */
function memePlacementTetris(forme, x, y, res) {
  if (!res || res.x !== x || res.y !== y) return false;
  return JSON.stringify(res.forme) === JSON.stringify(forme);
}

/* ---------- Réserve (hold) ----------
   État {reserve: lettre|null, utilisee: bool}. Une seule utilisation par
   pièce : utilisee repasse à false quand une pièce se verrouille. */
function nouvelEtatReserveTetris() {
  return { reserve: null, utilisee: false };
}

/** Échange la pièce courante avec la réserve.
    Retourne {etat, nouvelle, consommeSuivante} ou null si déjà utilisée
    pour cette pièce. consommeSuivante = réserve vide : la nouvelle pièce
    est la « suivante » et l'appelant doit en tirer une autre. */
function echangerReserveTetris(etat, lettreCourante, lettreSuivante) {
  if (etat.utilisee) return null;
  if (etat.reserve === null) {
    return { etat: { reserve: lettreCourante, utilisee: true },
             nouvelle: lettreSuivante, consommeSuivante: true };
  }
  return { etat: { reserve: lettreCourante, utilisee: true },
           nouvelle: etat.reserve, consommeSuivante: false };
}

/** À appeler au verrouillage d'une pièce : la réserve redevient libre. */
function libererReserveTetris(etat) {
  return { reserve: etat.reserve, utilisee: false };
}

/* ---------- Délai de verrouillage (lock delay) ----------
   Au sol, la pièce ne se fige qu'après TETRIS_DELAI_VERROUILLAGE ms.
   Un déplacement/rotation réussi au sol relance le délai, au plus
   TETRIS_RESETS_MAX fois ; descendre plus bas que jamais pour cette
   pièce remet le compteur de resets à zéro (règle « move reset » SRS).
   État {depuis: ms|null, resets: n, plusBas: y max atteint}. */
var TETRIS_DELAI_VERROUILLAGE = 500;
var TETRIS_RESETS_MAX = 15;

function nouvelEtatVerrouillageTetris() {
  return { depuis: null, resets: 0, plusBas: -Infinity };
}

/** La pièce est au sol à l'instant `maintenant`, à la hauteur y.
    Démarre le délai s'il ne tourne pas ; un nouveau point bas relance
    le délai et le compteur de resets. Retourne le nouvel état. */
function toucherSolTetris(etat, maintenant, y) {
  var res = { depuis: etat.depuis, resets: etat.resets, plusBas: etat.plusBas };
  if (y > res.plusBas) {
    res.plusBas = y; res.resets = 0; res.depuis = maintenant;
  } else if (res.depuis === null) {
    res.depuis = maintenant;
  }
  return res;
}

/** La pièce n'est plus au sol (déplacée au-dessus d'un trou, etc.). */
function quitterSolTetris(etat, y) {
  return { depuis: null, resets: etat.resets,
           plusBas: Math.max(etat.plusBas, y) };
}

/** Déplacement ou rotation réussi : si la pièce reste au sol, relance
    le délai (dans la limite des resets) ; sinon le délai s'arrête. */
function reinitialiserVerrouillageTetris(etat, maintenant, auSol, y) {
  if (!auSol) return quitterSolTetris(etat, y);
  if (y > etat.plusBas) return toucherSolTetris(etat, maintenant, y);
  if (etat.resets >= TETRIS_RESETS_MAX) {
    return { depuis: etat.depuis === null ? maintenant : etat.depuis,
             resets: etat.resets, plusBas: etat.plusBas };
  }
  return { depuis: maintenant, resets: etat.resets + 1, plusBas: etat.plusBas };
}

/** Vrai quand le délai au sol est écoulé : il faut verrouiller. */
function doitVerrouillerTetris(etat, maintenant, auSol) {
  return !!(auSol && etat.depuis !== null &&
            maintenant - etat.depuis >= TETRIS_DELAI_VERROUILLAGE);
}

/** Nouveau plateau avec la pièce figée (valeur 1..7). Ne mute pas l'entrée. */
function poserPieceTetris(plateau, forme, x, y, valeur) {
  var res = plateau.map(function (ligne) { return ligne.slice(); });
  for (var dy = 0; dy < forme.length; dy++) {
    for (var dx = 0; dx < forme[dy].length; dx++) {
      if (!forme[dy][dx]) continue;
      var px = x + dx, py = y + dy;
      if (py >= 0 && py < TETRIS_LIGNES && px >= 0 && px < TETRIS_COLONNES) {
        res[py][px] = valeur;
      }
    }
  }
  return res;
}

/** Retire les lignes pleines, complète en haut. {plateau, lignes} */
function supprimerLignesTetris(plateau) {
  var gardees = plateau.filter(function (ligne) {
    return ligne.some(function (c) { return c === 0; });
  });
  var lignes = TETRIS_LIGNES - gardees.length;
  while (gardees.length < TETRIS_LIGNES) {
    var vide = [];
    for (var x = 0; x < TETRIS_COLONNES; x++) vide.push(0);
    gardees.unshift(vide);
  }
  return { plateau: gardees, lignes: lignes };
}

/** Barème classique : 100/300/500/800 × niveau. */
function scoreLignesTetris(lignes, niveau) {
  return [0, 100, 300, 500, 800][lignes] * niveau;
}

/** Intervalle de chute (ms) selon le niveau : 800 ms au niveau 1,
    −70 ms par niveau, plancher 80 ms. */
function intervalleTetris(niveau) {
  return Math.max(80, 800 - (niveau - 1) * 70);
}

/** Sac de 7 pièces mélangées (chaque tétramino une fois par sac). */
function sacTetris(rng) {
  rng = rng || Math.random;
  var sac = TETRIS_ORDRE.slice();
  for (var i = sac.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = sac[i]; sac[i] = sac[j]; sac[j] = t;
  }
  return sac;
}

/* ---------- Branchement DOM ---------- */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    var canvas = document.getElementById('tet-canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var canvasSuivante = document.getElementById('tet-suivante');
    var ctxSuivante = canvasSuivante ? canvasSuivante.getContext('2d') : null;
    var canvasReserve = document.getElementById('tet-reserve');
    var ctxReserve = canvasReserve ? canvasReserve.getContext('2d') : null;
    var elScore = document.getElementById('tet-score');
    var elNiveau = document.getElementById('tet-niveau');
    var elLignes = document.getElementById('tet-lignes');
    var elMessage = document.getElementById('tet-message');
    var section = document.getElementById('tet-section');

    /* Couleurs mates accordées au papier/brique, lisibles en clair et sombre. */
    var COULEURS = ['', '#7a8b99', '#c9a227', '#a63d2a', '#5d7a4e',
                    '#8e4a5b', '#4e6e7e', '#b06a35'];

    var plateau, piece, suivante, sac;
    var score, lignesTotales, niveau, enPause, terminee, demarree;
    var minuteur = null, minuteurVerrou = null, pauseDepuis = null;
    var reserve = nouvelEtatReserveTetris();
    var verrou = nouvelEtatVerrouillageTetris();

    function nouvellePiece(lettre) {
      var forme = copierFormeTetris(TETRIS_PIECES[lettre]);
      return { lettre: lettre, forme: forme, orientation: 0,
               valeur: TETRIS_ORDRE.indexOf(lettre) + 1,
               x: Math.floor((TETRIS_COLONNES - forme.length) / 2), y: -1 };
    }
    function tirer() {
      if (!sac.length) sac = sacTetris();
      return sac.pop();
    }

    function couleurFond() {
      var style = getComputedStyle(document.documentElement);
      return style.getPropertyValue('--field').trim() || '#fffdf8';
    }
    function couleurLigne() {
      var style = getComputedStyle(document.documentElement);
      return style.getPropertyValue('--line').trim() || '#ddd0bd';
    }

    function dessinerCase(c, px, py, taille, valeur, fantome) {
      if (fantome) {
        c.strokeStyle = COULEURS[valeur];
        c.lineWidth = 1.5;
        c.strokeRect(px + 2, py + 2, taille - 4, taille - 4);
        return;
      }
      c.fillStyle = COULEURS[valeur];
      c.fillRect(px + 1, py + 1, taille - 2, taille - 2);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(px + 1, py + 1, taille - 2, 4);
    }

    function dessiner() {
      var taille = canvas.width / TETRIS_COLONNES;
      ctx.fillStyle = couleurFond();
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = couleurLigne();
      ctx.lineWidth = 1;
      for (var gx = 1; gx < TETRIS_COLONNES; gx++) {
        ctx.beginPath(); ctx.moveTo(gx * taille, 0);
        ctx.lineTo(gx * taille, canvas.height); ctx.stroke();
      }
      for (var gy = 1; gy < TETRIS_LIGNES; gy++) {
        ctx.beginPath(); ctx.moveTo(0, gy * taille);
        ctx.lineTo(canvas.width, gy * taille); ctx.stroke();
      }
      var y, x;
      for (y = 0; y < TETRIS_LIGNES; y++) {
        for (x = 0; x < TETRIS_COLONNES; x++) {
          if (plateau[y][x]) {
            dessinerCase(ctx, x * taille, y * taille, taille, plateau[y][x], false);
          }
        }
      }
      if (piece && !terminee) {
        /* Ombre d'atterrissage. */
        var yFantome = piece.y;
        while (!collisionTetris(plateau, piece.forme, piece.x, yFantome + 1)) yFantome++;
        if (yFantome > piece.y) {
          piece.forme.forEach(function (ligne, dy) {
            ligne.forEach(function (cellule, dx) {
              if (cellule && yFantome + dy >= 0) {
                dessinerCase(ctx, (piece.x + dx) * taille,
                  (yFantome + dy) * taille, taille, piece.valeur, true);
              }
            });
          });
        }
        piece.forme.forEach(function (ligne, dy) {
          ligne.forEach(function (cellule, dx) {
            if (cellule && piece.y + dy >= 0) {
              dessinerCase(ctx, (piece.x + dx) * taille,
                (piece.y + dy) * taille, taille, piece.valeur, false);
            }
          });
        });
      }
      dessinerApercu(ctxSuivante, canvasSuivante, suivante, false);
      /* Réserve grisée quand elle a déjà servi pour la pièce en cours. */
      dessinerApercu(ctxReserve, canvasReserve, reserve.reserve,
                     reserve.utilisee);
      if (elScore) elScore.textContent = 'Score : ' + score;
      if (elNiveau) elNiveau.textContent = 'Niveau : ' + niveau;
      if (elLignes) elLignes.textContent = 'Lignes : ' + lignesTotales;
    }

    function dessinerApercu(c, cnv, lettre, grise) {
      if (!c || !cnv) return;
      var t2 = cnv.width / 4;
      c.fillStyle = couleurFond();
      c.fillRect(0, 0, cnv.width, cnv.height);
      if (!lettre) return;
      c.save();
      if (grise) c.globalAlpha = 0.3;
      var forme = TETRIS_PIECES[lettre];
      var ox = (4 - forme.length) / 2, oy = (4 - forme.length) / 2;
      forme.forEach(function (ligne, dy) {
        ligne.forEach(function (cellule, dx) {
          if (cellule) {
            dessinerCase(c, (ox + dx) * t2, (oy + dy) * t2, t2,
              TETRIS_ORDRE.indexOf(lettre) + 1, false);
          }
        });
      });
      c.restore();
    }

    function message(texte) { if (elMessage) elMessage.textContent = texte; }

    function programmer() {
      if (minuteur) clearInterval(minuteur);
      minuteur = setInterval(function () {
        if (!enPause && !terminee && demarree) descendre(false);
      }, intervalleTetris(niveau));
      if (!minuteurVerrou) {
        /* Contrôle fin du délai de verrouillage (50 ms). */
        minuteurVerrou = setInterval(function () {
          if (enPause || terminee || !demarree || !piece) return;
          if (auSol()) {
            verrou = toucherSolTetris(verrou, Date.now(), piece.y);
            if (doitVerrouillerTetris(verrou, Date.now(), true)) verrouiller();
          } else if (verrou.depuis !== null) {
            verrou = quitterSolTetris(verrou, piece.y);
          }
        }, 50);
      }
    }

    function auSol() {
      return !!piece &&
        collisionTetris(plateau, piece.forme, piece.x, piece.y + 1);
    }

    /* Après un déplacement/rotation réussi : relance limitée du délai
       si la pièce reste au sol, arrêt du délai sinon. */
    function apresMouvement() {
      verrou = reinitialiserVerrouillageTetris(
        verrou, Date.now(), auSol(), piece.y);
      dessiner();
    }

    function faireApparaitre(lettre) {
      piece = nouvellePiece(lettre);
      verrou = nouvelEtatVerrouillageTetris();
      if (collisionTetris(plateau, piece.forme, piece.x, piece.y)) {
        terminee = true;
        message('Partie terminée. Score : ' + score + ', ' + lignesTotales +
          ' ligne(s), niveau ' + niveau + '. Recommence quand tu veux.');
      }
    }

    function verrouiller() {
      plateau = poserPieceTetris(plateau, piece.forme, piece.x, piece.y, piece.valeur);
      var res = supprimerLignesTetris(plateau);
      plateau = res.plateau;
      if (res.lignes) {
        score += scoreLignesTetris(res.lignes, niveau);
        lignesTotales += res.lignes;
        var nouveauNiveau = Math.floor(lignesTotales / 10) + 1;
        if (nouveauNiveau !== niveau) { niveau = nouveauNiveau; programmer(); }
      }
      reserve = libererReserveTetris(reserve);
      var aJouer = suivante;
      suivante = tirer();
      faireApparaitre(aJouer);
      dessiner();
    }

    function descendre(manuel) {
      if (!piece || terminee || enPause) return;
      if (!collisionTetris(plateau, piece.forme, piece.x, piece.y + 1)) {
        piece.y++;
        if (manuel) score += 1;
        if (auSol()) verrou = toucherSolTetris(verrou, Date.now(), piece.y);
        else verrou = quitterSolTetris(verrou, piece.y);
        dessiner();
      } else {
        /* Au sol : le délai de verrouillage court, on peut encore
           déplacer/tourner (resets limités) avant le figement. */
        verrou = toucherSolTetris(verrou, Date.now(), piece.y);
        if (doitVerrouillerTetris(verrou, Date.now(), true)) verrouiller();
      }
    }

    function deplacer(dx) {
      if (!piece || terminee || enPause) return;
      if (!collisionTetris(plateau, piece.forme, piece.x + dx, piece.y)) {
        piece.x += dx; apresMouvement();
      }
    }

    function tourner(sens) {
      if (!piece || terminee || enPause) return;
      var res = essayerRotationTetris(plateau, piece.forme, piece.x, piece.y,
        { lettre: piece.lettre, orientation: piece.orientation,
          sens: sens === -1 ? -1 : 1 });
      if (res) {
        /* Rotation sans effet (pièce O) : pas de reset du verrouillage. */
        var inchange = memePlacementTetris(piece.forme, piece.x, piece.y, res);
        piece.forme = res.forme; piece.x = res.x; piece.y = res.y;
        piece.orientation = res.orientation;
        if (!inchange) apresMouvement();
      }
    }

    function mettreEnReserve() {
      if (!piece || terminee || enPause || !demarree) return;
      var res = echangerReserveTetris(reserve, piece.lettre, suivante);
      if (!res) {
        message('Réserve déjà utilisée pour cette pièce : ' +
                'elle se libère quand la pièce se pose.');
        return;
      }
      reserve = res.etat;
      if (res.consommeSuivante) suivante = tirer();
      message('Pièce mise en réserve.');
      faireApparaitre(res.nouvelle);
      dessiner();
    }

    function chute() {
      if (!piece || terminee || enPause) return;
      var distance = 0;
      while (!collisionTetris(plateau, piece.forme, piece.x, piece.y + 1)) {
        piece.y++; distance++;
      }
      score += distance * 2;
      verrouiller();
    }

    function basculerPause() {
      if (terminee || !demarree) return;
      enPause = !enPause;
      if (enPause) {
        pauseDepuis = Date.now();
      } else if (pauseDepuis !== null) {
        /* Le délai de verrouillage ne court pas pendant la pause. */
        if (verrou.depuis !== null) verrou.depuis += Date.now() - pauseDepuis;
        pauseDepuis = null;
      }
      var btn = document.getElementById('tet-pause');
      if (btn) {
        btn.textContent = enPause ? 'Reprendre' : 'Pause';
        btn.setAttribute('aria-pressed', String(enPause));
      }
      message(enPause ? 'Pause. Reprends quand tu es prêt.'
                      : 'C\'est reparti.');
      dessiner();
    }

    function nouvellePartie() {
      plateau = plateauVideTetris();
      sac = sacTetris();
      piece = nouvellePiece(tirer());
      suivante = tirer();
      score = 0; lignesTotales = 0; niveau = 1;
      reserve = nouvelEtatReserveTetris();
      verrou = nouvelEtatVerrouillageTetris();
      pauseDepuis = null;
      enPause = false; terminee = false; demarree = true;
      var btn = document.getElementById('tet-pause');
      if (btn) { btn.textContent = 'Pause'; btn.setAttribute('aria-pressed', 'false'); }
      message('Flèches pour bouger, haut pour tourner, espace pour la chute, ' +
              'C pour la réserve. Sur tactile, les boutons sous le plateau.');
      programmer();
      dessiner();
    }

    /* Clavier : seulement quand le focus est dans la section tetris,
       pour ne pas voler les flèches/espace du reste de la page. */
    /* Maj seul = réserve, mais au relâchement seulement : en keydown,
       Maj+Tab consommait la réserve avant même de naviguer. Toute autre
       touche pendant que Maj est enfoncée annule le geste. */
    var majSeule = false;
    if (section) section.addEventListener('keydown', function (ev) {
      if (!demarree) return;
      /* Ctrl/Meta/Alt : raccourcis du navigateur ou du système
         (Ctrl+C copier, Ctrl+P imprimer), jamais le jeu. */
      if (ev.ctrlKey || ev.metaKey || ev.altKey) { majSeule = false; return; }
      var touche = ev.key;
      if (touche === 'Shift') { majSeule = !ev.repeat; return; }
      majSeule = false;
      /* Sur un bouton/select, Espace active le contrôle : ne pas
         l'intercepter pour la chute. */
      var surControle = ev.target && ev.target.closest &&
        ev.target.closest('button, select, input, a');
      if (surControle && touche === ' ') return;
      /* Espace maintenu : une seule chute, pas une par répétition. */
      if (ev.repeat && (touche === ' ' || touche === 'c' || touche === 'C')) {
        ev.preventDefault(); return;
      }
      if (touche === 'ArrowLeft') deplacer(-1);
      else if (touche === 'ArrowRight') deplacer(1);
      else if (touche === 'ArrowDown') descendre(true);
      else if (touche === 'ArrowUp' || touche === 'x' || touche === 'X') tourner(1);
      else if (touche === 'z' || touche === 'Z') tourner(-1);
      else if (touche === 'c' || touche === 'C') mettreEnReserve();
      else if (touche === ' ') chute();
      else if (touche === 'p' || touche === 'P') basculerPause();
      else return;
      ev.preventDefault();
    });
    if (section) section.addEventListener('keyup', function (ev) {
      if (ev.key !== 'Shift') return;
      var surControle = ev.target && ev.target.closest &&
        ev.target.closest('button, select, input, a');
      if (majSeule && demarree && !surControle) mettreEnReserve();
      majSeule = false;
    });

    function brancher(id, action) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function () { action(); });
    }
    brancher('tet-gauche', function () { deplacer(-1); });
    brancher('tet-droite', function () { deplacer(1); });
    brancher('tet-bas', function () { descendre(true); });
    brancher('tet-tourner', function () { tourner(1); });
    brancher('tet-reserve-btn', mettreEnReserve);
    brancher('tet-chute', chute);
    brancher('tet-pause', basculerPause);
    brancher('tet-nouvelle', function () {
      nouvellePartie();
      canvas.focus();
    });

    /* État initial : plateau vide, en attente du bouton Jouer. */
    plateau = plateauVideTetris(); sac = []; piece = null; suivante = null;
    score = 0; lignesTotales = 0; niveau = 1;
    enPause = false; terminee = false; demarree = false;
    dessiner();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TETRIS_COLONNES: TETRIS_COLONNES, TETRIS_LIGNES: TETRIS_LIGNES,
    TETRIS_PIECES: TETRIS_PIECES, TETRIS_ORDRE: TETRIS_ORDRE,
    TETRIS_KICKS_I: TETRIS_KICKS_I, TETRIS_KICKS_JLSTZ: TETRIS_KICKS_JLSTZ,
    plateauVideTetris: plateauVideTetris, rotationHoraireTetris: rotationHoraireTetris,
    rotationAntihoraireTetris: rotationAntihoraireTetris,
    identifierPieceTetris: identifierPieceTetris,
    collisionTetris: collisionTetris, essayerRotationTetris: essayerRotationTetris,
    memePlacementTetris: memePlacementTetris,
    nouvelEtatReserveTetris: nouvelEtatReserveTetris,
    echangerReserveTetris: echangerReserveTetris,
    libererReserveTetris: libererReserveTetris,
    TETRIS_DELAI_VERROUILLAGE: TETRIS_DELAI_VERROUILLAGE,
    TETRIS_RESETS_MAX: TETRIS_RESETS_MAX,
    nouvelEtatVerrouillageTetris: nouvelEtatVerrouillageTetris,
    toucherSolTetris: toucherSolTetris, quitterSolTetris: quitterSolTetris,
    reinitialiserVerrouillageTetris: reinitialiserVerrouillageTetris,
    doitVerrouillerTetris: doitVerrouillerTetris,
    poserPieceTetris: poserPieceTetris, supprimerLignesTetris: supprimerLignesTetris,
    scoreLignesTetris: scoreLignesTetris, intervalleTetris: intervalleTetris,
    sacTetris: sacTetris };
}
