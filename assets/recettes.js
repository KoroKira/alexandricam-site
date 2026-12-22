'use strict';
/* AlexandrIcam — recettes étudiantes + liste de courses cumulable.
   Les données sont embarquées (copie identique de recettes-data.json)
   pour fonctionner en file:// ; en http(s), on tente fetch du JSON et
   on garde la copie embarquée, avec message, si le chargement échoue. */

var RECETTES = [
  {
    "etapes": [
      "Cuire les pâtes dans l’eau salée selon le paquet, garder une louche d’eau de cuisson.",
      "Faire revenir l’ail émincé dans l’huile 1 min sans le colorer, ajouter les tomates, saler, mijoter 8 min.",
      "Mélanger pâtes et sauce avec un peu d’eau de cuisson, servir avec le parmesan."
    ],
    "id": "pates-tomate-ail",
    "ingredients": [
      {
        "nom": "Pâtes",
        "prix": 0.18,
        "quantite": 100,
        "unite": "g"
      },
      {
        "nom": "Tomates concassées",
        "prix": 0.45,
        "quantite": 150,
        "unite": "g"
      },
      {
        "nom": "Ail",
        "prix": 0.08,
        "quantite": 1,
        "unite": "gousse"
      },
      {
        "nom": "Huile d’olive",
        "prix": 0.1,
        "quantite": 1,
        "unite": "c. à soupe"
      },
      {
        "nom": "Parmesan râpé",
        "prix": 0.25,
        "quantite": 10,
        "unite": "g"
      }
    ],
    "nom": "Pâtes sauce tomate à l’ail",
    "prixParPortion": 1.06,
    "tempsMinutes": 15
  },
  {
    "etapes": [
      "Cuire le riz, l’égoutter et le laisser tiédir (idéalement cuit la veille).",
      "Brouiller l’œuf à la poêle, réserver ; faire revenir oignon, petits pois et jambon en dés 4 min.",
      "Ajouter riz et œuf, verser la sauce soja, sauter 2 min à feu vif."
    ],
    "id": "riz-cantonais",
    "ingredients": [
      {
        "nom": "Riz",
        "prix": 0.16,
        "quantite": 80,
        "unite": "g"
      },
      {
        "nom": "Œuf",
        "prix": 0.25,
        "quantite": 1,
        "unite": "pièce"
      },
      {
        "nom": "Petits pois surgelés",
        "prix": 0.18,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Jambon",
        "prix": 0.6,
        "quantite": 40,
        "unite": "g"
      },
      {
        "nom": "Sauce soja",
        "prix": 0.07,
        "quantite": 1,
        "unite": "c. à soupe"
      },
      {
        "nom": "Oignon",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      }
    ],
    "nom": "Riz cantonais express",
    "prixParPortion": 1.41,
    "tempsMinutes": 20
  },
  {
    "etapes": [
      "Couper les pommes de terre en petits dés, les cuire à la poêle dans le beurre 15 min avec l’oignon.",
      "Battre œufs, lait, sel et poivre ; verser sur les pommes de terre.",
      "Cuire à feu doux 5 min, l’omelette doit rester légèrement baveuse."
    ],
    "id": "omelette-pommes-de-terre",
    "ingredients": [
      {
        "nom": "Œuf",
        "prix": 0.5,
        "quantite": 2,
        "unite": "pièce"
      },
      {
        "nom": "Pommes de terre",
        "prix": 0.3,
        "quantite": 200,
        "unite": "g"
      },
      {
        "nom": "Oignon",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Lait",
        "prix": 0.03,
        "quantite": 3,
        "unite": "cl"
      },
      {
        "nom": "Beurre",
        "prix": 0.08,
        "quantite": 10,
        "unite": "g"
      }
    ],
    "nom": "Omelette aux pommes de terre",
    "prixParPortion": 1.06,
    "tempsMinutes": 25
  },
  {
    "etapes": [
      "Faire revenir l’oignon émincé, ajouter le curry 30 s.",
      "Ajouter lentilles, lait de coco et 200 ml d’eau ; mijoter 15 min en remuant.",
      "Saler, servir sur le riz cuit à part."
    ],
    "id": "dahl-lentilles-corail",
    "ingredients": [
      {
        "nom": "Lentilles corail",
        "prix": 0.24,
        "quantite": 80,
        "unite": "g"
      },
      {
        "nom": "Lait de coco",
        "prix": 0.4,
        "quantite": 100,
        "unite": "ml"
      },
      {
        "nom": "Oignon",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Curry en poudre",
        "prix": 0.05,
        "quantite": 1,
        "unite": "c. à café"
      },
      {
        "nom": "Riz",
        "prix": 0.12,
        "quantite": 60,
        "unite": "g"
      }
    ],
    "nom": "Dahl de lentilles corail",
    "prixParPortion": 0.96,
    "tempsMinutes": 25
  },
  {
    "etapes": [
      "Faire revenir l’oignon, ajouter les épices puis les tomates, mijoter 10 min.",
      "Ajouter haricots et maïs égouttés, poursuivre 10 min.",
      "Servir sur le riz, ajuster sel et piment."
    ],
    "id": "chili-sin-carne",
    "ingredients": [
      {
        "nom": "Haricots rouges en conserve",
        "prix": 0.45,
        "quantite": 150,
        "unite": "g"
      },
      {
        "nom": "Tomates concassées",
        "prix": 0.45,
        "quantite": 150,
        "unite": "g"
      },
      {
        "nom": "Maïs en conserve",
        "prix": 0.2,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Oignon",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Riz",
        "prix": 0.12,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Épices chili",
        "prix": 0.05,
        "quantite": 1,
        "unite": "c. à café"
      }
    ],
    "nom": "Chili sin carne",
    "prixParPortion": 1.42,
    "tempsMinutes": 30
  },
  {
    "etapes": [
      "Préchauffer le four à 200 °C, cuire les pâtes 2 min de moins que le paquet.",
      "Mélanger pâtes, thon émietté, crème et lait ; saler, poivrer.",
      "Verser en plat, couvrir de gruyère, gratiner 15 min."
    ],
    "id": "gratin-pates-thon",
    "ingredients": [
      {
        "nom": "Pâtes",
        "prix": 0.18,
        "quantite": 100,
        "unite": "g"
      },
      {
        "nom": "Thon en conserve",
        "prix": 0.85,
        "quantite": 70,
        "unite": "g"
      },
      {
        "nom": "Crème fraîche",
        "prix": 0.2,
        "quantite": 50,
        "unite": "ml"
      },
      {
        "nom": "Gruyère râpé",
        "prix": 0.36,
        "quantite": 30,
        "unite": "g"
      },
      {
        "nom": "Lait",
        "prix": 0.05,
        "quantite": 5,
        "unite": "cl"
      }
    ],
    "nom": "Gratin de pâtes au thon",
    "prixParPortion": 1.64,
    "tempsMinutes": 35
  },
  {
    "etapes": [
      "Faire chauffer le curry 30 s dans un filet d’huile.",
      "Ajouter tomates, lait de coco et pois chiches égouttés ; mijoter 15 min.",
      "Saler, servir sur le riz."
    ],
    "id": "curry-pois-chiches",
    "ingredients": [
      {
        "nom": "Pois chiches en conserve",
        "prix": 0.4,
        "quantite": 150,
        "unite": "g"
      },
      {
        "nom": "Lait de coco",
        "prix": 0.4,
        "quantite": 100,
        "unite": "ml"
      },
      {
        "nom": "Tomates concassées",
        "prix": 0.3,
        "quantite": 100,
        "unite": "g"
      },
      {
        "nom": "Riz",
        "prix": 0.12,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Curry en poudre",
        "prix": 0.05,
        "quantite": 1,
        "unite": "c. à café"
      }
    ],
    "nom": "Curry de pois chiches",
    "prixParPortion": 1.27,
    "tempsMinutes": 25
  },
  {
    "etapes": [
      "Cuire les nouilles selon le paquet, égoutter.",
      "Sauter carotte et courgette en bâtonnets 5 min à feu vif, pousser sur le côté et brouiller l’œuf.",
      "Ajouter nouilles, sauce soja et huile de sésame, mélanger 1 min."
    ],
    "id": "wok-nouilles-legumes",
    "ingredients": [
      {
        "nom": "Nouilles asiatiques",
        "prix": 0.27,
        "quantite": 90,
        "unite": "g"
      },
      {
        "nom": "Carotte",
        "prix": 0.2,
        "quantite": 1,
        "unite": "pièce"
      },
      {
        "nom": "Courgette",
        "prix": 0.35,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Sauce soja",
        "prix": 0.07,
        "quantite": 1,
        "unite": "c. à soupe"
      },
      {
        "nom": "Œuf",
        "prix": 0.25,
        "quantite": 1,
        "unite": "pièce"
      },
      {
        "nom": "Huile de sésame",
        "prix": 0.06,
        "quantite": 1,
        "unite": "c. à café"
      }
    ],
    "nom": "Wok de nouilles aux légumes",
    "prixParPortion": 1.2,
    "tempsMinutes": 20
  },
  {
    "etapes": [
      "Faire revenir l’oignon émincé 3 min, ajouter le curry 30 s.",
      "Ajouter courge en dés, lentilles et 400 ml d’eau ; mijoter 18 min.",
      "Verser le lait de coco, mixer ou écraser à la fourchette, saler."
    ],
    "id": "soupe-courge-lentilles",
    "ingredients": [
      {
        "nom": "Courge",
        "prix": 0.4,
        "quantite": 200,
        "unite": "g"
      },
      {
        "nom": "Lentilles corail",
        "prix": 0.15,
        "quantite": 50,
        "unite": "g"
      },
      {
        "nom": "Oignon",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Lait de coco",
        "prix": 0.2,
        "quantite": 50,
        "unite": "ml"
      },
      {
        "nom": "Curry en poudre",
        "prix": 0.05,
        "quantite": 1,
        "unite": "c. à café"
      }
    ],
    "nom": "Soupe de courge et lentilles corail",
    "prixParPortion": 0.95,
    "tempsMinutes": 25
  },
  {
    "etapes": [
      "Faire revenir oignon et poivron émincés 5 min.",
      "Ajouter tomates et paprika, mijoter 8 min, saler.",
      "Creuser deux puits, casser les œufs dedans, couvrir 4 min : le blanc doit être pris, le jaune coulant."
    ],
    "id": "shakshuka-express",
    "ingredients": [
      {
        "nom": "Tomates concassées",
        "prix": 0.45,
        "quantite": 150,
        "unite": "g"
      },
      {
        "nom": "Œuf",
        "prix": 0.5,
        "quantite": 2,
        "unite": "pièce"
      },
      {
        "nom": "Poivron",
        "prix": 0.4,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Oignon",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Paprika",
        "prix": 0.05,
        "quantite": 1,
        "unite": "c. à café"
      }
    ],
    "nom": "Shakshuka express",
    "prixParPortion": 1.55,
    "tempsMinutes": 20
  },
  {
    "etapes": [
      "Cuire les pâtes, garder une louche d’eau de cuisson.",
      "Dorer les lardons à sec 5 min ; battre l’œuf avec crème et parmesan.",
      "Hors du feu, mélanger pâtes, lardons et sauce avec un peu d’eau de cuisson. Ne pas recuire, sinon l’œuf brouille."
    ],
    "id": "pates-carbonara-etudiantes",
    "ingredients": [
      {
        "nom": "Pâtes",
        "prix": 0.18,
        "quantite": 100,
        "unite": "g"
      },
      {
        "nom": "Lardons",
        "prix": 0.75,
        "quantite": 75,
        "unite": "g"
      },
      {
        "nom": "Œuf",
        "prix": 0.25,
        "quantite": 1,
        "unite": "pièce"
      },
      {
        "nom": "Crème fraîche",
        "prix": 0.2,
        "quantite": 50,
        "unite": "ml"
      },
      {
        "nom": "Parmesan râpé",
        "prix": 0.25,
        "quantite": 10,
        "unite": "g"
      }
    ],
    "nom": "Pâtes carbonara étudiantes",
    "prixParPortion": 1.63,
    "tempsMinutes": 15
  },
  {
    "etapes": [
      "Cuire le riz ; émincer le poulet, le sauter 8 min avec les épices jusqu’à cœur cuit.",
      "Réchauffer haricots et maïs égouttés 3 min.",
      "Dresser riz, poulet, haricots et maïs en zones, finir par le yaourt en sauce."
    ],
    "id": "burrito-bowl-poulet",
    "ingredients": [
      {
        "nom": "Riz",
        "prix": 0.12,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Blanc de poulet",
        "prix": 1.1,
        "quantite": 100,
        "unite": "g"
      },
      {
        "nom": "Haricots rouges en conserve",
        "prix": 0.3,
        "quantite": 100,
        "unite": "g"
      },
      {
        "nom": "Maïs en conserve",
        "prix": 0.2,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Yaourt nature",
        "prix": 0.3,
        "quantite": 1,
        "unite": "pot"
      },
      {
        "nom": "Épices chili",
        "prix": 0.05,
        "quantite": 1,
        "unite": "c. à café"
      }
    ],
    "nom": "Burrito bowl au poulet",
    "prixParPortion": 2.07,
    "tempsMinutes": 30
  },
  {
    "etapes": [
      "Préchauffer le four à 180 °C ; râper la courgette et l’essorer dans un torchon.",
      "Battre œufs, lait et farine, saler, poivrer ; ajouter courgette et chèvre émietté.",
      "Verser en moule huilé, cuire 25 min jusqu’à surface dorée et centre pris."
    ],
    "id": "quiche-sans-pate-courgette-chevre",
    "ingredients": [
      {
        "nom": "Œuf",
        "prix": 0.5,
        "quantite": 2,
        "unite": "pièce"
      },
      {
        "nom": "Lait",
        "prix": 0.1,
        "quantite": 10,
        "unite": "cl"
      },
      {
        "nom": "Courgette",
        "prix": 0.35,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Chèvre frais",
        "prix": 0.7,
        "quantite": 50,
        "unite": "g"
      },
      {
        "nom": "Farine",
        "prix": 0.03,
        "quantite": 30,
        "unite": "g"
      }
    ],
    "nom": "Quiche sans pâte courgette-chèvre",
    "prixParPortion": 1.68,
    "tempsMinutes": 35
  },
  {
    "etapes": [
      "Égoutter et rincer les pois chiches.",
      "Couper concombre en dés, émincer finement l’oignon rouge.",
      "Mélanger avec feta émiettée et huile d’olive, saler légèrement (la feta sale déjà)."
    ],
    "id": "salade-pois-chiches-feta",
    "ingredients": [
      {
        "nom": "Pois chiches en conserve",
        "prix": 0.4,
        "quantite": 150,
        "unite": "g"
      },
      {
        "nom": "Concombre",
        "prix": 0.35,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Feta",
        "prix": 0.6,
        "quantite": 40,
        "unite": "g"
      },
      {
        "nom": "Oignon rouge",
        "prix": 0.15,
        "quantite": 0.5,
        "unite": "pièce"
      },
      {
        "nom": "Huile d’olive",
        "prix": 0.1,
        "quantite": 1,
        "unite": "c. à soupe"
      }
    ],
    "nom": "Salade de pois chiches, feta et concombre",
    "prixParPortion": 1.6,
    "tempsMinutes": 10
  },
  {
    "etapes": [
      "Chauffer lait et flocons d’avoine 4 min en remuant, jusqu’à consistance crémeuse.",
      "Écraser la moitié de la banane dans le porridge chaud.",
      "Servir avec le reste de banane en rondelles et le beurre de cacahuète."
    ],
    "id": "porridge-banane-cacahuete",
    "ingredients": [
      {
        "nom": "Flocons d’avoine",
        "prix": 0.12,
        "quantite": 60,
        "unite": "g"
      },
      {
        "nom": "Lait",
        "prix": 0.2,
        "quantite": 20,
        "unite": "cl"
      },
      {
        "nom": "Banane",
        "prix": 0.35,
        "quantite": 1,
        "unite": "pièce"
      },
      {
        "nom": "Beurre de cacahuète",
        "prix": 0.15,
        "quantite": 1,
        "unite": "c. à soupe"
      }
    ],
    "nom": "Porridge banane et beurre de cacahuète",
    "prixParPortion": 0.82,
    "tempsMinutes": 10
  },
  {
    "etapes": [
      "Faire fondre chocolat et beurre 40 s au micro-ondes, mélanger.",
      "Ajouter œuf, lait, sucre puis farine ; verser dans un mug.",
      "Cuire 1 min 30 à 800 W : le centre doit rester légèrement fondant. Laisser tiédir 2 min."
    ],
    "id": "mug-cake-chocolat",
    "ingredients": [
      {
        "nom": "Farine",
        "prix": 0.04,
        "quantite": 40,
        "unite": "g"
      },
      {
        "nom": "Sucre",
        "prix": 0.03,
        "quantite": 25,
        "unite": "g"
      },
      {
        "nom": "Chocolat noir",
        "prix": 0.45,
        "quantite": 30,
        "unite": "g"
      },
      {
        "nom": "Œuf",
        "prix": 0.25,
        "quantite": 1,
        "unite": "pièce"
      },
      {
        "nom": "Lait",
        "prix": 0.03,
        "quantite": 3,
        "unite": "cl"
      },
      {
        "nom": "Beurre",
        "prix": 0.08,
        "quantite": 10,
        "unite": "g"
      }
    ],
    "nom": "Mug cake au chocolat",
    "prixParPortion": 0.88,
    "tempsMinutes": 10
  }
];

