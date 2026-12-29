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
  if (rho >= tauxCompression) throw new RangeError(
    "Cycle Diesel impossible : le taux d'injection ρ (" + rho +
    ") doit rester inférieur au taux de compression r (" + tauxCompression + ").");
  /* Domaine logarithmique : à gamma énorme, rho^gamma et r^(gamma-1)
     débordaient tous deux et le quotient valait NaN au lieu de tendre
     vers 0 (rendement vers 1). log(rho^gamma - 1) sans débordement. */
  var x = gamma * Math.log(rho);
  var logTerme;
  if (x > 36) {
    /* Termes en gamma regroupés : gamma·(ln rho - ln r), négatif car
       rho < r, donc jamais d'Infini moins Infini même à gamma = 1e308. */
    logTerme = gamma * (Math.log(rho) - Math.log(tauxCompression)) +
      Math.log(tauxCompression) - Math.log(gamma) - Math.log(rho - 1) +
      Math.log1p(-Math.exp(-x));
  } else {
    logTerme = Math.log(Math.expm1(x)) - Math.log(gamma) -
      Math.log(rho - 1) - (gamma - 1) * Math.log(tauxCompression);
  }
  return 1 - Math.exp(logTerme);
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


/* ---------- Statistiques d'une série ---------- */
/** Découpe un texte collé en nombres. Séparateurs : espace, point-virgule,
 *  tabulation, retour à la ligne. La virgule est le séparateur décimal
 *  (« 1,5 ; 2,5 ») ; une virgule en fin de nombre (« 1, 2, 3 ») est tolérée,
 *  ainsi qu'une liste sans espaces (« 1,2,3 » vaut 1, 2, 3).
 *  Milliers à la française : dans un champ délimité par ; tabulation ou
 *  retour ligne, « 12 345; 6 » vaut 12345 / 6 (collage Excel). Dans une
 *  liste séparée par de simples espaces, la fusion n'a lieu que si le motif
 *  est sans ambiguïté raisonnable : décimale sur le dernier groupe
 *  (« 1 000,5 2 000,5 » vaut 1000,5 / 2000,5) ou groupe commençant par 0
 *  (« 1 000 2 000 » vaut 1000 / 2000, « 000 » seul n'étant pas une valeur).
 *  Espaces fine, insécable et insécable étroite reconnues. Si deux lectures
 *  restent possibles, on refuse avec un message plutôt que deviner :
 *  jamais de résultat silencieusement faux. */
