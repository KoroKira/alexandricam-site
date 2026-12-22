'use strict';
/* AlexandrIcam — tests Node de la logique pure des jeux (aucune dépendance).
   Usage : node test-jeux.js   (code de sortie 1 si un test échoue) */
var sudoku = require('./sudoku.js');
var tetris = require('./tetris.js');
var echecs = require('./echecs.js');
var demineur = require('./demineur.js');

var passes = 0, echoues = 0;
function test(nom, fn) {
  try { fn(); passes++; console.log('  ok   ' + nom); }
  catch (e) { echoues++; console.log('  ÉCHEC ' + nom + ' — ' + e.message); }
}
function egal(a, b, quoi) {
  if (a !== b) throw new Error((quoi || '') + ' attendu ' + b + ', obtenu ' + a);
}
function vrai(x, quoi) { if (!x) throw new Error(quoi || 'attendu vrai'); }
function egalProfond(a, b, quoi) {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    throw new Error((quoi || '') + ' attendu ' + JSON.stringify(b) +
      ', obtenu ' + JSON.stringify(a));
  }
}
/* RNG déterministe pour des tests reproductibles. */
function rngGraine(graine) {
  var etat = graine >>> 0;
  return function () {
    etat = (etat + 0x6D2B79F5) >>> 0;
    var t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

console.log('Sudoku');
test('grille complète générée valide (5 graines)', function () {
  for (var g = 1; g <= 5; g++) {
    var grille = sudoku.grilleCompleteSudoku(rngGraine(g * 7919));
    vrai(sudoku.grilleValideSudoku(grille), 'grille invalide graine ' + g);
  }
});
test('génération 3 niveaux : solution unique, indices respectés', function () {
  [['facile', 11], ['moyen', 22], ['difficile', 33]].forEach(function (paire) {
    var niveau = sudoku.SUDOKU_NIVEAUX[paire[0]];
    var partie = sudoku.genererSudoku(niveau.indices, rngGraine(paire[1]));
    vrai(sudoku.grilleValideSudoku(partie.solution), paire[0] + ' solution invalide');
    egal(sudoku.compterSolutionsSudoku(partie.puzzle, 2), 1,
      paire[0] + ' solution non unique');
    var indices = partie.puzzle.filter(function (v) { return v !== 0; }).length;
    egal(indices, partie.indices, paire[0] + ' compte indices');
    vrai(indices >= niveau.indices && indices <= niveau.indices + 6,
      paire[0] + ' indices ' + indices + ' hors cible ' + niveau.indices);
    partie.puzzle.forEach(function (v, i) {
      if (v) egal(v, partie.solution[i], paire[0] + ' indice contredit solution');
    });
    egalProfond(sudoku.resoudreSudoku(partie.puzzle), partie.solution,
      paire[0] + ' résolution');
  });
});
test('unicité sur échantillon de 6 grilles moyennes', function () {
  for (var g = 0; g < 6; g++) {
    var partie = sudoku.genererSudoku(34, rngGraine(1000 + g * 131));
    egal(sudoku.compterSolutionsSudoku(partie.puzzle, 2), 1, 'grille ' + g);
  }
});
test('résolution d\'une grille connue', function () {
  var puzzle = ('530070000600195000098000060800060003400803001700020006' +
                '060000280000419005000080079').split('').map(Number);
  var attendu = ('534678912672195348198342567859761423426853791713924856' +
                 '961537284287419635345286179').split('').map(Number);
  egalProfond(sudoku.resoudreSudoku(puzzle), attendu);
  egal(sudoku.compterSolutionsSudoku(puzzle, 2), 1, 'unicité grille connue');
});
test('grille incohérente : 0 solution, résolution null', function () {
  var grille = new Array(81).fill(0);
  grille[0] = 5; grille[1] = 5;
  egal(sudoku.compterSolutionsSudoku(grille, 2), 0);
  egal(sudoku.resoudreSudoku(grille), null);
  egal(sudoku.grilleValideSudoku(grille), false);
});

console.log('Tetris');
test('7 tétraminos de 4 cellules', function () {
  egal(tetris.TETRIS_ORDRE.length, 7);
  tetris.TETRIS_ORDRE.forEach(function (lettre) {
    var cellules = 0;
    tetris.TETRIS_PIECES[lettre].forEach(function (ligne) {
      ligne.forEach(function (c) { cellules += c; });
    });
    egal(cellules, 4, lettre);
  });
});
test('rotation : 4 quarts de tour = identité, O invariante', function () {
  tetris.TETRIS_ORDRE.forEach(function (lettre) {
    var forme = tetris.TETRIS_PIECES[lettre];
    for (var k = 0; k < 4; k++) forme = tetris.rotationHoraireTetris(forme);
    egalProfond(forme, tetris.TETRIS_PIECES[lettre], lettre + ' 4 rotations');
  });
  egalProfond(tetris.rotationHoraireTetris(tetris.TETRIS_PIECES.O),
    tetris.TETRIS_PIECES.O, 'O invariante');
  /* T pointe en haut au départ, après rotation horaire elle pointe à droite. */
  var t = tetris.rotationHoraireTetris(tetris.TETRIS_PIECES.T);
  egal(t[1][2], 1, 'T tournée pointe à droite');
  egal(t[0][1], 1);
});
test('collision : murs, sol, pile, au-dessus toléré', function () {
  var plateau = tetris.plateauVideTetris();
  var i = tetris.TETRIS_PIECES.I; /* barre horizontale ligne 1 de la matrice */
  vrai(!tetris.collisionTetris(plateau, i, 3, 0), 'libre au centre');
  vrai(tetris.collisionTetris(plateau, i, -1, 0), 'mur gauche');
  vrai(tetris.collisionTetris(plateau, i, 7, 0), 'mur droit');
  vrai(tetris.collisionTetris(plateau, i, 3, 19), 'sol (cellules en ligne 20)');
  vrai(!tetris.collisionTetris(plateau, i, 3, -1), 'partiellement au-dessus');
  plateau[19][4] = 3;
  vrai(tetris.collisionTetris(plateau, i, 3, 18), 'chevauche la pile');
});
test('wall-kick : I verticale contre le mur gauche peut tourner', function () {
  var plateau = tetris.plateauVideTetris();
  var verticale = tetris.rotationHoraireTetris(tetris.TETRIS_PIECES.I);
  /* Colonne pleine en x=2 de la matrice : placée en x=-2, la barre est en 0. */
  var res = tetris.essayerRotationTetris(plateau, verticale, -2, 5);
  vrai(res, 'rotation refusée à tort');
  vrai(!tetris.collisionTetris(plateau, res.forme, res.x, res.y),
    'résultat en collision');
  /* Double rotation de I : barre horizontale en ligne 2 de la matrice. */
  egal(res.forme[2].join(''), '1111', 'barre horizontale après rotation');
  egal(res.x, 0, 'kick de +2 pour rentrer dans le plateau');
});
test('rotation impossible dans un puits fermé', function () {
  var plateau = tetris.plateauVideTetris();
  for (var y = 0; y < 20; y++) for (var x = 0; x < 10; x++) plateau[y][x] = 1;
  /* Seules les 4 cellules du T en (4,17) sont libres : toute rotation,
     même avec kick, chevaucherait un bloc. */
  plateau[17][5] = 0; plateau[18][4] = 0; plateau[18][5] = 0; plateau[18][6] = 0;
  var res = tetris.essayerRotationTetris(plateau, tetris.TETRIS_PIECES.T, 4, 17);
  egal(res, null, 'rotation aurait dû être refusée');
});
test('pose puis suppression de lignes (1 et 4), entrée non mutée', function () {
  var plateau = tetris.plateauVideTetris();
  for (var x = 0; x < 10; x++) if (x < 6 || x > 7) plateau[19][x] = 2;
  var avant = JSON.stringify(plateau);
  var pose = tetris.poserPieceTetris(plateau, tetris.TETRIS_PIECES.O, 6, 18, 2);
  egal(JSON.stringify(plateau), avant, 'plateau d\'origine muté');
  var res = tetris.supprimerLignesTetris(pose);
  egal(res.lignes, 1, 'une ligne complétée');
  egal(res.plateau.length, 20);
  egal(res.plateau[19][6], 2, 'le haut du O retombe en bas');
  egal(res.plateau[0].join(''), '0000000000', 'ligne vide en haut');

  var plein = tetris.plateauVideTetris();
  for (var y = 16; y < 20; y++) for (var x2 = 0; x2 < 9; x2++) plein[y][x2] = 1;
  var verticale = tetris.rotationHoraireTetris(tetris.TETRIS_PIECES.I);
  /* Barre verticale en colonne 9 : matrice colonne 2, donc x=7, y=16. */
  var pose2 = tetris.poserPieceTetris(plein, verticale, 7, 16, 1);
  var res2 = tetris.supprimerLignesTetris(pose2);
  egal(res2.lignes, 4, 'tetris de 4 lignes');
  vrai(res2.plateau.every(function (ligne) {
    return ligne.every(function (c) { return c === 0; });
  }), 'plateau vidé');
});
test('score et vitesse', function () {
  egal(tetris.scoreLignesTetris(1, 1), 100);
  egal(tetris.scoreLignesTetris(4, 1), 800);
  egal(tetris.scoreLignesTetris(4, 3), 2400);
  egal(tetris.scoreLignesTetris(0, 5), 0);
  egal(tetris.intervalleTetris(1), 800);
  vrai(tetris.intervalleTetris(5) < tetris.intervalleTetris(2), 'accélère');
  egal(tetris.intervalleTetris(50), 80, 'plancher');
});
test('sac de 7 : chaque pièce une fois', function () {
  var sac = tetris.sacTetris(rngGraine(42));
  egal(sac.slice().sort().join(''), 'IJLOSTZ');
});

console.log('Échecs');
function coupsDepuis(etat, nomCase) {
  var i = echecs.indexCaseEchecs(nomCase);
  return echecs.coupsLegauxEchecs(etat).filter(function (c) { return c.de === i; });
}
function trouverCoup(etat, de, vers, promotion) {
  var d = echecs.indexCaseEchecs(de), v = echecs.indexCaseEchecs(vers);
  return echecs.coupsLegauxEchecs(etat).filter(function (c) {
    return c.de === d && c.vers === v &&
      (!promotion || (c.promotion && c.promotion.toLowerCase() === promotion));
  })[0] || null;
}
function perft(etat, profondeur) {
  if (profondeur === 0) return 1;
  var total = 0;
  echecs.coupsLegauxEchecs(etat).forEach(function (coup) {
    total += perft(echecs.appliquerCoupEchecs(etat, coup), profondeur - 1);
  });
  return total;
}
test('position initiale : 20 coups légaux, perft 2 = 400, perft 3 = 8902', function () {
  var etat = echecs.positionInitialeEchecs();
  egal(echecs.coupsLegauxEchecs(etat).length, 20);
  egal(perft(etat, 2), 400, 'perft(2)');
  egal(perft(etat, 3), 8902, 'perft(3)');
  var s = echecs.statutEchecs(etat);
  vrai(!s.echec && !s.mat && !s.pat, 'statut initial');
});
test('mat du couloir détecté', function () {
  /* Roi noir e8 enfermé par ses pions, tour blanche en e1 donne échec :
     en fait mat du couloir classique sur la 8e rangée. */
  var etat = echecs.depuisFENEchecs('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1');
  var coup = trouverCoup(etat, 'a1', 'a8');
  vrai(coup, 'Ta8 introuvable');
  var suivant = echecs.appliquerCoupEchecs(etat, coup);
  var s = echecs.statutEchecs(suivant);
  vrai(s.echec && s.mat && !s.pat, 'mat non détecté : ' + JSON.stringify(s));
});
test('pat détecté', function () {
  var etat = echecs.depuisFENEchecs('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  var s = echecs.statutEchecs(etat);
  vrai(s.pat && !s.echec && !s.mat, 'pat non détecté');
});
test('mat du berger en 4 coups', function () {
  var etat = echecs.positionInitialeEchecs();
  [['e2','e4'], ['e7','e5'], ['f1','c4'], ['b8','c6'],
   ['d1','h5'], ['g8','f6'], ['h5','f7']].forEach(function (paire) {
    var coup = trouverCoup(etat, paire[0], paire[1]);
    vrai(coup, 'coup illégal ' + paire.join('-'));
    etat = echecs.appliquerCoupEchecs(etat, coup);
  });
  vrai(echecs.statutEchecs(etat).mat, 'mat du berger non détecté');
});
test('roque légal, puis droits perdus après mouvement du roi', function () {
  var etat = echecs.depuisFENEchecs('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  var petit = trouverCoup(etat, 'e1', 'g1');
  var grand = trouverCoup(etat, 'e1', 'c1');
  vrai(petit && petit.roque === 'petit', 'petit roque absent');
  vrai(grand && grand.roque === 'grand', 'grand roque absent');
  var apres = echecs.appliquerCoupEchecs(etat, petit);
  egal(apres.plateau[echecs.indexCaseEchecs('g1')], 'K');
  egal(apres.plateau[echecs.indexCaseEchecs('f1')], 'R', 'tour déplacée');
  egal(apres.plateau[echecs.indexCaseEchecs('h1')], '');
  vrai(apres.roques.indexOf('K') < 0 && apres.roques.indexOf('Q') < 0,
    'droits blancs conservés à tort');
  vrai(apres.roques.indexOf('k') >= 0, 'droits noirs perdus à tort');
});
test('roque interdit à travers l\'échec, grand roque encore possible', function () {
  /* Tour noire en f8 attaque f1 : le petit roque traverse f1, interdit. */
  var etat = echecs.depuisFENEchecs('5rk1/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  egal(trouverCoup(etat, 'e1', 'g1'), null, 'petit roque à travers échec accepté');
  vrai(trouverCoup(etat, 'e1', 'c1'), 'grand roque refusé à tort');
  /* Roi en échec : aucun roque. */
  var enEchec = echecs.depuisFENEchecs('4r1k1/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  vrai(echecs.enEchecEchecs(enEchec), 'échec non vu');
  egal(coupsDepuis(enEchec, 'e1').filter(function (c) { return c.roque; }).length, 0,
    'roque en échec accepté');
});
test('prise en passant légale, et interdite si elle découvre le roi', function () {
  var etat = echecs.positionInitialeEchecs();
  [['e2','e4'], ['a7','a6'], ['e4','e5'], ['d7','d5']].forEach(function (paire) {
    etat = echecs.appliquerCoupEchecs(etat, trouverCoup(etat, paire[0], paire[1]));
  });
  var ep = trouverCoup(etat, 'e5', 'd6');
  vrai(ep && ep.enPassant, 'prise en passant absente');
  var apres = echecs.appliquerCoupEchecs(etat, ep);
  egal(apres.plateau[echecs.indexCaseEchecs('d6')], 'P');
  egal(apres.plateau[echecs.indexCaseEchecs('d5')], '', 'pion pris non retiré');
  /* Cas épinglé : roi blanc a5, pion blanc b5, pion noir c5 vient de
     jouer c7-c5, tour noire h5 : bxc6 e.p. ouvrirait la rangée. */
  var epingle = echecs.depuisFENEchecs('8/8/8/KPp4r/8/8/8/7k w - c6 0 1');
  egal(trouverCoup(epingle, 'b5', 'c6'), null, 'en passant épinglée acceptée');
});
test('promotion : 4 choix, pièce posée, capture-promotion', function () {
  var etat = echecs.depuisFENEchecs('1r6/P7/8/8/8/8/8/4K2k w - - 0 1');
  var promos = coupsDepuis(etat, 'a7');
  egal(promos.length, 8, 'avancée + capture, 4 promotions chacune');
  vrai(promos.every(function (c) { return c.promotion; }), 'promotion manquante');
  var dame = trouverCoup(etat, 'a7', 'b8', 'q');
  var apres = echecs.appliquerCoupEchecs(etat, dame);
  egal(apres.plateau[echecs.indexCaseEchecs('b8')], 'Q');
  var cavalier = trouverCoup(etat, 'a7', 'a8', 'n');
  egal(echecs.appliquerCoupEchecs(etat, cavalier)
    .plateau[echecs.indexCaseEchecs('a8')], 'N');
});
test('clouage : pièce clouée ne peut pas découvrir le roi', function () {
  /* Tour blanche e2 clouée par tour noire e8 devant roi e1. */
  var etat = echecs.depuisFENEchecs('4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1');
  var coups = coupsDepuis(etat, 'e2');
  vrai(coups.length > 0, 'la tour clouée doit pouvoir rester sur la colonne');
  vrai(coups.every(function (c) { return c.vers % 8 === 4; }),
    'la tour clouée quitte la colonne e');
});
test('IA profondeur 2 : trouve le mat en 1 et prend la dame offerte', function () {
  var mat = echecs.depuisFENEchecs('6k1/5ppp/8/8/8/8/8/R6K w - - 0 1');
  var coupMat = echecs.meilleurCoupEchecs(mat, 2, rngGraine(7));
  egal(echecs.nomCaseEchecs(coupMat.vers), 'a8', 'mat en 1 manqué');
  var dame = echecs.depuisFENEchecs('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1');
  var coupDame = echecs.meilleurCoupEchecs(dame, 2, rngGraine(7));
  egal(echecs.nomCaseEchecs(coupDame.vers), 'd5', 'dame offerte non prise');
  var debut = echecs.positionInitialeEchecs();
  var coupDebut = echecs.meilleurCoupEchecs(debut, 3, rngGraine(7));
  vrai(coupDebut, 'aucun coup IA en profondeur 3');
});
test('évaluation : position initiale équilibrée, dame en plus = avantage', function () {
  egal(echecs.evaluerEchecs(echecs.positionInitialeEchecs().plateau), 0);
  var etat = echecs.depuisFENEchecs('4k3/8/8/8/8/8/8/3QK3 w - - 0 1');
  vrai(echecs.evaluerEchecs(etat.plateau) > 800, 'dame non comptée');
});

console.log('Démineur (non-régression, fichier inchangé)');
test('premier clic sûr et cascade', function () {
  var grille = demineur.creerGrille(9, 9, 10, 4, 4, rngGraine(99));
  vrai(!grille[4][4].mine, 'mine sur le premier clic');
  egal(demineur.compter(grille, function (c) { return c.mine; }), 10);
  var ouvertes = demineur.revelerCascade(grille, 4, 4);
  vrai(ouvertes > 0, 'cascade vide');
});

console.log('');
console.log(passes + ' tests réussis, ' + echoues + ' échoués');
process.exit(echoues ? 1 : 0);
