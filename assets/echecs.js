'use strict';
/* AlexandrIcam — échecs vanilla, moteur maison. Logique pure testable
   sous Node, branchement DOM gardé par typeof document.
   Plateau = 64 cases, index 0 = a8, 63 = h1. Pièces : 'PNBRQK' blanches,
   'pnbrqk' noires, '' = vide. État : { plateau, trait:'w'|'b',
   roques:'KQkq' (sous-chaîne), enPassant: index|-1, demiCoups }.
   Règles complètes : roque (pas à travers l'échec), prise en passant
   (y compris le cas épinglé), promotion, échec, mat, pat, nulles par
   triple répétition, règle des 50 coups et matériel insuffisant.
   Historique en notation algébrique française (R, D, T, F, C), retour
   arrière (contre l'IA : son coup + le tien). IA : minimax alpha-bêta
   profondeur 2-3, évaluation matérielle + bonus positionnels maison. */

var ECHECS_VALEURS = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
var ECHECS_GLYPHES = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
};
var ECHECS_NOMS = { k: 'roi', q: 'dame', r: 'tour', b: 'fou', n: 'cavalier', p: 'pion' };

function couleurEchecs(piece) {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? 'w' : 'b';
}
function adversaireEchecs(couleur) { return couleur === 'w' ? 'b' : 'w'; }
function nomCaseEchecs(i) {
  return 'abcdefgh'[i % 8] + String(8 - ((i / 8) | 0));
}
function indexCaseEchecs(nom) {
  return (8 - Number(nom[1])) * 8 + 'abcdefgh'.indexOf(nom[0]);
}

function positionInitialeEchecs() {
  var plateau = ('rnbqkbnr' + 'pppppppp' + '        ' + '        ' +
                 '        ' + '        ' + 'PPPPPPPP' + 'RNBQKBNR')
    .split('').map(function (c) { return c === ' ' ? '' : c; });
  return { plateau: plateau, trait: 'w', roques: 'KQkq', enPassant: -1, demiCoups: 0 };
}

/** Parse une FEN (position, trait, roques, en passant, demi-coups). */
function depuisFENEchecs(fen) {
  var parties = fen.trim().split(/\s+/);
  var plateau = [];
  parties[0].split('/').forEach(function (rangee) {
    rangee.split('').forEach(function (c) {
      if (/\d/.test(c)) { for (var k = 0; k < Number(c); k++) plateau.push(''); }
      else plateau.push(c);
    });
  });
  if (plateau.length !== 64) throw new Error('FEN invalide : ' + fen);
  return {
    plateau: plateau,
    trait: parties[1] === 'b' ? 'b' : 'w',
    roques: parties[2] && parties[2] !== '-' ? parties[2] : '',
    enPassant: parties[3] && parties[3] !== '-' ? indexCaseEchecs(parties[3]) : -1,
    demiCoups: parties[4] ? Number(parties[4]) : 0
  };
}

var SAUTS_CAVALIER = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
var DIRS_TOUR = [[-1,0],[1,0],[0,-1],[0,1]];
var DIRS_FOU = [[-1,-1],[-1,1],[1,-1],[1,1]];

/** La case i est-elle attaquée par la couleur `par` ? */
function caseAttaqueeEchecs(plateau, i, par) {
  var l = (i / 8) | 0, c = i % 8, k, nl, nc, piece;
  /* Pions : un pion blanc attaque vers le haut (ligne décroissante),
     donc il se trouve une ligne en dessous de la case visée. */
  var lignePion = par === 'w' ? l + 1 : l - 1;
  var pion = par === 'w' ? 'P' : 'p';
  [-1, 1].forEach(function (dc) {
    nc = c + dc;
    if (lignePion >= 0 && lignePion < 8 && nc >= 0 && nc < 8 &&
        plateau[lignePion * 8 + nc] === pion) piece = true;
  });
  if (piece) return true;
  var cavalier = par === 'w' ? 'N' : 'n';
  for (k = 0; k < SAUTS_CAVALIER.length; k++) {
    nl = l + SAUTS_CAVALIER[k][0]; nc = c + SAUTS_CAVALIER[k][1];
    if (nl >= 0 && nl < 8 && nc >= 0 && nc < 8 &&
        plateau[nl * 8 + nc] === cavalier) return true;
  }
  var roi = par === 'w' ? 'K' : 'k';
  for (var dl = -1; dl <= 1; dl++) for (var dc2 = -1; dc2 <= 1; dc2++) {
    if (!dl && !dc2) continue;
    nl = l + dl; nc = c + dc2;
    if (nl >= 0 && nl < 8 && nc >= 0 && nc < 8 &&
        plateau[nl * 8 + nc] === roi) return true;
  }
  function glissant(dirs, types) {
    for (var d = 0; d < dirs.length; d++) {
      nl = l; nc = c;
      for (;;) {
        nl += dirs[d][0]; nc += dirs[d][1];
        if (nl < 0 || nl > 7 || nc < 0 || nc > 7) break;
        var p = plateau[nl * 8 + nc];
        if (!p) continue;
        if (couleurEchecs(p) === par && types.indexOf(p.toLowerCase()) >= 0) return true;
        break;
      }
    }
    return false;
  }
  return glissant(DIRS_TOUR, 'rq') || glissant(DIRS_FOU, 'bq');
}

