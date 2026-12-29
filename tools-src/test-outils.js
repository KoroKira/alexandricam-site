'use strict';
/* Tests Node : node test-outils.js (depuis tools-src/). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const outils = require('./outils.js');
const dem = require('./demineur.js');
const rec = require('./recettes.js');
const fav = require('./favoris.js');

const proche = (a, b, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

/* Flexion console : P=1000 N, L=2 m, b=50 mm, h=100 mm, acier.
   I = 0,05·0,1³/12 = 4,1667e-6 m⁴ ; δ = PL³/(3EI) ; M = PL = 2000 N·m ;
   σ = M·(h/2)/I = 24 MPa. */
const f = outils.flexion({ type: 'console', charge: 1000, longueur: 2,
  b: 0.05, h: 0.1, materiau: 'acier' });
proche(f.momentQuadratique, 0.05 * 0.1 ** 3 / 12, 1e-12);
proche(f.fleche, 1000 * 2 ** 3 / (3 * 210e9 * f.momentQuadratique), 1e-12);
proche(f.flecheMm, 3.047619, 1e-6);
proche(f.momentMax, 2000); proche(f.contrainteMPa, 24, 1e-9);
console.log(`flexion console : flèche ${f.flecheMm.toFixed(4)} mm, M ${f.momentMax} N·m, σ ${f.contrainteMPa} MPa, I ${f.momentQuadratique.toExponential(4)} m⁴`);

/* Appuis simples : centrale δ=PL³/(48EI) = console/16 ; répartie 5qL⁴/(384EI). */
const fc = outils.flexion({ type: 'appuis-centrale', charge: 1000, longueur: 2,
  b: 0.05, h: 0.1, materiau: 'acier' });
proche(fc.fleche, f.fleche / 16, 1e-12); proche(fc.momentMax, 500);
const fr = outils.flexion({ type: 'appuis-repartie', charge: 500, longueur: 2,
  b: 0.05, h: 0.1, materiau: 'acier' });
proche(fr.fleche, 5 * 500 * 16 / (384 * 210e9 * fr.momentQuadratique), 1e-12);
proche(fr.momentMax, 250);
console.log(`appuis centrale : ${fc.flecheMm.toFixed(4)} mm ; répartie q=500 N/m : ${fr.flecheMm.toFixed(4)} mm`);

/* Conversions exactes. */
proche(outils.convertir('pression', 1, 'bar', 'Pa'), 100000);
proche(outils.convertir('longueur', 1, 'pouce', 'mm'), 25.4);
proche(outils.convertir('masse', 1, 'lb', 'kg'), 0.45359237, 1e-12);
proche(outils.convertir('energie', 1, 'kWh', 'J'), 3.6e6);
proche(outils.convertir('temperature', 100, '°C', '°F'), 212);
proche(outils.convertir('temperature', 0, 'K', '°C'), -273.15);
proche(outils.convertir('couple', 1, 'kgf·m', 'N·m'), 9.80665);
console.log('conversions : 1 bar = 100000 Pa, 1 pouce = 25,4 mm, 100 °C = 212 °F ✓');

/* Rendements : Carnot 500 K / 300 K = 40 % ; Otto r=10, γ=1,4 ≈ 60,19 %. */
proche(outils.rendementCarnot(500 - 273.15, 300 - 273.15), 0.4, 1e-12);
proche(outils.rendement({ type: 'carnot', tc: 226.85, tf: 26.85 }).rendementPourcent, 40, 1e-9);
proche(outils.rendementOtto(10), 1 - 10 ** -0.4, 1e-12);
const diesel = outils.rendementDiesel(18);
assert.ok(diesel > 0 && diesel < outils.rendementOtto(18));
/* Diesel impossible : ρ=2 fixe doit rester < r. */
assert.throws(() => outils.rendementDiesel(1.1), RangeError);
assert.throws(() => outils.rendementDiesel(2), RangeError);
/* Diesel à gamma énorme : tend vers 1, jamais NaN (domaine logarithmique). */
proche(outils.rendementDiesel(18, 1.4, 2),
  1 - (2 ** 1.4 - 1) / (1.4 * 1 * 18 ** 0.4), 1e-12);