function parseSerie(texte) {
  if (typeof texte !== 'string') throw new RangeError('Série invalide.');
  /* Normaliser les espaces typographiques en espace ordinaire. */
  texte = texte.replace(/[\u00a0\u202f\u2009\u2007\u2002\u2003]/g, ' ');
  var champsForts = /[;\t\n\r]/.test(texte);
  var valeurs = [];
  texte.split(/[;\t\n\r]+/).forEach(function (morceau) {
    morceau = morceau.trim();
    if (!morceau) return;
    /* Champ fort entier au format milliers : une seule valeur. */
    if (champsForts &&
        /^[+-]?\d{1,3}( \d{3})+([.,]\d+)?$/.test(morceau)) {
      valeurs.push(Number(morceau.replace(/ /g, '').replace(',', '.')));
      return;
    }
    var jetons = morceau.split(/ +/).filter(function (j) { return j; })
      .map(function (j) { return j.replace(/,+$/, ''); })
      .filter(function (j) { return j; });
    /* « 1,2,3 » sans espaces : liste à virgules, jamais des milliers. */
    var plats = [];
    jetons.forEach(function (j) {
      if ((j.match(/,/g) || []).length > 1) {
        j.split(',').forEach(function (m) { if (m) plats.push(m); });
      } else plats.push(j);
    });
    jetons = plats;
    function valeurSimple(j) {
      if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)([eE][+-]?\d+)?$/.test(j)) return null;
      /* « 000 » ou « 012 » seuls : groupe de milliers orphelin, pas une valeur. */
      if (/^[+-]?0\d/.test(j)) return null;
      var v = Number(j.replace(',', '.'));
      return isFinite(v) ? v : null;
    }
    /* Nombre au format milliers couvrant jetons[i..j-1], ou null. Fusion
       seulement si décimale finale ou groupe commençant par 0. */
    function valeurMilliers(i, j) {
      if (j - i < 2 || j - i > 7) return null;
      if (!/^[+-]?\d{1,3}$/.test(jetons[i])) return null;
      var decimale = false, zeroInitial = false;
      for (var k = i + 1; k < j; k++) {
        var dernier = k === j - 1;
        if (!(dernier ? /^\d{3}([.,]\d+)?$/ : /^\d{3}$/).test(jetons[k])) return null;
        if (jetons[k].charAt(0) === '0') zeroInitial = true;
        if (dernier && /[.,]/.test(jetons[k])) decimale = true;
      }
      if (!decimale && !zeroInitial) return null;
      var v = Number(jetons.slice(i, j).join('').replace(',', '.'));
      return isFinite(v) ? v : null;
    }
    /* Programmation dynamique : toutes les lectures possibles du champ,
       plafonnées à 2 distinctes. Deux lectures = ambiguïté = refus. */
    var n = jetons.length;
    var lectures = new Array(n + 1);
    lectures[n] = [null]; /* liste vide, en chaîne liée {v, reste} */
    function memeLecture(a, b) {
      while (a && b) { if (a.v !== b.v) return false; a = a.reste; b = b.reste; }
      return !a && !b;
    }
    for (var i = n - 1; i >= 0; i--) {
      var trouvees = [];
      function ajouter(v, suite) {
        if (v === null || !lectures[suite]) return;
        lectures[suite].forEach(function (reste) {
          var cand = { v: v, reste: reste };
          if (!trouvees.some(function (t) { return memeLecture(t, cand); }) &&
              trouvees.length < 2) trouvees.push(cand);
        });
      }
      ajouter(valeurSimple(jetons[i]), i + 1);
      for (var j = i + 2; j <= Math.min(n, i + 7); j++) {
        ajouter(valeurMilliers(i, j), j);
      }
      lectures[i] = trouvees.length ? trouvees : null;
    }
    if (!lectures[0]) {
      throw new RangeError('Valeur illisible dans la série : « ' + morceau + ' »');
    }
    if (lectures[0].length > 1) {
      throw new RangeError('Série ambiguë : « ' + morceau + ' » peut se lire ' +
        'de deux façons. Sépare les valeurs par des points-virgules.');
    }
    for (var noeud = lectures[0][0]; noeud; noeud = noeud.reste) {
      valeurs.push(noeud.v);
    }
  });
  if (!valeurs.length) throw new RangeError('Colle au moins un nombre.');
  return valeurs;
}
/* Quantile par interpolation linéaire (type 7, défaut de NumPy/Excel) :
   position h = (n-1)·p dans la série triée. */
function quantileTriee(triee, p) {
  var h = (triee.length - 1) * p;
  var bas = Math.floor(h), haut = Math.ceil(h);
  return triee[bas] + (triee[haut] - triee[bas]) * (h - bas);
}
/** Statistiques descriptives. variance/ecartType : population (÷ n) ;
 *  varianceEchantillon/ecartTypeEchantillon : ÷ (n-1), null si n < 2. */
