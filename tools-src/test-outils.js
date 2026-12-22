'use strict';
/* Tests Node : node test-outils.js (depuis tools-src/). */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const outils = require('./outils.js');
const dem = require('./demineur.js');
const rec = require('./recettes.js');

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

/* Recettes : 8 recettes, prix cohérents, JSON identique à la copie embarquée. */
assert.strictEqual(rec.RECETTES.length, 8);
for (const r of rec.RECETTES) proche(rec.prixRecette(r), r.prixParPortion, 1e-9);
const json = JSON.parse(fs.readFileSync(path.join(__dirname, 'recettes-data.json'), 'utf8'));
assert.deepStrictEqual(json, rec.RECETTES);
const panier = [];
rec.ajouterAuPanier(panier, rec.RECETTES[0], 2);   /* pâtes ×2 */
rec.ajouterAuPanier(panier, rec.RECETTES[5], 1);   /* gratin : pâtes cumulées */
const pates = panier.find(a => a.nom === 'Pâtes');
assert.strictEqual(pates.quantite, 300);
proche(rec.totalPanier(panier), 2 * 1.06 + 1.64, 1e-9);
console.log(`recettes : 8 recettes, panier test = ${rec.totalPanier(panier).toFixed(2)} €, pâtes cumulées 300 g ✓`);

console.log('TOUS LES TESTS PASSENT');