assert.strictEqual(outils.rendementDiesel(18, 1e308, 2), 1);
assert.ok(Number.isFinite(outils.rendementDiesel(18, 1000, 2)));
const reel = outils.rendement({ type: 'reel', tc: 226.85, tf: 26.85, taux: 20 });
proche(reel.ratioCarnot, 0.5, 1e-9);
console.log(`Carnot 500/300 K = 40 % ; Otto r=10 = ${(outils.rendementOtto(10) * 100).toFixed(2)} % ; Diesel r=18 = ${(diesel * 100).toFixed(2)} %`);

/* Démineur : premier clic sûr (case + voisines), sur 200 tirages par niveau. */
for (const [nom, n] of Object.entries(dem.NIVEAUX)) {
  for (let i = 0; i < 200; i++) {
    const g = dem.creerGrille(n.lignes, n.colonnes, n.mines, 4, 4);
    assert.strictEqual(dem.compter(g, c => c.mine), n.mines);
    assert.ok(!g[4][4].mine);
    assert.strictEqual(g[4][4].voisins, 0, 'voisines du premier clic minées');
  }
  console.log(`démineur ${nom} : 200 tirages, ${n.mines} mines, premier clic + voisines sûrs ✓`);
}
/* Cascade déterministe : grille 5×5, une mine en (4,4) posée à la main. */
const g = dem.grilleVide(5, 5);
g[4][4].mine = true; dem.calculerVoisins(g);
const ouvertes = dem.revelerCascade(g, 0, 0);
assert.strictEqual(ouvertes, 24);           /* tout sauf la mine */
assert.ok(dem.estGagnee(g));
const g2 = dem.grilleVide(3, 3); g2[1][1].mine = true; dem.calculerVoisins(g2);
assert.strictEqual(dem.revelerCascade(g2, 1, 1), -1);  /* mine touchée */
g2[0][0].drapeau = true;
assert.strictEqual(dem.revelerCascade(g2, 0, 0), 0);   /* drapeau protège */
console.log('cascade 5×5 (1 mine) : 24 cases ouvertes, victoire détectée ✓');

/* Recettes : 16 recettes, prix cohérents, JSON identique à la copie embarquée. */
assert.strictEqual(rec.RECETTES.length, 16);
assert.strictEqual(new Set(rec.RECETTES.map(r => r.id)).size, 16);
for (const r of rec.RECETTES) proche(rec.prixRecette(r), r.prixParPortion, 1e-9);
const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'recettes-data.json'), 'utf8'));
assert.deepStrictEqual(json, rec.RECETTES);
const panier = [];
rec.ajouterAuPanier(panier, rec.RECETTES[0], 2);   /* pâtes ×2 */
rec.ajouterAuPanier(panier, rec.RECETTES[5], 1);   /* gratin : pâtes cumulées */
const pates = panier.find(a => a.nom === 'Pâtes');
assert.strictEqual(pates.quantite, 300);
proche(rec.totalPanier(panier), 2 * 1.06 + 1.64, 1e-9);
console.log(`recettes : 16 recettes, panier test = ${rec.totalPanier(panier).toFixed(2)} €, pâtes cumulées 300 g ✓`);

/* Statistiques : série classique 2 4 4 4 5 5 7 9 (vérifiée à la main).
   Moyenne 40/8 = 5 ; médiane (4+5)/2 = 4,5 ; écarts carrés : 9+1+1+1+0+0+4+16
   = 32, variance population 32/8 = 4, écart-type 2, échantillon 32/7.
   Quartiles type 7 : Q1 position 1,75 -> 4 ; Q3 position 5,25 -> 5,5. */
