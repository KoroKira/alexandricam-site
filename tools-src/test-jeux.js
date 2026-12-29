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


test('notes : bascule candidat, liste triée, effacement, entrée non mutée', function () {
  var notes = sudoku.notesVidesSudoku();
  egal(notes.length, 81);
  notes = sudoku.basculerNoteSudoku(notes, 40, 9);
  notes = sudoku.basculerNoteSudoku(notes, 40, 2);
  notes = sudoku.basculerNoteSudoku(notes, 40, 5);
  egalProfond(sudoku.listeNotesSudoku(notes[40]), [2, 5, 9]);
  var avantBascule = JSON.stringify(notes);
  var retire = sudoku.basculerNoteSudoku(notes, 40, 5);
  egalProfond(sudoku.listeNotesSudoku(retire[40]), [2, 9], 're-bascule retire');
  egal(JSON.stringify(notes), avantBascule, 'notes d origine mutées');
  egal(sudoku.effacerNotesSudoku(notes, 40)[40], 0, 'effacement case');
  egal(sudoku.basculerNoteSudoku(notes, 40, 0)[40], notes[40], 'chiffre 0 ignoré');
});
test('notes : poser un chiffre nettoie ligne, colonne et bloc', function () {
  var notes = sudoku.notesVidesSudoku();
  /* Case 0 (ligne 0, colonne 0, bloc 0) : 20 paires distinctes. */
  var pairs = sudoku.pairsSudoku(0);
  egal(pairs.length, 20, '20 paires');
  egal(new Set(pairs).size, 20, 'paires distinctes');
  vrai(pairs.indexOf(8) >= 0 && pairs.indexOf(72) >= 0 && pairs.indexOf(10) >= 0,
    'ligne, colonne et bloc représentés');
  vrai(pairs.indexOf(40) < 0, 'case lointaine non paire');
  [0, 8, 72, 10, 40].forEach(function (i) {
    notes = sudoku.basculerNoteSudoku(notes, i, 5);
    notes = sudoku.basculerNoteSudoku(notes, i, 7);
  });
  var nettoye = sudoku.nettoyerNotesSudoku(notes, 0, 5);
  egal(nettoye[0], 0, 'notes de la case posée vidées');
  [8, 72, 10].forEach(function (i) {
    egalProfond(sudoku.listeNotesSudoku(nettoye[i]), [7],
      'candidat 5 retiré de la paire ' + i + ', 7 conservé');
  });
  egalProfond(sudoku.listeNotesSudoku(nettoye[40]), [5, 7],
    'non-paire intacte');
});
test('notes : simulation de résolution complète, notes toutes nettoyées', function () {
  var puzzle = ('530070000600195000098000060800060003400803001700020006' +
                '060000280000419005000080079').split('').map(Number);
  var solution = sudoku.resoudreSudoku(puzzle);
  var notes = sudoku.notesVidesSudoku();
  for (var i = 0; i < 81; i++) {
    if (!puzzle[i]) for (var d = 1; d <= 9; d++) {
      notes = sudoku.basculerNoteSudoku(notes, i, d);
    }
  }
  for (var j = 0; j < 81; j++) {
    if (!puzzle[j]) notes = sudoku.nettoyerNotesSudoku(notes, j, solution[j]);
  }
  vrai(notes.every(function (m) { return m === 0; }),
    'il reste des candidats après résolution complète');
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


test('rotation antihoraire : inverse de l horaire, O immobile en SRS', function () {
  var plateau = tetris.plateauVideTetris();
  tetris.TETRIS_ORDRE.forEach(function (lettre) {
    var forme = tetris.TETRIS_PIECES[lettre];
    egalProfond(tetris.rotationAntihoraireTetris(
      tetris.rotationHoraireTetris(forme)), forme, lettre + ' CW puis CCW');
    var f = forme;
    for (var k = 0; k < 4; k++) f = tetris.rotationAntihoraireTetris(f);
    egalProfond(f, forme, lettre + ' 4 CCW');
  });
  var o = tetris.essayerRotationTetris(plateau, tetris.TETRIS_PIECES.O, 4, 18,
    { lettre: 'O', orientation: 0, sens: 1 });
  egal(o.x, 4); egal(o.y, 18); egal(o.orientation, 0, 'O ne tourne pas');
});
test('kicks SRS au sol : T horaire/antihoraire, I horaire (tables officielles)', function () {
  var plateau = tetris.plateauVideTetris();
  /* T posé au sol (y=18) : la rotation brute traverse le sol,
     le 3e kick JLSTZ 0>R est (-1,-1) en coordonnées écran. */
  var t = tetris.essayerRotationTetris(plateau, tetris.TETRIS_PIECES.T, 4, 18);
  egal(t.x, 3, 'T CW kick x'); egal(t.y, 17, 'T CW kick y');
  egal(t.orientation, 1, 'T CW orientation R'); egal(t.kick, 2, 'T CW 3e kick');
  var t2 = tetris.essayerRotationTetris(plateau, tetris.TETRIS_PIECES.T, 4, 18,
    { lettre: 'T', orientation: 0, sens: -1 });
  egal(t2.x, 5, 'T CCW kick x'); egal(t2.y, 17, 'T CCW kick y');
  egal(t2.orientation, 3, 'T CCW orientation L');
  /* I horizontal au sol : seul le 5e kick I 0>R, (+1,-2), passe. */
  var i = tetris.essayerRotationTetris(plateau, tetris.TETRIS_PIECES.I, 3, 18);
  egal(i.x, 4, 'I CW kick x'); egal(i.y, 16, 'I CW kick y');
  egal(i.kick, 4, 'I CW 5e kick');
  /* Cycle complet au centre : 4 rotations horaires reviennent au départ. */
  tetris.TETRIS_ORDRE.forEach(function (lettre) {
    var forme = tetris.TETRIS_PIECES[lettre], x = 3, y = 5, orientation = 0;
    for (var k = 0; k < 4; k++) {
      var r = tetris.essayerRotationTetris(plateau, forme, x, y,
        { lettre: lettre, orientation: orientation, sens: 1 });
      vrai(r, lettre + ' rotation ' + k + ' refusée au centre');
      forme = r.forme; x = r.x; y = r.y; orientation = r.orientation;
    }
    egalProfond(forme, tetris.TETRIS_PIECES[lettre], lettre + ' forme revenue');
    egal(x, 3, lettre + ' x revenu'); egal(y, 5, lettre + ' y revenu');
    egal(orientation, 0, lettre + ' orientation revenue');
  });
});
test('kicks SRS pièce I : transitions 2>L et L>2 officielles', function () {
  egalProfond(tetris.TETRIS_KICKS_I['2>L'], [[0,0],[2,0],[-1,0],[2,-1],[-1,2]]);
  egalProfond(tetris.TETRIS_KICKS_I['L>2'], [[0,0],[-2,0],[1,0],[-2,1],[1,-2]]);
});
test('réserve (hold) : échange, une fois par pièce, libération au verrouillage', function () {
  var etat = tetris.nouvelEtatReserveTetris();
  var premier = tetris.echangerReserveTetris(etat, 'T', 'I');
  egal(premier.nouvelle, 'I', 'réserve vide : on joue la suivante');
  egal(premier.consommeSuivante, true);
  egal(premier.etat.reserve, 'T');
  egal(tetris.echangerReserveTetris(premier.etat, 'I', 'O'), null,
    'deuxième hold sur la même pièce refusé');
  var libere = tetris.libererReserveTetris(premier.etat);
  var second = tetris.echangerReserveTetris(libere, 'I', 'O');
  egal(second.nouvelle, 'T', 'échange avec la réserve');
  egal(second.consommeSuivante, false, 'suivante non consommée');
  egal(second.etat.reserve, 'I');
});
test('délai de verrouillage : 500 ms, 15 resets max, nouveau point bas', function () {
  egal(tetris.TETRIS_DELAI_VERROUILLAGE, 500);
  egal(tetris.TETRIS_RESETS_MAX, 15);
  var v = tetris.toucherSolTetris(tetris.nouvelEtatVerrouillageTetris(), 1000, 18);
  vrai(!tetris.doitVerrouillerTetris(v, 1499, true), 'verrouillé trop tôt');
  vrai(tetris.doitVerrouillerTetris(v, 1500, true), 'pas verrouillé à 500 ms');
  vrai(!tetris.doitVerrouillerTetris(v, 9999, false), 'verrouillé en l air');
  /* Chaque déplacement au sol relance, mais seulement 15 fois. */
  for (var k = 0; k < 20; k++) {
    v = tetris.reinitialiserVerrouillageTetris(v, 1000 + k * 100, true, 18);
  }
  egal(v.resets, 15, 'resets plafonnés');
  egal(v.depuis, 2400, 'le 16e reset ne relance plus le délai');
  vrai(tetris.doitVerrouillerTetris(v, 2900, true),
    'verrouillage malgré les déplacements après plafond');
  /* Descendre plus bas que jamais : compteur et délai repartent. */
  v = tetris.toucherSolTetris(v, 5000, 19);
  egal(v.resets, 0, 'resets remis à zéro au nouveau point bas');
  egal(v.depuis, 5000);
  /* Quitter le sol arrête le délai. */
  v = tetris.quitterSolTetris(v, 19);
  vrai(!tetris.doitVerrouillerTetris(v, 99999, true), 'délai non arrêté');
});
test('simulation : 300 pièces posées au mieux, invariants du plateau', function () {
  var rng = rngGraine(20261222);
  var plateau = tetris.plateauVideTetris(), sac = [];
  var posees = 0, lignesSegment = 0, piecesSegment = 0, segments = 1;
  function cellules(p) {
    return p.reduce(function (t, ligne) {
      return t + ligne.filter(function (c) { return c !== 0; }).length;
    }, 0);
  }
  for (var n = 0; n < 300; n++) {
    if (!sac.length) sac = tetris.sacTetris(rng);
    var lettre = sac.pop(), meilleur = null;
    var forme = tetris.TETRIS_PIECES[lettre];
    for (var rot = 0; rot < 4; rot++) {
      for (var x = -3; x < 10; x++) {
        if (tetris.collisionTetris(plateau, forme, x, -2)) continue;
        var y = -2;
        while (!tetris.collisionTetris(plateau, forme, x, y + 1)) y++;
        /* Score : hauteur maximale résultante la plus basse possible. */
        var hauteur = 0;
        forme.forEach(function (ligne, dy) {
          ligne.forEach(function (c) { if (c) hauteur = Math.max(hauteur, 20 - (y + dy)); });
        });
        if (!meilleur || hauteur < meilleur.hauteur) {
          meilleur = { forme: forme, x: x, y: y, hauteur: hauteur };
        }
      }
      forme = tetris.rotationHoraireTetris(forme);
    }
    if (!meilleur || meilleur.y < 0) {
      /* Plateau saturé : on vérifie le segment puis on repart à vide. */
      egal(cellules(plateau), 4 * piecesSegment - 10 * lignesSegment,
        'cellules du segment ' + segments);
      plateau = tetris.plateauVideTetris();
      piecesSegment = 0; lignesSegment = 0; segments++;
      n--; continue;
    }
    plateau = tetris.poserPieceTetris(plateau, meilleur.forme, meilleur.x,
      meilleur.y, tetris.TETRIS_ORDRE.indexOf(lettre) + 1);
    var res = tetris.supprimerLignesTetris(plateau);
    plateau = res.plateau;
    lignesSegment += res.lignes; piecesSegment++; posees++;
  }
  egal(posees, 300);
  egal(plateau.length, 20);
  vrai(plateau.every(function (ligne) {
    return ligne.length === 10 && ligne.every(function (c) {
      return c >= 0 && c <= 7;
    });
  }), 'plateau final incohérent');
  egal(cellules(plateau), 4 * piecesSegment - 10 * lignesSegment,
    'cellules du dernier segment');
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


function partieDepuisCoups(liste) {
  var partie = echecs.creerPartieEchecs();
  liste.forEach(function (paire) {
    var coup = trouverCoup(partie.etat, paire[0], paire[1], paire[2]);
    vrai(coup, 'coup illégal ' + paire.join('-'));
    echecs.jouerDansPartieEchecs(partie, coup);
  });
  return partie;
}
test('notation : ouverture, capture de pion, roque', function () {
  var partie = partieDepuisCoups(
    [['e2','e4'], ['d7','d5'], ['e4','d5'], ['d8','d5'], ['g1','f3']]);
  egalProfond(partie.notations, ['e4', 'd5', 'exd5', 'Dxd5', 'Cf3']);
  var roque = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'));
  egal(echecs.jouerDansPartieEchecs(roque, trouverCoup(roque.etat, 'e1', 'g1')), 'O-O');
  egal(echecs.jouerDansPartieEchecs(roque, trouverCoup(roque.etat, 'e8', 'c8')), 'O-O-O');
});
test('notation : désambiguïsation, promotion, échec et mat', function () {
  /* Deux tours blanches peuvent aller en b1 : précision par colonne. */
  var tours = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('4k3/8/8/8/8/8/8/R2R3K w - - 0 1'));
  egal(echecs.notationCoupEchecs(tours.etat, trouverCoup(tours.etat, 'a1', 'b1')), 'Tab1');
  egal(echecs.notationCoupEchecs(tours.etat, trouverCoup(tours.etat, 'd1', 'b1')), 'Tdb1');
  var promo = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1'));
  egal(echecs.jouerDansPartieEchecs(promo,
    trouverCoup(promo.etat, 'a7', 'b8', 'q')), 'axb8=D+');
  var berger = partieDepuisCoups(
    [['e2','e4'], ['e7','e5'], ['f1','c4'], ['b8','c6'],
     ['d1','h5'], ['g8','f6'], ['h5','f7']]);
  egal(berger.notations[6], 'Dxf7#', 'mat du berger noté');
});
test('triple répétition : nulle à la 3e occurrence, pas à la 2e', function () {
  var allerRetour = [['g1','f3'], ['g8','f6'], ['f3','g1'], ['f6','g8']];
  var partie = partieDepuisCoups(allerRetour);
  var s2 = echecs.statutEchecs(partie.etat, partie.historique);
  egal(s2.repetitions, 2, 'position initiale vue 2 fois');
  vrai(!s2.nulle && !s2.tripleRepetition, 'nulle dès la 2e occurrence');
  allerRetour.forEach(function (paire) {
    echecs.jouerDansPartieEchecs(partie, trouverCoup(partie.etat, paire[0], paire[1]));
  });
  var s3 = echecs.statutEchecs(partie.etat, partie.historique);
  egal(s3.repetitions, 3);
  vrai(s3.nulle && s3.tripleRepetition, 'triple répétition non déclarée');
  egal(s3.raisonNulle, 'triple répétition');
  /* Annuler casse la répétition. */
  egal(echecs.annulerDansPartieEchecs(partie, null), 1);
  vrai(!echecs.statutEchecs(partie.etat, partie.historique).nulle,
    'nulle persistante après annulation');
});
test('clé de position : roques et prise en passant réellement jouable', function () {
  var avecRoque = echecs.depuisFENEchecs('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  var sansRoque = echecs.depuisFENEchecs('r3k2r/8/8/8/8/8/8/R3K2R w - - 0 1');
  vrai(echecs.clePositionEchecs(avecRoque) !== echecs.clePositionEchecs(sansRoque),
    'droits de roque ignorés dans la clé');
  /* En passant déclaré mais aucun pion pour prendre : même position. */
  var epFantome = echecs.depuisFENEchecs('4k3/8/8/3p4/8/8/8/4K3 w - d6 0 1');
  var sansEp = echecs.depuisFENEchecs('4k3/8/8/3p4/8/8/8/4K3 w - - 0 1');
  egal(echecs.clePositionEchecs(epFantome), echecs.clePositionEchecs(sansEp),
    'en passant injouable distingue à tort');
  /* En passant réellement jouable : position différente. */
  var epReel = echecs.depuisFENEchecs('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  var epReelSans = echecs.depuisFENEchecs('4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1');
  vrai(echecs.clePositionEchecs(epReel) !== echecs.clePositionEchecs(epReelSans),
    'en passant jouable ignoré dans la clé');
});
test('matériel insuffisant : fou contre fou même couleur = nulle', function () {
  /* Fou blanc c1 (case sombre) contre fou noir f8 (case sombre aussi). */
  var meme = echecs.depuisFENEchecs('4kb2/8/8/8/8/8/8/2B1K3 w - - 0 1');
  var s = echecs.statutEchecs(meme);
  vrai(s.nulle && s.materielInsuffisant, 'fou contre fou même couleur non déclaré nulle');
  /* Fou noir e8 (case claire) : mat théoriquement possible, pas de nulle. */
  var opposee = echecs.depuisFENEchecs('4b1k1/8/8/8/8/8/8/2B1K3 w - - 0 1');
  vrai(!echecs.statutEchecs(opposee).materielInsuffisant,
    'fous de couleurs opposées déclarés nulle à tort');
});
test('matériel insuffisant : roi + 2 fous même couleur contre roi = nulle', function () {
  /* Fous blancs c1 et e1, tous deux sur cases sombres (promotion). */
  var deux = echecs.depuisFENEchecs('4k3/8/8/8/8/8/8/2B1B1K1 w - - 0 1');
  var s = echecs.statutEchecs(deux);
  vrai(s.nulle && s.materielInsuffisant,
    'roi + 2 fous même couleur non déclaré nulle');
  /* c1 sombre + d1 claire : mat possible, pas de nulle. */
  var paire = echecs.depuisFENEchecs('4k3/8/8/8/8/8/8/2BBK3 w - - 0 1');
  vrai(!echecs.statutEchecs(paire).materielInsuffisant,
    'paire de fous déclarée nulle à tort');
  /* 2 fous blancs sombres + fou noir clair : pas de nulle. */
  var mixte = echecs.depuisFENEchecs('4b1k1/8/8/8/8/8/8/2B1B1K1 w - - 0 1');
  vrai(!echecs.statutEchecs(mixte).materielInsuffisant,
    'fous des deux couleurs de case déclarés nulle à tort');
});
test('sudoku clavier : flèches du pavé numérique sans NumLock', function () {
  egal(sudoku.chiffreClavierSudoku({ key: 'ArrowLeft', code: 'Numpad4' }), 0,
    'Numpad4 sans NumLock saisit un chiffre');
  egal(sudoku.chiffreClavierSudoku({ key: '4', code: 'Numpad4' }), 4);
  egal(sudoku.chiffreClavierSudoku({ key: '!', code: 'Digit1' }), 1,
    'AZERTY Maj+1');
  egal(sudoku.chiffreClavierSudoku({ key: 'ArrowUp', code: 'ArrowUp' }), 0);
});
test('tetris : rotation pièce O = même placement, pas de reset', function () {
  var plateau = tetris.plateauVideTetris();
  var formeO = tetris.TETRIS_PIECES.O;
  var res = tetris.essayerRotationTetris(plateau, formeO, 4, 18,
    { lettre: 'O', orientation: 0, sens: 1 });
  vrai(tetris.memePlacementTetris(formeO, 4, 18, res),
    'rotation O détectée comme déplacement');
  var formeT = tetris.TETRIS_PIECES.T;
  var resT = tetris.essayerRotationTetris(plateau, formeT, 4, 18,
    { lettre: 'T', orientation: 0, sens: 1 });
  vrai(!tetris.memePlacementTetris(formeT, 4, 18, resT),
    'rotation T détectée comme immobile');
});
test('règle des 50 coups : nulle à 100 demi-coups, resets, mat prioritaire', function () {
  var partie = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('4k3/8/8/8/8/8/8/R3K3 w - - 99 60'));
  echecs.jouerDansPartieEchecs(partie, trouverCoup(partie.etat, 'a1', 'a2'));
  var s = echecs.statutEchecs(partie.etat, partie.historique);
  vrai(s.nulle && s.cinquanteCoups, 'nulle des 50 coups non déclarée');
  egal(s.raisonNulle, 'règle des 50 coups');
  /* Un coup de pion remet le compteur à zéro. */
  var pion = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('4k3/8/8/8/8/8/4P3/4K3 w - - 99 60'));
  echecs.jouerDansPartieEchecs(pion, trouverCoup(pion.etat, 'e2', 'e3'));
  egal(pion.etat.demiCoups, 0, 'compteur non remis à zéro par le pion');
  vrai(!echecs.statutEchecs(pion.etat, pion.historique).cinquanteCoups);
  /* Une capture aussi. */
  var capture = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('4k3/8/8/3q4/8/8/3R4/4K3 w - - 99 60'));
  echecs.jouerDansPartieEchecs(capture, trouverCoup(capture.etat, 'd2', 'd5'));
  egal(capture.etat.demiCoups, 0, 'compteur non remis à zéro par la capture');
  /* Mat livré au 100e demi-coup : mat, pas nulle. */
  var mat = echecs.creerPartieEchecs(
    echecs.depuisFENEchecs('6k1/5ppp/8/8/8/8/8/R6K w - - 99 60'));
  echecs.jouerDansPartieEchecs(mat, trouverCoup(mat.etat, 'a1', 'a8'));
  var sm = echecs.statutEchecs(mat.etat, mat.historique);
  vrai(sm.mat && !sm.nulle, 'mat au 100e demi-coup compté nulle');
});
test('retour arrière : deux joueurs, IA (2 demi-coups), cas limites', function () {
  var partie = partieDepuisCoups([['e2','e4'], ['e7','e5'], ['g1','f3']]);
  egal(echecs.annulerDansPartieEchecs(partie, null), 1, 'deux joueurs : 1 pas');
  egalProfond(partie.notations, ['e4', 'e5']);
  egal(partie.etat.trait, 'w');
  egal(partie.historique.length, partie.notations.length, 'historique désync');
  /* Contre l IA aux Noirs : on annule son coup et le sien. */
  var vsIA = partieDepuisCoups([['e2','e4'], ['e7','e5'], ['g1','f3'], ['b8','c6']]);
  egal(echecs.annulerDansPartieEchecs(vsIA, 'b'), 2, 'IA : 2 pas');
  egalProfond(vsIA.notations, ['e4', 'e5']);
  egal(vsIA.etat.trait, 'w', 'trait non rendu à l humain');
  /* IA aux Blancs, elle vient de jouer le premier coup : rien à annuler. */
  var iaBlancs = partieDepuisCoups([['e2','e4']]);
  egal(echecs.annulerDansPartieEchecs(iaBlancs, 'w'), 0,
    'annulation du seul coup de l IA acceptée');
  egal(iaBlancs.notations.length, 1);
  /* L humain vient de mater l IA : un seul pas suffit. */
  var mat = partieDepuisCoups(
    [['e2','e4'], ['e7','e5'], ['f1','c4'], ['b8','c6'],
     ['d1','h5'], ['g8','f6'], ['h5','f7']]);
  egal(echecs.annulerDansPartieEchecs(mat, 'b'), 1, 'mat humain : 1 pas');
  egal(mat.etat.trait, 'w');
  vrai(!echecs.statutEchecs(mat.etat, mat.historique).mat, 'mat non annulé');
  /* Partie vide. */
  egal(echecs.annulerDansPartieEchecs(echecs.creerPartieEchecs(), null), 0);
});
test('perft position complexe (Kiwipete) profondeur 2 = 2039', function () {
  var etat = echecs.depuisFENEchecs(
    'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  egal(echecs.coupsLegauxEchecs(etat).length, 48, 'perft(1) Kiwipete');
  egal(perft(etat, 2), 2039, 'perft(2) Kiwipete');
});
test('simulation : partie aléatoire 60 demi-coups, puis tout annuler', function () {
  var rng = rngGraine(424242);
  var partie = echecs.creerPartieEchecs();
  var cleInitiale = echecs.clePositionEchecs(partie.etat);
  for (var n = 0; n < 60; n++) {
    var s = echecs.statutEchecs(partie.etat, partie.historique);
    if (s.mat || s.pat || s.nulle) break;
    var coups = echecs.coupsLegauxEchecs(partie.etat);
    vrai(coups.length > 0, 'aucun coup sans fin de partie');
    echecs.jouerDansPartieEchecs(partie,
      coups[Math.floor(rng() * coups.length)]);
    egal(partie.notations.length, partie.historique.length, 'désync notations');
    egal(partie.coups.length, partie.historique.length, 'désync coups');
    vrai(partie.notations[partie.notations.length - 1].length > 0,
      'notation vide');
  }
  vrai(partie.notations.length >= 20,
    'partie simulée trop courte : ' + partie.notations.length);
  while (echecs.annulerDansPartieEchecs(partie, null)) { /* vide l historique */ }
  egal(partie.notations.length, 0);
  egal(echecs.clePositionEchecs(partie.etat), cleInitiale,
    'position initiale non retrouvée après annulation totale');
});

console.log('Démineur');
test('premier clic sûr et cascade', function () {
  var grille = demineur.creerGrille(9, 9, 10, 4, 4, rngGraine(99));
  vrai(!grille[4][4].mine, 'mine sur le premier clic');
  egal(demineur.compter(grille, function (c) { return c.mine; }), 10);
  var ouvertes = demineur.revelerCascade(grille, 4, 4);
  vrai(ouvertes > 0, 'cascade vide');
});

test('intermédiaire 16x16 : premier clic sûr, 40 mines', function () {
  var grille = demineur.creerGrille(16, 16, 40, 0, 0, rngGraine(7));
  vrai(!grille[0][0].mine, 'mine sur le premier clic (coin)');
  egal(demineur.compter(grille, function (c) { return c.mine; }), 40);
});

console.log('Clavier');
test('Ctrl/Meta/Alt laissés au navigateur dans les 4 jeux', function () {
  /* Handlers DOM non exportés : on vérifie la garde dans les sources.
     Sans elle, Ctrl+C mettait la pièce Tetris en réserve, Ctrl+P
     bloquait l impression, Ctrl+F posait un drapeau au démineur. */
  var fs = require('fs'), path = require('path');
  ['sudoku.js', 'tetris.js', 'demineur.js', 'echecs.js'].forEach(function (f) {
    var src = fs.readFileSync(path.join(__dirname, f), 'utf8');
    vrai(src.indexOf('ev.ctrlKey || ev.metaKey || ev.altKey') >= 0,
      'garde modificateurs absente de ' + f);
  });
});

console.log('');
console.log(passes + ' tests réussis, ' + echoues + ' échoués');
process.exit(echoues ? 1 : 0);
