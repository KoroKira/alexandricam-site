// AlexandrIcam — recherche catalogue, espace ICAM démo, contribution démo.
(function () {
  "use strict";
  var norm = function (s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };

  // Catalogue : recherche + filtres en direct, paramètres d'URL respectés.
  var liste = document.getElementById("cat-liste");
  if (liste) {
    var q = document.getElementById("cat-q");
    var mat = document.getElementById("cat-matiere");
    var niv = document.getElementById("cat-niveau");
    var compteur = document.getElementById("cat-compteur");
    var vide = document.getElementById("cat-vide");
    var params = new URLSearchParams(location.search);
    if (params.get("q")) q.value = params.get("q");
    if (params.get("matiere")) mat.value = params.get("matiere");
    if (params.get("niveau")) niv.value = params.get("niveau");
    var items = Array.prototype.slice.call(liste.children);
    var filtrer = function () {
      var mots = norm(q.value).split(/\s+/).filter(Boolean);
      var n = 0;
      items.forEach(function (li) {
        var ok = (!mat.value || li.dataset.matiere === mat.value) &&
                 (!niv.value || li.dataset.niveau === niv.value) &&
                 mots.every(function (m) { return norm(li.dataset.search).indexOf(m) !== -1; });
        li.hidden = !ok;
        if (ok) n++;
      });
      compteur.textContent = n + " fiche" + (n > 1 ? "s" : "");
      vide.hidden = n !== 0;
    };
    [q, mat, niv].forEach(function (el) {
      el.addEventListener("input", filtrer);
      el.addEventListener("change", filtrer);
    });
    filtrer();
  }

  // Espace ICAM : démonstration étiquetée, refus hors icam.fr.
  var formIcam = document.getElementById("icam-form");
  if (formIcam) {
    formIcam.addEventListener("submit", function (e) {
      e.preventDefault();
      var mail = document.getElementById("icam-mail").value.trim().toLowerCase();
      var msg = document.getElementById("icam-message");
      var espace = document.getElementById("icam-espace");
      if (!/@([a-z0-9-]+\.)*icam\.fr$/.test(mail)) {
        msg.textContent = "Adresse refusée : l'espace est réservé aux adresses icam.fr.";
        msg.className = "erreur";
        espace.hidden = true;
        return;
      }
      msg.textContent = "Démonstration : sur le vrai espace, un lien de connexion partirait vers " + mail + ". Aucune adresse n'a été envoyée ni conservée ici.";
      msg.className = "ok";
      espace.hidden = false;
    });
  }

  // Contribuer : aperçu local, rien n'est envoyé.
  var formContrib = document.getElementById("contrib-form");
  if (formContrib) {
    formContrib.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); };
      var apercu = document.getElementById("contrib-apercu");
      apercu.textContent = "";
      var titre = document.createElement("strong");
      titre.textContent = v("c-titre") + " — " + v("c-matiere") + " · " + v("c-niveau");
      var resume = document.createElement("p");
      resume.textContent = v("c-resume");
      var suite = document.createElement("p");
      suite.textContent = "Aperçu local (démonstration, rien n'a été envoyé). Pour proposer pour de vrai, ouvre une issue sur le repo GitHub du projet avec ce titre, ce résumé et ton texte : un relecteur prendra le relais.";
      apercu.appendChild(titre);
      apercu.appendChild(resume);
      apercu.appendChild(suite);
    });
  }
})();

window.addEventListener("beforeprint", function () {
  document.querySelectorAll("details:not([open])").forEach(function (d) { d.open = true; });
});

// Partage natif / copie du lien sur les pages fiche
(function () {
  var h1 = document.querySelector("main h1");
  if (!h1 || !/\/fiches\/[^/]+\.html$/.test(location.pathname)) return;
  var b = document.createElement("button");
  b.className = "fav-fiche"; b.type = "button"; b.textContent = "Partager / copier le lien";
  b.addEventListener("click", function () {
    var url = location.href;
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function(){}); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        b.textContent = "Lien copié"; setTimeout(function(){ b.textContent = "Partager / copier le lien"; }, 2000);
      });
    }
  });
  h1.insertAdjacentElement("afterend", b);
})();

// PWA : enregistrement du service worker (hors ligne en amphi).
// Chemin déduit de l'URL de ce script, donc correct depuis fiches/ comme
// depuis la racine, et sous le sous-chemin GitHub Pages /alexandricam-site/.
(function () {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" &&
      location.hostname !== "127.0.0.1") return;
  var script = document.currentScript ||
    document.querySelector('script[src$="assets/app.js"]');
  if (!script || !script.src) return;
  var swUrl = new URL("../sw.js", script.src).href;

  function bandeauMaj() {
    if (document.querySelector(".maj-bandeau")) return;
    var div = document.createElement("div");
    div.className = "maj-bandeau";
    div.setAttribute("role", "status");
    var txt = document.createElement("p");
    txt.textContent = "Une nouvelle version d'AlexandrIcam est disponible.";
    var recharger = document.createElement("button");
    recharger.className = "action"; recharger.type = "button";
    recharger.textContent = "Recharger";
    recharger.addEventListener("click", function () { location.reload(); });
    var fermer = document.createElement("button");
    fermer.className = "maj-fermer"; fermer.type = "button";
    fermer.setAttribute("aria-label", "Fermer");
    fermer.textContent = "×";
    fermer.addEventListener("click", function () { div.remove(); });
    div.appendChild(txt); div.appendChild(recharger); div.appendChild(fermer);
    document.body.appendChild(div);
  }

  window.addEventListener("load", function () {
    navigator.serviceWorker.register(swUrl).then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) bandeauMaj();
      reg.addEventListener("updatefound", function () {
        var nouveau = reg.installing;
        if (!nouveau) return;
        nouveau.addEventListener("statechange", function () {
          if (nouveau.state === "installed" && navigator.serviceWorker.controller) {
            bandeauMaj();
          }
        });
      });
    }).catch(function () { /* hors ligne indisponible, le site reste utilisable */ });
  });
})();