/* ---------- Logique pure (testable sous Node) ---------- */
/** Panier : tableau d'articles {nom, quantite, unite, prix, coche}.
 *  Ajoute une recette × portions en cumulant les ingrédients de même
 *  nom + unité. Retourne le panier (muté). */
function ajouterAuPanier(panier, recette, portions) {
  if (!recette || !Array.isArray(recette.ingredients)) {
    throw new RangeError('Recette invalide.');
  }
  if (!(portions > 0) || !isFinite(portions)) {
    throw new RangeError('Le nombre de portions doit être positif.');
  }
  recette.ingredients.forEach(function (ing) {
    var existant = null;
    for (var i = 0; i < panier.length; i++) {
      if (panier[i].nom === ing.nom && panier[i].unite === ing.unite) {
        existant = panier[i]; break;
      }
    }
    if (existant) {
      existant.coche = false; /* quantité augmentée : à racheter, décoché */
      existant.quantite += ing.quantite * portions;
      existant.prix += ing.prix * portions;
    } else {
      panier.push({ nom: ing.nom, quantite: ing.quantite * portions,
        unite: ing.unite, prix: ing.prix * portions, coche: false });
    }
  });
  return panier;
}
function totalPanier(panier) {
  return panier.reduce(function (s, a) { return s + a.prix; }, 0);
}
function prixRecette(recette) {
  return recette.ingredients.reduce(function (s, i) { return s + i.prix; }, 0);
}

