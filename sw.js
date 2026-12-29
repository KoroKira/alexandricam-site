// AlexandrIcam, service worker généré par build.py, ne pas éditer à la main.
// Version = hash du contenu précaché : tout déploiement modifie ce fichier,
// le nouveau cache remplace l'ancien (skipWaiting + clients.claim), et les
// navigations sont réseau d'abord, donc jamais de vieille version en silence.
const VERSION = "37755528d229";
const CACHE = "alexandricam-" + VERSION;
const PRECACHE = ["./", "fiches/", "outils.html", "recettes.html", "jeux.html", "contribuer.html", "mentions-legales.html", "confidentialite.html", "offline.html", "manifest.webmanifest", "favicon.svg", "icon.svg", "icon-maskable.svg", "recettes-data.json", "assets/style.css", "assets/print.css", "assets/app.js", "assets/favoris.js", "assets/outils.js", "assets/recettes.js", "assets/demineur.js", "assets/sudoku.js", "assets/tetris.js", "assets/echecs.js", "fiches/mecanique-des-fluides-bernoulli.html", "fiches/cinematique-du-solide.html", "fiches/dynamique-du-point.html", "fiches/frottements.html", "fiches/torseurs.html", "fiches/moments-quadratiques.html", "fiches/rdm-cisaillement.html", "fiches/rdm-flexion.html", "fiches/rdm-torsion.html", "fiches/rdm-traction-compression.html", "fiches/statique-du-solide.html", "fiches/vibrations-systemes-masse-ressort.html", "fiches/changement-de-base-matrices.html", "fiches/derivees-primitives.html", "fiches/developpements-limites.html", "fiches/espaces-vectoriels.html", "fiches/fonctions-de-plusieurs-variables.html", "fiches/integrales-doubles.html", "fiches/matrices-determinants.html", "fiches/nombres-complexes.html", "fiches/probabilites-continues.html", "fiches/probabilites-discretes.html", "fiches/regression-lineaire-moindres-carres.html", "fiches/statistiques-descriptives.html", "fiches/suites-et-series-numeriques.html", "fiches/series-de-fourier.html", "fiches/transformee-de-laplace.html", "fiches/trigonometrie-formules.html", "fiches/equations-differentielles.html", "fiches/analyse-dimensionnelle.html", "fiches/induction-electromagnetique.html", "fiches/interferences-diffraction.html", "fiches/magnetisme.html", "fiches/mecanique-des-fluides.html", "fiches/ondes.html", "fiches/optique-geometrique.html", "fiches/signaux-et-systemes.html", "fiches/electrocinetique.html", "fiches/air-humide-psychrometrie.html", "fiches/changements-de-phase.html", "fiches/cycles-moteurs-carnot.html", "fiches/gaz-parfaits.html", "fiches/machines-thermiques-reelles.html", "fiches/premier-principe.html", "fiches/second-principe.html", "fiches/transfert-thermique-conduction.html", "fiches/amplificateur-operationnel.html", "fiches/circuits-rc-rl-transitoires.html", "fiches/diodes-transistors-bases.html", "fiches/lois-de-kirchhoff.html", "fiches/puissance-electrique-triphase.html", "fiches/regime-sinusoidal-impedances.html", "fiches/algorithmes-de-tri.html", "fiches/bases-de-donnees-sql.html", "fiches/complexite-algorithmique.html", "fiches/graphes-parcours.html", "fiches/logique-booleenne.html", "fiches/python-pour-l-ingenieur.html", "fiches/recursivite-et-diviser-pour-regner.html", "fiches/structures-de-donnees.html"];
const OFFLINE = new URL("offline.html", self.registration.scope).href;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("alexandricam-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// index.html <-> répertoire, et formes sans slash ni .html (« fiches »,
// « outils »), pour servir le précache quelle que soit la forme du lien.
function candidates(url) {
  const sansQuery = url.origin + url.pathname;
  const list = [sansQuery];
  if (url.pathname.endsWith("/index.html")) list.push(sansQuery.replace(/index\.html$/, ""));
  else if (url.pathname.endsWith("/")) list.push(sansQuery + "index.html");
  else if (!url.pathname.split("/").pop().includes(".")) {
    list.push(sansQuery + "/", sansQuery + "/index.html", sansQuery + ".html");
  }
  return list;
}

async function fromCache(url) {
  for (const c of candidates(url)) {
    const hit = await caches.match(c, { ignoreSearch: true });
    if (hit) return hit;
  }
  return null;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    // Réseau d'abord (fraîcheur), cache en secours, page hors ligne en dernier recours.
    const network = fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    });
    e.respondWith((async () => {
      try {
        return await Promise.race([
          network,
          new Promise((_, reject) => setTimeout(reject, 4000)),
        ]);
      } catch (_) {
        network.catch(() => {}); // évite un rejet non géré si le réseau échoue après le délai
        return (await fromCache(url)) || caches.match(OFFLINE);
      }
    })());
    return;
  }

  // Ressources statiques : cache d'abord (versionné par le hash), sinon réseau + mise en cache.
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  })());
});
