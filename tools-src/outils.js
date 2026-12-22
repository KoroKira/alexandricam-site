'use strict';
/* AlexandrIcam — calculateurs d'ingénierie (vanilla, sans dépendance).
   Fonctions pures testables sous Node ; branchement DOM gardé. */

/* ---------- Flexion de poutre ---------- */
/* Modules de Young usuels (Pa) : acier 210 GPa, aluminium 69 GPa,
   bois (pin, fil du bois) 12 GPa — valeurs d'ordre de grandeur pédagogique. */
var MATERIAUX = { acier: 210e9, alu: 69e9, bois: 12e9 };

function nombrePositif(nom, valeur) {
  if (typeof valeur !== 'number' || !isFinite(valeur) || valeur <= 0) {
    throw new RangeError(nom + ' doit être un nombre strictement positif.');
  }
  return valeur;
}

/**
 * Flexion, section rectangulaire b×h, théorie d'Euler-Bernoulli.
 * Entrées SI : charge en N (ou q en N/m pour « appuis-repartie »),
 * longueur, b, h en mètres ; materiau : clé de MATERIAUX ou E en Pa.
 * Types : 'console' (ponctuelle en bout), 'appuis-centrale',
 *         'appuis-repartie' (uniformément répartie).
 * Formules : console δ=PL³/(3EI), M=PL ;
 *   appuis centrale δ=PL³/(48EI), M=PL/4 ;
 *   appuis répartie δ=5qL⁴/(384EI), M=qL²/8.
 * I = b·h³/12 ; σmax = M·(h/2)/I.
 */
function flexion(opts) {
  opts = opts || {};
  var type = opts.type;
  var charge = nombrePositif('La charge', opts.charge);
  var L = nombrePositif('La longueur', opts.longueur);
  var b = nombrePositif('La largeur b', opts.b);
  var h = nombrePositif('La hauteur h', opts.h);
  var E = typeof opts.materiau === 'number'
    ? nombrePositif('Le module de Young', opts.materiau)
    : MATERIAUX[opts.materiau];
  if (!E) throw new RangeError('Matériau inconnu : ' + opts.materiau);

  var I = b * Math.pow(h, 3) / 12;
  var fleche, moment;
  if (type === 'console') {
    fleche = charge * Math.pow(L, 3) / (3 * E * I);
    moment = charge * L;
  } else if (type === 'appuis-centrale') {
    fleche = charge * Math.pow(L, 3) / (48 * E * I);
    moment = charge * L / 4;
  } else if (type === 'appuis-repartie') {
    fleche = 5 * charge * Math.pow(L, 4) / (384 * E * I);
    moment = charge * L * L / 8;
  } else {
    throw new RangeError('Type de flexion inconnu : ' + type);
  }
  var contrainte = moment * (h / 2) / I;
  return {
    type: type, E: E,
    momentQuadratique: I,              /* m^4 */
    fleche: fleche,                    /* m */
    flecheMm: fleche * 1000,
    momentMax: moment,                 /* N·m */
    contrainteMax: contrainte,         /* Pa */
    contrainteMPa: contrainte / 1e6
  };
}

/* ---------- Conversions d'ingénierie ---------- */
/* Facteurs exacts vers l'unité de base de chaque catégorie. */
var G = 9.80665;                       /* gravité normale, exacte par définition */
var LIVRE = 0.45359237;                /* kg, exacte */
var POUCE = 0.0254;                    /* m, exact */
var CONVERSIONS = {
  longueur: { base: 'm', unites: {
    m: 1, km: 1000, cm: 0.01, mm: 0.001,
    pouce: POUCE, pied: 0.3048, mile: 1609.344 } },
  masse: { base: 'kg', unites: {
    kg: 1, g: 0.001, t: 1000, lb: LIVRE, oz: LIVRE / 16 } },
  force: { base: 'N', unites: {
    N: 1, kN: 1000, daN: 10, kgf: G, lbf: LIVRE * G } },
  pression: { base: 'Pa', unites: {
    Pa: 1, kPa: 1000, MPa: 1e6, bar: 100000, atm: 101325,
    psi: LIVRE * G / (POUCE * POUCE), mmHg: 101325 / 760 } },
  energie: { base: 'J', unites: {
    J: 1, kJ: 1000, MJ: 1e6, kWh: 3.6e6, cal: 4.184, kcal: 4184 } },
  puissance: { base: 'W', unites: {
    W: 1, kW: 1000, MW: 1e6, ch: 735.49875,
    hp: 550 * 0.3048 * LIVRE * G } },
  couple: { base: 'N·m', unites: {
    'N·m': 1, 'daN·m': 10, 'kgf·m': G, 'lbf·ft': LIVRE * G * 0.3048 } },
  temperature: { base: '°C', unites: { '°C': 1, '°F': 1, K: 1 } } /* affine, voir ci-dessous */
};