const st = outils.statistiques([2, 4, 4, 4, 5, 5, 7, 9]);
proche(st.moyenne, 5); proche(st.mediane, 4.5);
proche(st.variance, 4); proche(st.ecartType, 2);
proche(st.varianceEchantillon, 32 / 7, 1e-12);
proche(st.q1, 4); proche(st.q3, 5.5); proche(st.ecartInterquartile, 1.5);
proche(st.min, 2); proche(st.max, 9); proche(st.etendue, 7);
const st5 = outils.statistiques([5, 1, 4, 2, 3]);   /* non triée */
proche(st5.moyenne, 3); proche(st5.mediane, 3);
proche(st5.q1, 2); proche(st5.q3, 4); proche(st5.variance, 2);
proche(st5.varianceEchantillon, 2.5);
assert.strictEqual(outils.statistiques([7]).varianceEchantillon, null);
assert.deepStrictEqual(outils.parseSerie('1,5 ; 2,5\n3,5'), [1.5, 2.5, 3.5]);
assert.deepStrictEqual(outils.parseSerie('1, 2, 3'), [1, 2, 3]);
assert.throws(() => outils.parseSerie('1 deux 3'), RangeError);
assert.throws(() => outils.statistiques([]), RangeError);
/* Non-régression revue Claude/Codex 2026-12-22 : pas de fusion silencieuse. */
assert.deepStrictEqual(outils.parseSerie('1,5 200; 3'), [1.5, 200, 3]);
proche(outils.statistiques(outils.parseSerie('1,5 200; 3')).moyenne, 68.1666666667, 1e-9);
assert.deepStrictEqual(outils.parseSerie('1 000; 2 000'), [1000, 2000]);
assert.deepStrictEqual(outils.parseSerie('1 000,5; 2'), [1000.5, 2]);
proche(outils.statistiques([-1e16, 1, 1e16]).moyenne, 1 / 3, 1e-12);
/* P1 2026-12-26 : milliers + décimale en liste espaces, espace fine. */
assert.deepStrictEqual(outils.parseSerie('1 000,5 2 000,5'), [1000.5, 2000.5]);
assert.deepStrictEqual(outils.parseSerie('1\u2009000,5 2\u00a0000,5'), [1000.5, 2000.5]);
assert.deepStrictEqual(outils.parseSerie('1 000 2 000'), [1000, 2000]);
assert.deepStrictEqual(outils.parseSerie('100 200'), [100, 200]);
assert.deepStrictEqual(outils.parseSerie('12 345; 6'), [12345, 6]);
assert.throws(() => outils.parseSerie('1 200,5 300'), /ambiguë/);
console.log('statistiques 2 4 4 4 5 5 7 9 : moyenne 5, médiane 4,5, σ 2, Q1 4, Q3 5,5 ✓');

/* Second degré : x²-5x+6 (Δ=1, racines 2 et 3, sommet 2,5 / -0,25),
   x²+1 (Δ=-4, racines ±i), 2x²+4x+2 (Δ=0, racine double -1),
   -x²+4 (racines -2 et 2, maximum 4). */
const q1 = outils.secondDegre(1, -5, 6);
proche(q1.discriminant, 1); assert.strictEqual(q1.nature, 'deux-racines-reelles');
proche(q1.racines[0].re, 2); proche(q1.racines[1].re, 3);
proche(q1.alpha, 2.5); proche(q1.beta, -0.25);
assert.strictEqual(q1.extremum.nature, 'minimum');
proche(q1.sommeRacines, 5); proche(q1.produitRacines, 6);
const q2 = outils.secondDegre(1, 0, 1);
proche(q2.discriminant, -4); assert.strictEqual(q2.nature, 'complexes-conjuguees');
proche(q2.racines[0].re, 0); proche(q2.racines[0].im, 1); proche(q2.racines[1].im, -1);
proche(q2.beta, 1);
const q3 = outils.secondDegre(2, 4, 2);
proche(q3.discriminant, 0); assert.strictEqual(q3.nature, 'racine-double');
proche(q3.racines[0].re, -1); proche(q3.beta, 0);
const q4 = outils.secondDegre(-1, 0, 4);
proche(q4.racines[0].re, -2); proche(q4.racines[1].re, 2);
assert.strictEqual(q4.extremum.nature, 'maximum'); proche(q4.beta, 4);
assert.throws(() => outils.secondDegre(0, 1, 1), RangeError);
/* Racine double décimale : Δ flottant -5,6e-17, nature racine-double, -3. */
const q5 = outils.secondDegre(0.1, 0.6, 0.9);
assert.strictEqual(q5.nature, 'racine-double');
proche(q5.racines[0].re, -3, 1e-12);
console.log('second degré : x²-5x+6 -> 2 et 3 ; x²+1 -> ±i ; 2x²+4x+2 -> -1 double ✓');