function statistiques(valeurs) {
  if (!Array.isArray(valeurs) || !valeurs.length) {
    throw new RangeError('Colle au moins un nombre.');
  }
  valeurs.forEach(function (v) {
    if (typeof v !== 'number' || !isFinite(v)) {
      throw new RangeError('La série ne doit contenir que des nombres finis.');
    }
  });
  var triee = valeurs.slice().sort(function (a, b) { return a - b; });
  var n = triee.length;
  /* Somme compensée (Neumaier) : -1e16 + 1 + 1e16 doit donner 1, pas 0. */
  function sommeCompensee(liste) {
    var s = 0, c = 0;
    liste.forEach(function (v) {
      var t = s + v;
      c += Math.abs(s) >= Math.abs(v) ? (s - t) + v : (v - t) + s;
      s = t;
    });
    return s + c;
  }
  /* Calcul sur valeurs réduites par le max en valeur absolue : à 1e308,
     somme et carrés débordaient alors que moyenne, médiane et écart-type
     restent représentables. Seuls les résultats vraiment hors limites
     (variance, étendue ou somme au-delà du max flottant) valent Infinity. */
  var echelle = Math.max(Math.abs(triee[0]), Math.abs(triee[n - 1])) || 1;
  var reduite = triee.map(function (v) { return v / echelle; });
  var sommeReduite = sommeCompensee(reduite);
  var moyenneReduite = sommeReduite / n;
  var carresReduits = sommeCompensee(reduite.map(function (v) {
    return (v - moyenneReduite) * (v - moyenneReduite);
  }));
  var q1 = quantileTriee(reduite, 0.25) * echelle;
  var q3 = quantileTriee(reduite, 0.75) * echelle;
  return {
    n: n, somme: sommeReduite * echelle, moyenne: moyenneReduite * echelle,
    mediane: quantileTriee(reduite, 0.5) * echelle,
    min: triee[0], max: triee[n - 1],
    etendue: (reduite[n - 1] - reduite[0]) * echelle,
    q1: q1, q3: q3, ecartInterquartile: q3 - q1,
    variance: carresReduits / n * echelle * echelle,
    ecartType: Math.sqrt(carresReduits / n) * echelle,
    varianceEchantillon: n > 1 ? carresReduits / (n - 1) * echelle * echelle : null,
    ecartTypeEchantillon: n > 1 ? Math.sqrt(carresReduits / (n - 1)) * echelle : null
  };
}

/* ---------- Équation du second degré ---------- */
/** a·x² + b·x + c = 0, a ≠ 0. Racines {re, im} triées (réelles croissantes,
 *  complexes : partie imaginaire positive d'abord). Forme canonique
 *  a(x-alpha)² + beta ; extremum en (alpha, beta). */
function secondDegre(a, b, c) {
  [a, b, c].forEach(function (v) {
    if (typeof v !== 'number' || !isFinite(v)) {
      throw new RangeError('a, b et c doivent être des nombres finis.');
    }
  });
  if (a === 0) {
    throw new RangeError('a doit être non nul (sinon ce n’est plus du second degré).');
  }
  /* Tout est calculé sur coefficients normalisés : à 1e308, b² débordait
     et donnait racines fausses et beta infini. Tolérance de classification
     de l'ordre de l'erreur flottante (quelques epsilon), pas plus :
     0,1x²+0,6x+0,9 a Δ normalisé ≈ -6e-17, c'est une racine double ;
     x²+2x+(1+1e-13) a Δ = -4e-13, ce sont de vraies complexes. */
  var echelle = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  var an = a / echelle, bn = b / echelle, cn = c / echelle;
  if (an === 0) {
    throw new RangeError('Coefficients trop disparates pour être calculés ' +
      'de façon fiable : divise a, b et c par un même facteur.');
  }
  var deltaN = bn * bn - 4 * an * cn;
  var tolDelta = 8 * Number.EPSILON * (bn * bn + Math.abs(4 * an * cn));
  var alpha = -bn / (2 * an);
  var beta = echelle * (cn - bn * bn / (4 * an));   /* = -delta / (4a) */
  if (alpha === 0) alpha = 0;                /* jamais de -0 affiché */
  if (beta === 0) beta = 0;
  var racines, nature, signe;
  var sens = a > 0 ? 'positif' : 'négatif';
  if (deltaN > tolDelta) {
    /* Forme stable : évite la perte de précision quand |b| ≈ racine(delta). */
    var q = -0.5 * (bn + (bn >= 0 ? 1 : -1) * Math.sqrt(deltaN));
    var r1 = q / an, r2 = q !== 0 ? cn / q : 0;
    racines = [{ re: Math.min(r1, r2), im: 0 }, { re: Math.max(r1, r2), im: 0 }];
    nature = 'deux-racines-reelles';
    signe = 'Signe de a (' + sens + ') à l’extérieur des racines, signe contraire entre les racines.';
  } else if (deltaN >= -tolDelta) {
    racines = [{ re: alpha, im: 0 }];
    nature = 'racine-double';
    signe = 'Toujours du signe de a (' + sens + '), nul en la racine double.';
  } else {
    var im = Math.sqrt(-deltaN) / (2 * Math.abs(an));
    racines = [{ re: alpha, im: im }, { re: alpha, im: -im }];
    nature = 'complexes-conjuguees';
    signe = 'Toujours du signe de a (' + sens + '), jamais nul.';
  }
  return {
    a: a, b: b, c: c,
    /* Δ vrai = deltaN · échelle², Infinity seulement s'il dépasse le
       max flottant (affiché « — », jamais un nombre faux). */
    discriminant: deltaN * echelle * echelle,
    nature: nature, racines: racines,
    alpha: alpha, beta: beta,
    extremum: { x: alpha, y: beta, nature: a > 0 ? 'minimum' : 'maximum' },
    sommeRacines: -bn / an, produitRacines: cn / an, signe: signe
  };
}