function convertir(categorie, valeur, de, vers) {
  var cat = CONVERSIONS[categorie];
  if (!cat) throw new RangeError('Catégorie inconnue : ' + categorie);
  if (typeof valeur !== 'number' || !isFinite(valeur)) {
    throw new RangeError('La valeur doit être un nombre fini.');
  }
  if (!(de in cat.unites)) throw new RangeError('Unité inconnue : ' + de);
  if (!(vers in cat.unites)) throw new RangeError('Unité inconnue : ' + vers);
  if (categorie === 'temperature') {
    var celsius = de === '°C' ? valeur
      : de === '°F' ? (valeur - 32) * 5 / 9
      : valeur - 273.15;
    if (celsius < -273.15) throw new RangeError('Température sous le zéro absolu.');
    return vers === '°C' ? celsius
      : vers === '°F' ? celsius * 9 / 5 + 32
      : celsius + 273.15;
  }
  return valeur * cat.unites[de] / cat.unites[vers];
}

/* ---------- Rendements thermodynamiques ---------- */
/* Carnot : η = 1 − Tf/Tc (kelvins). Otto : η = 1 − r^(1−γ).
   Diesel : η = 1 − [1/r^(γ−1)]·[(ρ^γ − 1)/(γ(ρ − 1))], ρ = taux
   d'injection (défaut 2, simplifié). γ = 1,4 par défaut (air). */
function rendementCarnot(tcCelsius, tfCelsius) {
  if (!isFinite(tcCelsius) || !isFinite(tfCelsius)) {
    throw new RangeError('Températures invalides.');
  }
  var tc = tcCelsius + 273.15, tf = tfCelsius + 273.15;
  if (tf <= 0 || tc <= tf) {
    throw new RangeError('Il faut Tc > Tf et Tf au-dessus du zéro absolu.');
  }
  return 1 - tf / tc;
}
function rendementOtto(tauxCompression, gamma) {
  gamma = gamma === undefined ? 1.4 : gamma;
  nombrePositif('Le taux de compression', tauxCompression);
  if (tauxCompression <= 1) throw new RangeError('Le taux de compression doit dépasser 1.');
  if (!(gamma > 1)) throw new RangeError('Gamma doit dépasser 1.');
  return 1 - Math.pow(tauxCompression, 1 - gamma);
}
function rendementDiesel(tauxCompression, gamma, rho) {
  gamma = gamma === undefined ? 1.4 : gamma;
  rho = rho === undefined ? 2 : rho;
  nombrePositif('Le taux de compression', tauxCompression);
  if (tauxCompression <= 1) throw new RangeError('Le taux de compression doit dépasser 1.');
  if (!(gamma > 1)) throw new RangeError('Gamma doit dépasser 1.');
  if (!(rho > 1)) throw new RangeError("Le taux d'injection doit dépasser 1.");
  return 1 - (Math.pow(rho, gamma) - 1) /
    (gamma * (rho - 1) * Math.pow(tauxCompression, gamma - 1));
}
/** type : 'carnot' | 'otto' | 'diesel' | 'reel'.
 *  Pour 'reel', taux = rendement réel mesuré en % ; on le compare à Carnot.
 *  Retourne toujours des pourcentages dans les champs *Pourcent. */
function rendement(opts) {
  opts = opts || {};
  if (opts.type === 'carnot') {
    var c = rendementCarnot(opts.tc, opts.tf);
    return { type: 'carnot', rendement: c, rendementPourcent: c * 100 };
  }
  if (opts.type === 'otto' || opts.type === 'diesel') {
    var r = opts.type === 'otto'
      ? rendementOtto(opts.taux, opts.gamma)
      : rendementDiesel(opts.taux, opts.gamma, opts.rho);
    return { type: opts.type, rendement: r, rendementPourcent: r * 100, gamma: opts.gamma || 1.4 };
  }
  if (opts.type === 'reel') {
    var carnot = rendementCarnot(opts.tc, opts.tf);
    nombrePositif('Le rendement réel', opts.taux);
    var reel = opts.taux / 100;
    return { type: 'reel', rendement: reel, rendementPourcent: opts.taux,
      carnotPourcent: carnot * 100, ratioCarnot: reel / carnot };
  }
  throw new RangeError('Type de rendement inconnu : ' + opts.type);
}

/* ---------- Branchement DOM ---------- */
function formater(n, chiffres) {
  if (!isFinite(n)) return '—';
  var a = Math.abs(n);
  if (a !== 0 && (a < 0.001 || a >= 1e7)) {
    return n.toExponential(chiffres === undefined ? 3 : chiffres).replace('.', ',');
  }
  return n.toLocaleString('fr-FR', { maximumSignificantDigits: chiffres || 6 });
}