/* Torseurs, vérifiés à la main.
   F1 = (0,10,0) en (1,0,0) : M_O = (1,0,0)∧F1 = (0,0,10).
   F2 = (5,0,0) en (0,2,0) : M_O = (0,2,0)∧F2 = (0,0,-10).
   R = (5,10,0), M_O = 0, glisseur. Transport en B=(1,1,0) :
   M_B = (O-B)∧R = (-1,-1,0)∧(5,10,0) = (0,0,-10+5) = (0,0,-5). */
const t1 = outils.torseur(
  [{ point: [1, 0, 0], force: [0, 10, 0] }, { point: [0, 2, 0], force: [5, 0, 0] }],
  [0, 0, 0], [1, 1, 0]);
assert.deepStrictEqual(t1.resultante, [5, 10, 0]);
assert.deepStrictEqual(t1.moment, [0, 0, 0]);
assert.deepStrictEqual(t1.momentTransporte, [0, 0, -5]);
proche(t1.invariant, 0); assert.strictEqual(t1.type, 'glisseur');
proche(t1.normeResultante, Math.sqrt(125), 1e-12);
/* Couple pur : (0,10,0) en (1,0,0) et (0,-10,0) en (-1,0,0) donnent
   chacun (0,0,10) ; R = 0, M = (0,0,20), identique après transport. */
const t2 = outils.torseur(
  [{ point: [1, 0, 0], force: [0, 10, 0] }, { point: [-1, 0, 0], force: [0, -10, 0] }],
  [0, 0, 0], [3, -2, 5]);
assert.deepStrictEqual(t2.resultante, [0, 0, 0]);
assert.deepStrictEqual(t2.moment, [0, 0, 20]);
assert.deepStrictEqual(t2.momentTransporte, [0, 0, 20]);
assert.strictEqual(t2.type, 'couple');
/* Force unique (0,0,10) en (1,0,0) : M_O = (1,0,0)∧(0,0,10) = (0,-10,0),
   invariant nul ; transport direct par transporterMoment en (1,0,0) -> 0. */
const t3 = outils.torseur([{ point: [1, 0, 0], force: [0, 0, 10] }]);
assert.deepStrictEqual(t3.moment, [0, -10, 0]);
assert.deepStrictEqual(
  outils.transporterMoment(t3.moment, [0, 0, 0], [1, 0, 0], t3.resultante), [0, 0, 0]);
assert.deepStrictEqual(outils.parseForces('1 0 0 0 10 0\n0 2 0 5 0 0'),
  [{ point: [1, 0, 0], force: [0, 10, 0] }, { point: [0, 2, 0], force: [5, 0, 0] }]);
assert.throws(() => outils.parseForces('1 0 0 0 10'), RangeError);
assert.throws(() => outils.torseur([]), RangeError);
console.log('torseurs : R=(5,10,0), M_O=0, M_B=(0,0,-5) ; couple pur M=(0,0,20) ✓');

/* Favoris : bascule, persistance simulée, slug depuis href. */
let listeFav = fav.basculerFavori([], 'torseurs');
assert.ok(fav.estFavori(listeFav, 'torseurs'));
listeFav = fav.basculerFavori(listeFav, 'torseurs');
assert.ok(!fav.estFavori(listeFav, 'torseurs'));
const fauxStockage = { _v: null,
  getItem() { return this._v; }, setItem(k, v) { this._v = v; } };