/* ---------- Torseurs ---------- */
function vecteur3(nom, v) {
  if (!Array.isArray(v) || v.length !== 3 ||
      v.some(function (x) { return typeof x !== 'number' || !isFinite(x); })) {
    throw new RangeError(nom + ' doit être un vecteur de 3 nombres finis.');
  }
  return v;
}
function produitVectoriel(u, v) {
  return [u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0]];
}
/* Math.hypot met à l'échelle en interne : la norme par carrés débordait
   à 1e160 (classé « nul ») et sous-débordait vers 1e-162. */
function norme(v) { return Math.hypot(v[0], v[1], v[2]); }
/** Transport du moment : M_B = M_A + (A - B) ∧ R.
 *  Attention au sens : c'est (A - B), pas (B - A). */
function transporterMoment(momentA, pointA, pointB, resultante) {
  vecteur3('Le moment', momentA); vecteur3('Le point A', pointA);
  vecteur3('Le point B', pointB); vecteur3('La résultante', resultante);
  var ba = [pointA[0] - pointB[0], pointA[1] - pointB[1], pointA[2] - pointB[2]];
  var t = produitVectoriel(ba, resultante);
  return [momentA[0] + t[0], momentA[1] + t[1], momentA[2] + t[2]];
}
/** forces : [{point:[x,y,z] (m), force:[Fx,Fy,Fz] (N)}].
 *  point : point de réduction O (défaut origine) ; pointTransport : B
 *  optionnel, le moment y est aussi calculé. invariant = R · M_O,
 *  identique en tout point. type : 'nul' | 'couple' (R = 0, M ≠ 0) |
 *  'glisseur' (R ≠ 0 et invariant nul) | 'quelconque'. */