if (typeof document !== 'undefined') {
  var $ = function (id) { return document.getElementById(id); };
  var valeurNombre = function (id) {
    var el = $(id); return el ? parseFloat(String(el.value).replace(',', '.')) : NaN;
  };
  var afficher = function (id, texte) { var el = $(id); if (el) el.textContent = texte; };

  function calculerFlexion() {
    try {
      var type = $('flex-type').value;
      var r = flexion({ type: type, charge: valeurNombre('flex-charge'),
        longueur: valeurNombre('flex-longueur'),
        b: valeurNombre('flex-b') / 1000, h: valeurNombre('flex-h') / 1000,
        materiau: $('flex-materiau').value });
      afficher('flex-resultat',
        'Flèche maximale : ' + formater(r.flecheMm) + ' mm · ' +
        'Moment maximal : ' + formater(r.momentMax) + ' N·m · ' +
        'Contrainte maximale : ' + formater(r.contrainteMPa) + ' MPa · ' +
        'Moment quadratique I : ' + formater(r.momentQuadratique) + ' m⁴');
    } catch (e) { afficher('flex-resultat', '⚠ ' + e.message); }
  }

  function remplirUnites() {
    var cat = CONVERSIONS[$('conv-categorie').value];
    if (!cat) return;
    ['conv-de', 'conv-vers'].forEach(function (id, i) {
      var sel = $(id), avant = sel.value;
      sel.innerHTML = '';
      Object.keys(cat.unites).forEach(function (u) {
        var o = document.createElement('option'); o.value = u; o.textContent = u;
        sel.appendChild(o);
      });
      sel.value = avant in cat.unites ? avant
        : Object.keys(cat.unites)[i === 0 ? 0 : Math.min(1, Object.keys(cat.unites).length - 1)];
    });
  }
  function calculerConversion() {
    try {
      var v = valeurNombre('conv-valeur'), de = $('conv-de').value, vers = $('conv-vers').value;
      var r = convertir($('conv-categorie').value, v, de, vers);
      afficher('conv-resultat', formater(v) + ' ' + de + ' = ' + formater(r) + ' ' + vers);
    } catch (e) { afficher('conv-resultat', '⚠ ' + e.message); }
  }

  function calculerRendement() {
    try {
      var type = $('rend-type').value;
      var r = rendement({ type: type, tc: valeurNombre('rend-tc'),
        tf: valeurNombre('rend-tf'), taux: valeurNombre('rend-taux') });
      var texte = 'Rendement : ' + formater(r.rendementPourcent, 4) + ' %';
      if (type === 'diesel') texte += ' (γ = 1,4 ; taux d’injection ρ = 2, simplifié)';
      if (type === 'otto') texte += ' (γ = 1,4)';
      if (type === 'reel') {
        texte += ' · Carnot entre ces températures : ' + formater(r.carnotPourcent, 4) +
          ' % · soit ' + formater(r.ratioCarnot * 100, 4) + ' % du maximum théorique';
        if (r.ratioCarnot > 1) texte += ' — impossible : au-dessus de Carnot, vérifie les valeurs.';
      }
      afficher('rend-resultat', texte);
    } catch (e) { afficher('rend-resultat', '⚠ ' + e.message); }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('flex-type') && !$('conv-categorie') && !$('rend-type')) return;
    var actions = { flexion: calculerFlexion, conversion: calculerConversion,
      rendement: calculerRendement };
    document.querySelectorAll('[data-action]').forEach(function (btn) {
      var fn = actions[btn.getAttribute('data-action')];
      if (fn) btn.addEventListener('click', fn);
    });
    if ($('conv-categorie')) {
      remplirUnites();
      $('conv-categorie').addEventListener('change', function () {
        remplirUnites(); calculerConversion();
      });
    }
    /* Recalcul en direct à chaque saisie, en plus des boutons. */
    ['flex-type','flex-charge','flex-longueur','flex-b','flex-h','flex-materiau']
      .forEach(function (id) { if ($(id)) $(id).addEventListener('input', calculerFlexion); });
    ['conv-valeur','conv-de','conv-vers']
      .forEach(function (id) { if ($(id)) $(id).addEventListener('input', calculerConversion); });
    ['rend-type','rend-tc','rend-tf','rend-taux']
      .forEach(function (id) { if ($(id)) $(id).addEventListener('input', calculerRendement); });
    if ($('flex-type')) calculerFlexion();
    if ($('conv-categorie')) calculerConversion();
    if ($('rend-type')) calculerRendement();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MATERIAUX: MATERIAUX, CONVERSIONS: CONVERSIONS,
    flexion: flexion, convertir: convertir, rendement: rendement,
    rendementCarnot: rendementCarnot, rendementOtto: rendementOtto,
    rendementDiesel: rendementDiesel };
}