fav.ecrireFavoris(fauxStockage, ['torseurs', 'ondes']);
assert.deepStrictEqual(fav.lireFavoris(fauxStockage), ['torseurs', 'ondes']);
assert.deepStrictEqual(fav.lireFavoris({ getItem: () => 'pas du json' }), []);
assert.strictEqual(fav.slugDepuisHref('../fiches/torseurs.html'), 'torseurs');
assert.strictEqual(fav.slugDepuisHref('fiches/ondes.html'), 'ondes');
assert.strictEqual(fav.slugDepuisHref('outils.html'), null);
console.log('favoris : bascule, localStorage simulé, slugs ✓');

/* Polish : print.css présent et bien scopé impression. */
const printCss = fs.readFileSync(path.join(__dirname, 'print.css'), 'utf8');
assert.ok(printCss.includes('@media print') && printCss.includes('.pub'));
console.log('print.css : @media print présent ✓');


/* Extrêmes P2/P3 du 26 décembre, cas exacts rejoués. */
/* Torseurs : norme à 1e160 et 1e-162, plus de faux « nul ». */
const tGrand = outils.torseur([{ point: [0, 0, 0], force: [1e160, 0, 0] }]);
proche(tGrand.normeResultante, 1e160, 1e-12);
assert.strictEqual(tGrand.type, 'glisseur');
const tPetit = outils.torseur([{ point: [0, 0, 0], force: [1e-162, 0, 0] }]);
proche(tPetit.normeResultante, 1e-162, 1e-12);
assert.strictEqual(tPetit.type, 'glisseur');
/* Force énorme décalée : moment et invariant sans débordement faux. */
const tDecale = outils.torseur([{ point: [1, 0, 0], force: [0, 1e160, 0] }]);
proche(tDecale.normeMoment, 1e160, 1e-12);
proche(tDecale.invariant, 0);
assert.strictEqual(tDecale.type, 'glisseur');
console.log('torseurs extrêmes : 1e160 et 1e-162 classés glisseur, normes exactes ✓');

/* Second degré à 1e308 : a=b=c donne -0,5 ± i·√3/2, beta = 7,5e307. */
const qGrand = outils.secondDegre(1e308, 1e308, 1e308);
assert.strictEqual(qGrand.nature, 'complexes-conjuguees');
proche(qGrand.racines[0].re, -0.5, 1e-12);
proche(qGrand.racines[0].im, Math.sqrt(3) / 2, 1e-12);
proche(qGrand.beta, 7.5e307, 1e-12);
assert.ok(isFinite(qGrand.beta));
/* Quasi-double : x²+2x+(1+1e-13) est complexes, pas racine double. */
const qQuasi = outils.secondDegre(1, 2, 1 + 1e-13);
assert.strictEqual(qQuasi.nature, 'complexes-conjuguees');
proche(qQuasi.racines[0].im, Math.sqrt(1e-13), 1e-6);
/* Coefficients trop disparates : refus propre, pas de résultat faux. */
assert.throws(() => outils.secondDegre(1e-308, 1e308, 1), RangeError);
console.log('second degré extrême : 1e308 exact, quasi-double distinguée ✓');

/* Statistiques à 1e308 : moyenne, médiane, écart-type représentables. */
const sGrand = outils.statistiques([1e308, 1e308]);
proche(sGrand.moyenne, 1e308, 1e-12);
proche(sGrand.mediane, 1e308, 1e-12);
proche(sGrand.ecartType, 0);
const sOppose = outils.statistiques([1e308, -1e308]);
proche(sOppose.moyenne, 0);
proche(sOppose.ecartType, 1e308, 1e-12);
proche(sOppose.mediane, 0);
console.log('statistiques extrêmes : 1e308 sans débordement faux ✓');

console.log('TOUS LES TESTS PASSENT');