function torseur(forces, point, pointTransport) {
  if (!Array.isArray(forces) || !forces.length) {
    throw new RangeError('Donne au moins une force.');
  }
  var O = point === undefined ? [0, 0, 0] : vecteur3('Le point de réduction', point);
  var R = [0, 0, 0], M = [0, 0, 0], echelleF = 0, echelleM = 0;
  forces.forEach(function (f, i) {
    if (!f) throw new RangeError('Force n°' + (i + 1) + ' invalide.');
    var P = vecteur3('Le point d’application n°' + (i + 1), f.point);
    var F = vecteur3('La force n°' + (i + 1), f.force);
    R = [R[0] + F[0], R[1] + F[1], R[2] + F[2]];
    var m = produitVectoriel([P[0] - O[0], P[1] - O[1], P[2] - O[2]], F);
    /* Échelle = plus grande norme en jeu (une somme déborderait à 1e308). */
    echelleF = Math.max(echelleF, norme(F));
    echelleM = Math.max(echelleM, norme(m));
    M = [M[0] + m[0], M[1] + m[1], M[2] + m[2]];
  });
  var nR = norme(R), nM = norme(M);
  /* Invariant via vecteurs unitaires : R·M direct déborde aux extrêmes.
     Infinity seulement si la vraie valeur dépasse le max flottant. */
  var cosInvariant = (nR > 0 && nM > 0)
    ? (R[0] / nR) * (M[0] / nM) + (R[1] / nR) * (M[1] / nM) +
      (R[2] / nR) * (M[2] / nM)
    : 0;
  var invariant = cosInvariant * nR * nM;
  /* Seuils relatifs aux normes en jeu : de petites forces ne doivent pas
     être classées glisseur par un seuil absolu. */
  var rNul = nR <= 1e-12 * echelleF, mNul = nM <= 1e-12 * echelleM;
  var type = rNul && mNul ? 'nul'
    : rNul ? 'couple'
    : Math.abs(cosInvariant) <= 1e-9 ? 'glisseur' : 'quelconque';
  var res = { resultante: R, normeResultante: nR, moment: M,
    normeMoment: nM, point: O, invariant: invariant, type: type };
  if (pointTransport !== undefined) {
    res.pointTransport = vecteur3('Le point de transport', pointTransport);
    res.momentTransporte = transporterMoment(M, O, pointTransport, R);
  }
  return res;
}
/** Une force par ligne : « x y z Fx Fy Fz » (m et N), séparateurs libres. */
function parseForces(texte) {
  if (typeof texte !== 'string') throw new RangeError('Forces invalides.');
  var forces = [];
  texte.split(/\n+/).forEach(function (ligne) {
    ligne = ligne.trim();
    if (!ligne) return;
    var nombres = ligne.split(/[\s;]+/).filter(Boolean).map(function (m) {
      var v = Number(m.replace(',', '.'));
      if (!isFinite(v)) throw new RangeError('Valeur illisible : « ' + m + ' »');
      return v;
    });
    if (nombres.length !== 6) {
      throw new RangeError('Chaque ligne doit contenir 6 nombres : x y z Fx Fy Fz.');
    }
    forces.push({ point: nombres.slice(0, 3), force: nombres.slice(3) });
  });
  if (!forces.length) throw new RangeError('Donne au moins une force.');
  return forces;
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


  function vecteurLisible(v) {
    return '(' + v.map(function (x) { return formater(x); }).join(' ; ') + ')';
  }
  function calculerStatistiques() {
    try {
      var r = statistiques(parseSerie($('stats-serie').value));
      var texte = 'n = ' + r.n + ' · Moyenne : ' + formater(r.moyenne) +
        ' · Médiane : ' + formater(r.mediane) +
        ' · Min : ' + formater(r.min) + ' · Max : ' + formater(r.max) +
        ' · Étendue : ' + formater(r.etendue) +
        ' · Q1 : ' + formater(r.q1) + ' · Q3 : ' + formater(r.q3) +
        ' · Écart interquartile : ' + formater(r.ecartInterquartile) +
        ' · Variance (population) : ' + formater(r.variance) +
        ' · Écart-type (population) : ' + formater(r.ecartType);
      if (r.varianceEchantillon !== null) {
        texte += ' · Variance (échantillon, n−1) : ' + formater(r.varianceEchantillon) +
          ' · Écart-type (échantillon) : ' + formater(r.ecartTypeEchantillon);
      }
      afficher('stats-resultat', texte);
    } catch (e) { afficher('stats-resultat', '⚠ ' + e.message); }
  }

  function calculerSecondDegre() {
    try {
      var r = secondDegre(valeurNombre('quad-a'), valeurNombre('quad-b'),
        valeurNombre('quad-c'));
      var racines = r.racines.map(function (z) {
        return z.im === 0 ? formater(z.re)
          : formater(z.re) + (z.im > 0 ? ' + ' : ' − ') +
            formater(Math.abs(z.im)) + 'i';
      }).join(' et ');
      var libelle = r.nature === 'racine-double' ? 'Racine double : '
        : r.nature === 'complexes-conjuguees' ? 'Racines complexes conjuguées : '
        : 'Racines réelles : ';
      afficher('quad-resultat',
        'Δ = ' + formater(r.discriminant) + ' · ' + libelle + racines +
        ' · Forme canonique : ' + formater(r.a) + '(x − (' + formater(r.alpha) +
        '))² + (' + formater(r.beta) + ')' +
        ' · ' + (r.extremum.nature === 'minimum' ? 'Minimum' : 'Maximum') +
        ' en (' + formater(r.alpha) + ' ; ' + formater(r.beta) + ')' +
        ' · ' + r.signe);
    } catch (e) { afficher('quad-resultat', '⚠ ' + e.message); }
  }

  function calculerTorseur() {
    try {
      var point = function (prefixe) {
        return [valeurNombre(prefixe + '-x'), valeurNombre(prefixe + '-y'),
          valeurNombre(prefixe + '-z')];
      };
      var r = torseur(parseForces($('tors-forces').value),
        point('tors-o'), point('tors-b'));
      var types = { nul: 'torseur nul', couple: 'couple pur (moment identique en tout point)',
        glisseur: 'glisseur (invariant nul)', quelconque: 'torseur quelconque' };
      afficher('tors-resultat',
        'Résultante R = ' + vecteurLisible(r.resultante) + ' N (norme ' +
        formater(r.normeResultante) + ' N) · Moment en O : M_O = ' +
        vecteurLisible(r.moment) + ' N·m (norme ' + formater(r.normeMoment) +
        ' N·m) · Moment transporté en B : M_B = ' +
        vecteurLisible(r.momentTransporte) + ' N·m · Invariant R·M = ' +
        formater(r.invariant) + ' · ' + types[r.type] + '.');
    } catch (e) { afficher('tors-resultat', '⚠ ' + e.message); }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('flex-type') && !$('conv-categorie') && !$('rend-type') &&
        !$('stats-serie') && !$('quad-a') && !$('tors-forces')) return;
    var actions = { flexion: calculerFlexion, conversion: calculerConversion,
      rendement: calculerRendement, statistiques: calculerStatistiques,
      'second-degre': calculerSecondDegre, torseur: calculerTorseur };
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
    if ($('stats-serie')) $('stats-serie').addEventListener('input', calculerStatistiques);
    ['quad-a','quad-b','quad-c']
      .forEach(function (id) { if ($(id)) $(id).addEventListener('input', calculerSecondDegre); });
    ['tors-forces','tors-o-x','tors-o-y','tors-o-z','tors-b-x','tors-b-y','tors-b-z']
      .forEach(function (id) { if ($(id)) $(id).addEventListener('input', calculerTorseur); });
    if ($('flex-type')) calculerFlexion();
    if ($('stats-serie')) calculerStatistiques();
    if ($('quad-a')) calculerSecondDegre();
    if ($('tors-forces')) calculerTorseur();
    if ($('conv-categorie')) calculerConversion();
    if ($('rend-type')) calculerRendement();
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MATERIAUX: MATERIAUX, CONVERSIONS: CONVERSIONS,
    flexion: flexion, convertir: convertir, rendement: rendement,
    rendementCarnot: rendementCarnot, rendementOtto: rendementOtto,
    rendementDiesel: rendementDiesel, parseSerie: parseSerie,
    statistiques: statistiques, secondDegre: secondDegre,
    torseur: torseur, transporterMoment: transporterMoment,
    parseForces: parseForces };
}