function roiEchecs(plateau, couleur) {
  return plateau.indexOf(couleur === 'w' ? 'K' : 'k');
}
function enEchecEchecs(etat, couleur) {
  couleur = couleur || etat.trait;
  var roi = roiEchecs(etat.plateau, couleur);
  return roi >= 0 && caseAttaqueeEchecs(etat.plateau, roi, adversaireEchecs(couleur));
}

/** Coups pseudo-légaux du trait (le roi peut rester en échec, sauf roque
    dont les cases traversées sont déjà vérifiées). */
function coupsPseudoLegauxEchecs(etat) {
  var plateau = etat.plateau, trait = etat.trait, coups = [];
  function ajouter(de, vers, extra) {
    var coup = { de: de, vers: vers, promotion: null, roque: null,
                 enPassant: false, capture: plateau[vers] || '' };
    if (extra) for (var cle in extra) coup[cle] = extra[cle];
    coups.push(coup);
  }
  for (var i = 0; i < 64; i++) {
    var piece = plateau[i];
    if (!piece || couleurEchecs(piece) !== trait) continue;
    var type = piece.toLowerCase();
    var l = (i / 8) | 0, c = i % 8;
    if (type === 'p') {
      var dir = trait === 'w' ? -1 : 1;
      var ligneDepart = trait === 'w' ? 6 : 1;
      var lignePromo = trait === 'w' ? 0 : 7;
      var devant = (l + dir) * 8 + c;
      function avancer(vers) {
        if (((vers / 8) | 0) === lignePromo) {
          ['q', 'r', 'b', 'n'].forEach(function (promo) {
            ajouter(i, vers, { promotion: trait === 'w' ? promo.toUpperCase() : promo });
          });
        } else ajouter(i, vers);
      }
      if (!plateau[devant]) {
        avancer(devant);
        var deux = (l + 2 * dir) * 8 + c;
        if (l === ligneDepart && !plateau[deux]) ajouter(i, deux, { double: true });
      }
      [-1, 1].forEach(function (dc) {
        var nc = c + dc, nl = l + dir;
        if (nc < 0 || nc > 7) return;
        var vers = nl * 8 + nc;
        if (plateau[vers] && couleurEchecs(plateau[vers]) !== trait) avancer(vers);
        else if (vers === etat.enPassant) {
          ajouter(i, vers, { enPassant: true,
            capture: trait === 'w' ? 'p' : 'P' });
        }
      });
    } else if (type === 'n' || type === 'k') {
      var sauts = type === 'n' ? SAUTS_CAVALIER
        : [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
      sauts.forEach(function (s) {
        var nl = l + s[0], nc = c + s[1];
        if (nl < 0 || nl > 7 || nc < 0 || nc > 7) return;
        var vers = nl * 8 + nc;
        if (!plateau[vers] || couleurEchecs(plateau[vers]) !== trait) ajouter(i, vers);
      });
      if (type === 'k') {
        /* Roque : droits présents, cases libres, roi ni en échec ni
           traversant une case attaquée. */
        var ennemi = adversaireEchecs(trait);
        var base = trait === 'w' ? 56 : 0; /* e1 = 60, e8 = 4 */
        if (i === base + 4 && !enEchecEchecs(etat, trait)) {
          var droitPetit = trait === 'w' ? 'K' : 'k';
          var droitGrand = trait === 'w' ? 'Q' : 'q';
          var tour = trait === 'w' ? 'R' : 'r';
          if (etat.roques.indexOf(droitPetit) >= 0 &&
              plateau[base + 7] === tour &&
              !plateau[base + 5] && !plateau[base + 6] &&
              !caseAttaqueeEchecs(plateau, base + 5, ennemi) &&
              !caseAttaqueeEchecs(plateau, base + 6, ennemi)) {
            ajouter(i, base + 6, { roque: 'petit' });
          }
          if (etat.roques.indexOf(droitGrand) >= 0 &&
              plateau[base + 0] === tour &&
              !plateau[base + 1] && !plateau[base + 2] && !plateau[base + 3] &&
              !caseAttaqueeEchecs(plateau, base + 3, ennemi) &&
              !caseAttaqueeEchecs(plateau, base + 2, ennemi)) {
            ajouter(i, base + 2, { roque: 'grand' });
          }
        }
      }
    } else {
      var dirs = type === 'r' ? DIRS_TOUR : type === 'b' ? DIRS_FOU
        : DIRS_TOUR.concat(DIRS_FOU);
      dirs.forEach(function (d) {
        var nl = l, nc = c;
        for (;;) {
          nl += d[0]; nc += d[1];
          if (nl < 0 || nl > 7 || nc < 0 || nc > 7) break;
          var vers = nl * 8 + nc;
          if (!plateau[vers]) ajouter(i, vers);
          else {
            if (couleurEchecs(plateau[vers]) !== trait) ajouter(i, vers);
            break;
          }
        }
      });
    }
  }
  return coups;
}

/** Applique un coup, retourne un NOUVEL état (l'entrée n'est pas mutée). */
function appliquerCoupEchecs(etat, coup) {
  var plateau = etat.plateau.slice();
  var piece = plateau[coup.de];
  var trait = etat.trait;
  plateau[coup.de] = '';
  if (coup.enPassant) {
    plateau[coup.vers + (trait === 'w' ? 8 : -8)] = '';
  }
  plateau[coup.vers] = coup.promotion || piece;
  if (coup.roque === 'petit') {
    var baseP = trait === 'w' ? 56 : 0;
    plateau[baseP + 5] = plateau[baseP + 7]; plateau[baseP + 7] = '';
  } else if (coup.roque === 'grand') {
    var baseG = trait === 'w' ? 56 : 0;
    plateau[baseG + 3] = plateau[baseG + 0]; plateau[baseG + 0] = '';
  }
  var roques = etat.roques;
  if (piece === 'K') roques = roques.replace('K', '').replace('Q', '');
  if (piece === 'k') roques = roques.replace('k', '').replace('q', '');
  /* Tour qui bouge ou tour capturée sur sa case d'origine. */
  [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(function (paire) {
    if (coup.de === paire[0] || coup.vers === paire[0]) {
      roques = roques.replace(paire[1], '');
    }
  });
  return {
    plateau: plateau,
    trait: adversaireEchecs(trait),
    roques: roques,
    enPassant: coup.double ? (coup.de + coup.vers) / 2 : -1,
    demiCoups: (piece.toLowerCase() === 'p' || coup.capture) ? 0 : etat.demiCoups + 1
  };
}

/** Coups strictement légaux : pseudo-légaux qui ne laissent pas le roi
    en échec (couvre clouages et prise en passant épinglée). */
function coupsLegauxEchecs(etat) {
  return coupsPseudoLegauxEchecs(etat).filter(function (coup) {
    var suivant = appliquerCoupEchecs(etat, coup);
    return !enEchecEchecs(suivant, etat.trait);
  });
}

function materielInsuffisantEchecs(plateau) {
  var restes = [];
  plateau.forEach(function (p, i) {
    if (p && p.toLowerCase() !== 'k') restes.push({ piece: p, index: i });
  });
  if (restes.length === 0) return true;
  if (restes.length === 1 && 'bn'.indexOf(restes[0].piece.toLowerCase()) >= 0) return true;
  /* Que des fous, tous sur des cases de même couleur (y compris
     roi + 2 fous même couleur contre roi, atteignable après promotion) :
     aucun mat possible, les fous ne couvrent qu'une couleur de case. */
  if (restes.every(function (r) { return r.piece.toLowerCase() === 'b'; })) {
    var couleurCase = function (i) { return (((i / 8) | 0) + (i % 8)) % 2; };
    var couleur = couleurCase(restes[0].index);
    if (restes.every(function (r) { return couleurCase(r.index) === couleur; })) {
      return true;
    }
  }
  return false;
}

/** Clé d'identité d'une position pour la répétition : pièces, trait,
    droits de roque, et prise en passant seulement si elle est réellement
    jouable (mêmes coups possibles = même position, règle FIDE). */
function clePositionEchecs(etat) {
  var ep = '-';
  if (etat.enPassant >= 0) {
    var l = (etat.enPassant / 8) | 0, c = etat.enPassant % 8;
    var lignePion = etat.trait === 'w' ? l + 1 : l - 1;
    var pion = etat.trait === 'w' ? 'P' : 'p';
    var candidat = [-1, 1].some(function (dc) {
      var nc = c + dc;
      return lignePion >= 0 && lignePion < 8 && nc >= 0 && nc < 8 &&
        etat.plateau[lignePion * 8 + nc] === pion;
    });
    /* Un pion adjacent peut être cloué : on vérifie la légalité réelle. */
    if (candidat && coupsLegauxEchecs(etat).some(function (coup) {
      return coup.enPassant;
    })) ep = nomCaseEchecs(etat.enPassant);
  }
  var roques = 'KQkq'.split('').filter(function (r) {
    return etat.roques.indexOf(r) >= 0;
  }).join('') || '-';
  return etat.plateau.map(function (p) { return p || '.'; }).join('') +
    ' ' + etat.trait + ' ' + roques + ' ' + ep;
}

/** Combien de fois la position actuelle est-elle apparue, elle comprise ?
    historique = états précédents (sans l'état actuel). */
function compterRepetitionsEchecs(etat, historique) {
  var cle = clePositionEchecs(etat), total = 1;
  (historique || []).forEach(function (ancien) {
    if (clePositionEchecs(ancien) === cle) total++;
  });
  return total;
}

/** Statut de la position pour le camp au trait. historique (optionnel) =
    états précédents, pour la triple répétition. Un mat livré au 100e
    demi-coup reste un mat, pas une nulle. */
function statutEchecs(etat, historique) {
  var coups = coupsLegauxEchecs(etat);
  var echec = enEchecEchecs(etat);
  var mat = echec && coups.length === 0;
  var repetitions = compterRepetitionsEchecs(etat, historique);
  var tripleRepetition = repetitions >= 3;
  var cinquanteCoups = etat.demiCoups >= 100;
  var materiel = materielInsuffisantEchecs(etat.plateau);
  var raisonNulle = mat ? null
    : tripleRepetition ? 'triple répétition'
    : cinquanteCoups ? 'règle des 50 coups'
    : materiel ? 'matériel insuffisant' : null;
  return {
    echec: echec,
    mat: mat,
    pat: !echec && coups.length === 0,
    nulle: raisonNulle !== null,
    raisonNulle: raisonNulle,
    repetitions: repetitions,
    tripleRepetition: tripleRepetition,
    cinquanteCoups: cinquanteCoups,
    materielInsuffisant: materiel,
    nbCoups: coups.length
  };
}

/* ---------- Notation algébrique française ---------- */
var ECHECS_LETTRES = { k: 'R', q: 'D', r: 'T', b: 'F', n: 'C', p: '' };

/** Notation d'un coup légal dans la position `etat` (avant le coup) :
    e4, Cf3, exd5, Txe8+, O-O, axb8=D#, avec désambiguïsation (Tad1…). */
function notationCoupEchecs(etat, coup) {
  var texte;
  if (coup.roque === 'petit') texte = 'O-O';
  else if (coup.roque === 'grand') texte = 'O-O-O';
  else {
    var piece = etat.plateau[coup.de];
    var type = piece.toLowerCase();
    if (type === 'p') {
      texte = coup.capture
        ? 'abcdefgh'[coup.de % 8] + 'x' + nomCaseEchecs(coup.vers)
        : nomCaseEchecs(coup.vers);
    } else {
      /* Autre pièce du même type pouvant aller sur la même case ? */
      var rivales = coupsLegauxEchecs(etat).filter(function (autre) {
        return autre.de !== coup.de && autre.vers === coup.vers &&
          etat.plateau[autre.de] === piece;
      });
      var precision = '';
      if (rivales.length) {
        var memeColonne = rivales.some(function (r) {
          return r.de % 8 === coup.de % 8;
        });
        var memeRangee = rivales.some(function (r) {
          return ((r.de / 8) | 0) === ((coup.de / 8) | 0);
        });
        if (!memeColonne) precision = 'abcdefgh'[coup.de % 8];
        else if (!memeRangee) precision = String(8 - ((coup.de / 8) | 0));
        else precision = nomCaseEchecs(coup.de);
      }
      texte = ECHECS_LETTRES[type] + precision +
        (coup.capture ? 'x' : '') + nomCaseEchecs(coup.vers);
    }
    if (coup.promotion) {
      texte += '=' + ECHECS_LETTRES[coup.promotion.toLowerCase()];
    }
  }
  var apres = appliquerCoupEchecs(etat, coup);
  if (enEchecEchecs(apres)) {
    texte += coupsLegauxEchecs(apres).length === 0 ? '#' : '+';
  }
  return texte;
}

/* ---------- Partie : historique, notations, retour arrière ----------
   partie = {etat, historique:[états précédents], coups:[], notations:[]}
   Les trois tableaux restent synchronisés, y compris après annulation. */
function creerPartieEchecs(etat) {
  return { etat: etat || positionInitialeEchecs(),
           historique: [], coups: [], notations: [] };
}

/** Joue un coup légal, retourne sa notation. */
function jouerDansPartieEchecs(partie, coup) {
  var notation = notationCoupEchecs(partie.etat, coup);
  partie.historique.push(partie.etat);
  partie.coups.push(coup);
  partie.notations.push(notation);
  partie.etat = appliquerCoupEchecs(partie.etat, coup);
  return notation;
}

/** Annule le dernier coup ; contre l'IA (couleurIA = 'w'|'b'), annule
    jusqu'à rendre le trait à l'humain (son coup + celui de l'IA, ou un
    seul si l'humain vient de mater). Retourne le nombre de demi-coups
    annulés (0 si rien à annuler, ex. l'IA a joué le premier coup). */
function annulerDansPartieEchecs(partie, couleurIA) {
  if (!partie.historique.length) return 0;
  if (couleurIA && partie.etat.trait !== couleurIA &&
      partie.historique.length < 2) return 0;
  var pas = 0;
  do {
    partie.etat = partie.historique.pop();
    partie.coups.pop();
    partie.notations.pop();
    pas++;
  } while (couleurIA && partie.historique.length &&
           partie.etat.trait === couleurIA);
  return pas;
}

/* Bonus positionnels maison, du point de vue des blancs (ligne 0 = rangée 8).
   Simples : centre pour cavaliers/pions, avancée des pions, roi abrité. */
function bonusPositionEchecs(piece, i) {
  var l = (i / 8) | 0, c = i % 8;
  var centre = (3.5 - Math.abs(3.5 - c)) + (3.5 - Math.abs(3.5 - l)); /* 0..7 */
  switch (piece.toLowerCase()) {
    case 'p': return Math.round(centre * 2) +
      (couleurEchecs(piece) === 'w' ? (6 - l) * 6 : (l - 1) * 6);
    case 'n': return Math.round(centre * 6);
    case 'b': return Math.round(centre * 4);
    case 'r': return c === 3 || c === 4 ? 8 : 0;
    case 'q': return Math.round(centre * 2);
    case 'k': {
      var rangeeMaison = couleurEchecs(piece) === 'w' ? 7 : 0;
      var abri = (l === rangeeMaison && (c <= 2 || c >= 5)) ? 30 : 0;
      return abri - Math.round(centre * 4);
    }
  }
  return 0;
}

/** Évaluation en centipions, positive = avantage blanc. */
function evaluerEchecs(plateau) {
  var score = 0;
  for (var i = 0; i < 64; i++) {
    var piece = plateau[i];
    if (!piece) continue;
    var valeur = ECHECS_VALEURS[piece.toLowerCase()] + bonusPositionEchecs(piece, i);
    score += couleurEchecs(piece) === 'w' ? valeur : -valeur;
  }
  return score;
}

function ordonnerCoupsEchecs(coups) {
  return coups.slice().sort(function (a, b) {
    var va = a.capture ? ECHECS_VALEURS[a.capture.toLowerCase()] : 0;
    var vb = b.capture ? ECHECS_VALEURS[b.capture.toLowerCase()] : 0;
    return vb - va;
  });
}

function minimaxEchecs(etat, profondeur, alpha, beta, ply) {
  if (profondeur === 0) return evaluerEchecs(etat.plateau);
  var coups = ordonnerCoupsEchecs(coupsLegauxEchecs(etat));
  if (coups.length === 0) {
    if (enEchecEchecs(etat)) {
      /* Mat : très mauvais pour le camp au trait, mat rapide préféré. */
      return etat.trait === 'w' ? -100000 + ply : 100000 - ply;
    }
    return 0; /* pat */
  }
  if (etat.demiCoups >= 100 || materielInsuffisantEchecs(etat.plateau)) return 0;
  var i, valeur;
  if (etat.trait === 'w') {
    valeur = -Infinity;
    for (i = 0; i < coups.length; i++) {
      valeur = Math.max(valeur, minimaxEchecs(
        appliquerCoupEchecs(etat, coups[i]), profondeur - 1, alpha, beta, ply + 1));
      alpha = Math.max(alpha, valeur);
      if (beta <= alpha) break;
    }
  } else {
    valeur = Infinity;
    for (i = 0; i < coups.length; i++) {
      valeur = Math.min(valeur, minimaxEchecs(
        appliquerCoupEchecs(etat, coups[i]), profondeur - 1, alpha, beta, ply + 1));
      beta = Math.min(beta, valeur);
      if (beta <= alpha) break;
    }
  }
  return valeur;
}

/** Meilleur coup pour le trait selon l'IA (profondeur 2 ou 3), ou null. */
function meilleurCoupEchecs(etat, profondeur, rng) {
  rng = rng || Math.random;
  var coups = ordonnerCoupsEchecs(coupsLegauxEchecs(etat));
  if (!coups.length) return null;
  var maximiser = etat.trait === 'w';
  var meilleurScore = maximiser ? -Infinity : Infinity;
  var meilleurs = [];
  coups.forEach(function (coup) {
    var score = minimaxEchecs(appliquerCoupEchecs(etat, coup),
      profondeur - 1, -Infinity, Infinity, 1);
    /* Léger bruit pour varier les parties à score égal. */
    score += (rng() - 0.5) * 4;
    if (maximiser ? score > meilleurScore : score < meilleurScore) {
      meilleurScore = score; meilleurs = [coup];
    } else if (Math.abs(score - meilleurScore) < 0.001) {
      meilleurs.push(coup);
    }
  });
  return meilleurs[Math.floor(rng() * meilleurs.length)];
}

/* ---------- Branchement DOM ---------- */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    var elPlateau = document.getElementById('ech-plateau');
    if (!elPlateau) return;
    var elMode = document.getElementById('ech-mode');
    var elProfondeur = document.getElementById('ech-profondeur');
    var elMessage = document.getElementById('ech-message');
    var elPromo = document.getElementById('ech-promo');
    var elHistorique = document.getElementById('ech-historique');

    var partie, selection, coupsSelection;
    var promoEnAttente = null, iaReflechit = false;

    function couleurIA() {
      var mode = elMode ? elMode.value : 'deux';
      if (mode === 'ia-blancs') return 'w';
      if (mode === 'ia-noirs') return 'b';
      return null;
    }
    function orientation() {
      return couleurIA() === 'w' ? 'b' : 'w'; /* on voit le plateau de son camp */
    }
    function statut() {
      return statutEchecs(partie.etat, partie.historique);
    }
    function partieFinie() {
      var s = statut();
      return s.mat || s.pat || s.nulle;
    }

    function dessinerHistorique() {
      if (!elHistorique) return;
      elHistorique.innerHTML = '';
      if (!partie.notations.length) {
        var vide = document.createElement('li');
        vide.className = 'ech-hist-vide';
        vide.textContent = 'Aucun coup pour l\'instant.';
        elHistorique.appendChild(vide);
        return;
      }
      for (var i = 0; i < partie.notations.length; i += 2) {
        var li = document.createElement('li');
        li.textContent = (i / 2 + 1) + '. ' + partie.notations[i] +
          (partie.notations[i + 1] ? ' ' + partie.notations[i + 1] : '');
        elHistorique.appendChild(li);
      }
      elHistorique.scrollTop = elHistorique.scrollHeight;
    }

    function refocaliserCase(index) {
      var enfants = elPlateau.children;
      for (var i = 0; i < enfants.length; i++) {
        if (Number(enfants[i].dataset.index) === index) {
          enfants[i].focus({ preventScroll: true });
          return;
        }
      }
    }

    function dessiner() {
      elPlateau.innerHTML = '';
      var sens = orientation();
      var indices = [];
      for (var k = 0; k < 64; k++) indices.push(sens === 'w' ? k : 63 - k);
      var cibles = {};
      coupsSelection.forEach(function (coup) { cibles[coup.vers] = coup; });
      var dernierCoup = partie.coups[partie.coups.length - 1] || null;
      indices.forEach(function (i) {
        var l = (i / 8) | 0, c = i % 8;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ech-case ' + ((l + c) % 2 === 0 ? 'ech-claire' : 'ech-sombre') +
          (i === selection ? ' ech-sel' : '') +
          (cibles[i] ? ' ech-cible' : '') +
          (dernierCoup && (i === dernierCoup.de || i === dernierCoup.vers)
            ? ' ech-dernier' : '');
        btn.dataset.index = i;
        var piece = partie.etat.plateau[i];
        btn.textContent = piece ? ECHECS_GLYPHES[piece] : '';
        btn.setAttribute('aria-label', nomCaseEchecs(i) + (piece
          ? ', ' + ECHECS_NOMS[piece.toLowerCase()] + ' ' +
            (couleurEchecs(piece) === 'w' ? 'blanc' : 'noir')
          : ', vide') + (cibles[i] ? ', coup possible' : ''));
        elPlateau.appendChild(btn);
      });
      dessinerHistorique();
    }

    function majMessage(prefixe) {
      var s = statut();
      var traitNom = partie.etat.trait === 'w' ? 'Blancs' : 'Noirs';
      var texte;
      if (s.mat) texte = 'Échec et mat. Les ' +
        (partie.etat.trait === 'w' ? 'Noirs' : 'Blancs') + ' gagnent.';
      else if (s.pat) texte = 'Pat : partie nulle.';
      else if (s.nulle) texte = 'Partie nulle (' + s.raisonNulle + ').';
      else texte = 'Trait aux ' + traitNom + (s.echec ? ', échec !' : '.') +
        (s.repetitions === 2 ? ' Position déjà vue une fois.' : '') +
        (couleurIA() === partie.etat.trait ? ' L\'ordinateur réfléchit…' : '');
      if (elMessage) elMessage.textContent = (prefixe ? prefixe + ' ' : '') + texte;
    }

    function jouerCoup(coup) {
      var focusPlateau = elPlateau.contains(document.activeElement);
      var notation = jouerDansPartieEchecs(partie, coup);
      selection = -1; coupsSelection = []; promoEnAttente = null;
      if (elPromo) elPromo.hidden = true;
      dessiner();
      if (focusPlateau) refocaliserCase(coup.vers);
      majMessage(notation + '.');
      programmerIA();
    }

    function programmerIA() {
      if (couleurIA() !== partie.etat.trait || partieFinie() || iaReflechit) return;
      iaReflechit = true;
      setTimeout(function () {
        iaReflechit = false;
        if (couleurIA() !== partie.etat.trait || partieFinie()) return;
        var profondeur = elProfondeur ? Number(elProfondeur.value) : 2;
        var coup = meilleurCoupEchecs(partie.etat, profondeur);
        if (coup) jouerCoup(coup);
      }, 60);
    }

    function nouvellePartie() {
      partie = creerPartieEchecs();
      selection = -1; coupsSelection = [];
      promoEnAttente = null;
      if (elPromo) elPromo.hidden = true;
      dessiner();
      majMessage('Nouvelle partie.');
      programmerIA();
    }

    elPlateau.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.ech-case');
      if (!btn || iaReflechit || partieFinie()) return;
      if (couleurIA() === partie.etat.trait) return;
      var i = Number(btn.dataset.index);
      /* Clic sur une destination possible ? */
      var destinations = coupsSelection.filter(function (coup) {
        return coup.vers === i;
      });
      if (selection >= 0 && destinations.length) {
        if (destinations[0].promotion) {
          promoEnAttente = destinations;
          if (elPromo) {
            elPromo.hidden = false;
            var premier = elPromo.querySelector('button');
            if (premier) premier.focus();
          }
          if (elMessage) elMessage.textContent =
            'Promotion : choisis la pièce ci-dessous.';
        } else {
          jouerCoup(destinations[0]);
        }
        return;
      }
      /* Choisir une autre pièce annule une promotion en attente. */
      promoEnAttente = null;
      if (elPromo) elPromo.hidden = true;
      var piece = partie.etat.plateau[i];
      if (piece && couleurEchecs(piece) === partie.etat.trait) {
        selection = i;
        coupsSelection = coupsLegauxEchecs(partie.etat).filter(function (coup) {
          return coup.de === i;
        });
      } else {
        selection = -1; coupsSelection = [];
      }
      dessiner();
      refocaliserCase(i);
    });

    /* Échap annule une promotion en attente (focus sur les boutons de
       promotion ou sur le plateau) et rend le focus à la case du pion. */
    function annulerPromotion() {
      if (!promoEnAttente) return false;
      var de = promoEnAttente[0].de;
      promoEnAttente = null;
      if (elPromo) elPromo.hidden = true;
      if (elMessage) elMessage.textContent = 'Promotion annulée.';
      refocaliserCase(de);
      return true;
    }
    if (elPromo) elPromo.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && annulerPromotion()) ev.preventDefault();
    });

    /* Flèches : déplacer le focus de case en case (Entrée/Espace joue). */
    elPlateau.addEventListener('keydown', function (ev) {
      /* Ctrl/Meta/Alt : raccourcis du navigateur ou du système,
         jamais le jeu. */
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.key === 'Escape' && annulerPromotion()) {
        ev.preventDefault(); return;
      }
      var deltas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 };
      if (!(ev.key in deltas)) return;
      var enfants = Array.prototype.slice.call(elPlateau.children);
      var pos = enfants.indexOf(document.activeElement);
      if (pos < 0) return;
      var cible = pos + deltas[ev.key];
      if (cible < 0 || cible >= 64) return;
      /* Pas de saut de rangée en gauche/droite. */
      if (Math.abs(deltas[ev.key]) === 1 &&
          ((pos / 8) | 0) !== ((cible / 8) | 0)) return;
      ev.preventDefault();
      enfants[cible].focus();
    });

    if (elPromo) elPromo.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-promo]');
      if (!btn || !promoEnAttente) return;
      var choix = btn.dataset.promo;
      var coup = promoEnAttente.filter(function (c) {
        return c.promotion.toLowerCase() === choix;
      })[0];
      if (coup) jouerCoup(coup);
    });

    var btnNouvelle = document.getElementById('ech-nouvelle');
    if (btnNouvelle) btnNouvelle.addEventListener('click', nouvellePartie);
    if (elMode) elMode.addEventListener('change', nouvellePartie);

    var btnAnnuler = document.getElementById('ech-annuler');
    if (btnAnnuler) btnAnnuler.addEventListener('click', function () {
      if (iaReflechit) return;
      /* Contre l'IA : son coup + le tien, pour rejouer ton camp. */
      var pas = annulerDansPartieEchecs(partie, couleurIA());
      if (!pas) {
        if (elMessage) elMessage.textContent =
          'Aucun coup à annuler pour l\'instant.';
        return;
      }
      selection = -1; coupsSelection = []; promoEnAttente = null;
      if (elPromo) elPromo.hidden = true;
      dessiner();
      majMessage(pas > 1 ? 'Coups annulés.' : 'Coup annulé.');
      programmerIA();
    });

    nouvellePartie();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ECHECS_VALEURS: ECHECS_VALEURS, ECHECS_GLYPHES: ECHECS_GLYPHES,
    positionInitialeEchecs: positionInitialeEchecs, depuisFENEchecs: depuisFENEchecs,
    nomCaseEchecs: nomCaseEchecs, indexCaseEchecs: indexCaseEchecs,
    caseAttaqueeEchecs: caseAttaqueeEchecs, enEchecEchecs: enEchecEchecs,
    coupsLegauxEchecs: coupsLegauxEchecs, appliquerCoupEchecs: appliquerCoupEchecs,
    statutEchecs: statutEchecs, materielInsuffisantEchecs: materielInsuffisantEchecs,
    clePositionEchecs: clePositionEchecs,
    compterRepetitionsEchecs: compterRepetitionsEchecs,
    notationCoupEchecs: notationCoupEchecs,
    creerPartieEchecs: creerPartieEchecs,
    jouerDansPartieEchecs: jouerDansPartieEchecs,
    annulerDansPartieEchecs: annulerDansPartieEchecs,
    evaluerEchecs: evaluerEchecs,
    meilleurCoupEchecs: meilleurCoupEchecs };
}