/* ---------- Branchement DOM ---------- */
function euros(n) {
  return n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
}
function quantiteLisible(q) {
  return (Math.round(q * 100) / 100).toLocaleString('fr-FR',
    { maximumFractionDigits: 2 });
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    var elListe = document.getElementById('recettes-liste');
    if (!elListe) return;
    var elCourses = document.getElementById('courses-liste');
    var elTotal = document.getElementById('courses-total');
    var btnVider = document.getElementById('courses-vider');
    var panier = [];
    var recettes = RECETTES;

    function dessinerCourses() {
      if (!elCourses) return;
      elCourses.innerHTML = '';
      if (!panier.length) {
        var vide = document.createElement('li');
        vide.textContent = 'Liste vide : ajoute une recette ci-dessus.';
        elCourses.appendChild(vide);
      }
      panier.forEach(function (article, index) {
        var li = document.createElement('li');
        var label = document.createElement('label');
        var case_ = document.createElement('input');
        case_.type = 'checkbox'; case_.checked = article.coche;
        case_.addEventListener('change', function () {
          article.coche = case_.checked; dessinerCourses();
        });
        var texte = document.createElement('span');
        texte.textContent = ' ' + article.nom + ' — ' +
          quantiteLisible(article.quantite) + ' ' + article.unite +
          ' (' + euros(article.prix) + ')';
        if (article.coche) texte.className = 'courses-coche';
        label.appendChild(case_); label.appendChild(texte);
        var retirer = document.createElement('button');
        retirer.type = 'button'; retirer.textContent = 'Retirer';
        retirer.setAttribute('aria-label', 'Retirer ' + article.nom + ' de la liste');
        retirer.addEventListener('click', function () {
          panier.splice(index, 1); dessinerCourses();
        });
        li.appendChild(label); li.appendChild(document.createTextNode(' '));
        li.appendChild(retirer);
        elCourses.appendChild(li);
      });
      if (elTotal) elTotal.textContent =
        'Total estimé : ' + euros(totalPanier(panier));
    }

    function dessinerRecettes(message) {
      elListe.innerHTML = '';
      if (message) {
        var note = document.createElement('p');
        note.className = 'resultat'; note.textContent = message;
        elListe.appendChild(note);
      }
      recettes.forEach(function (recette) {
        var article = document.createElement('article');
        article.className = 'outil';
        var titre = document.createElement('h3');
        titre.textContent = recette.nom;
        article.appendChild(titre);
        var meta = document.createElement('p');
        meta.textContent = euros(recette.prixParPortion) + ' par portion · ' +
          recette.tempsMinutes + ' min · pour 1 personne';
        article.appendChild(meta);
        var ul = document.createElement('ul');
        recette.ingredients.forEach(function (ing) {
          var li = document.createElement('li');
          li.textContent = ing.nom + ' : ' + quantiteLisible(ing.quantite) +
            ' ' + ing.unite + ' (' + euros(ing.prix) + ')';
          ul.appendChild(li);
        });
        article.appendChild(ul);
        var ol = document.createElement('ol');
        recette.etapes.forEach(function (etape) {
          var li = document.createElement('li');
          li.textContent = etape; ol.appendChild(li);
        });
        article.appendChild(ol);
        var champ = document.createElement('div');
        champ.className = 'champ';
        var label = document.createElement('label');
        label.textContent = 'Portions ';
        var input = document.createElement('input');
        input.type = 'number'; input.min = '1'; input.max = '50'; input.step = '1'; input.value = '1';
        input.setAttribute('aria-label', 'Portions pour ' + recette.nom);
        label.appendChild(input); champ.appendChild(label);
        article.appendChild(champ);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Ajouter à la liste de courses';
        btn.addEventListener('click', function () {
          var portions = parseInt(input.value, 10);
          if (!(portions > 0)) portions = 1;
          if (portions > 50) portions = 50;
          input.value = String(portions);
          ajouterAuPanier(panier, recette, portions);
          dessinerCourses();
        });
        article.appendChild(btn);
        elListe.appendChild(article);
      });
    }

    if (btnVider) btnVider.addEventListener('click', function () {
      panier = []; dessinerCourses();
    });

    dessinerRecettes();
    dessinerCourses();

    /* En http(s) : source documentaire recettes-data.json si accessible.
       En file:// ou en cas d'échec : copie embarquée + message. */
    if (typeof fetch === 'function' &&
        typeof location !== 'undefined' && /^https?:$/.test(location.protocol)) {
      fetch('recettes-data.json')
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (data) {
          if (Array.isArray(data) && data.length) {
            recettes = data; dessinerRecettes();
          }
        })
        .catch(function () {
          dessinerRecettes('Recettes chargées depuis la copie embarquée ' +
            '(recettes-data.json inaccessible).');
        });
    }
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RECETTES: RECETTES, ajouterAuPanier: ajouterAuPanier,
    totalPanier: totalPanier, prixRecette: prixRecette };
}
