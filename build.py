#!/usr/bin/env python3
"""Générateur statique AlexandrIcam. Usage : python3 build.py
Lit content/fiches/*.html + content/fiches-meta-*.json + tools-src/*,
écrit le site complet à la racine du repo (GitHub Pages, chemins relatifs)."""
import html, json, shutil, pathlib, datetime, hashlib, re, sys

ROOT = pathlib.Path(__file__).parent
BASE = "https://korokira.github.io/alexandricam-site"
TODAY = datetime.date.today().isoformat()

MATIERES = [
    ("Mécanique", "Solides, torseurs, RDM : ce qui tient, ce qui casse, et pourquoi."),
    ("Maths", "L'outillage de calcul des deux premières années, sans détour."),
    ("Physique", "Optique, ondes, fluides, champs : les modèles qui servent en DS."),
    ("Thermodynamique", "Énergie, entropie, cycles : les bilans avant les formules."),
    ("Électricité", "Circuits, sinusoïdal, ampli op : lire un schéma sans paniquer."),
    ("Informatique", "Complexité, structures, Python : coder comme un ingénieur."),
]

def esc(s): return html.escape(str(s), quote=True)

def load_fiches():
    fiches = []
    for meta in sorted((ROOT / "content").glob("fiches-meta-*.json")):
        fiches += json.loads(meta.read_text(encoding="utf-8"))
    # Validation stricte : un slug invalide ou doublé, une matière inconnue
    # ou un corps absent doivent casser le build bruyamment, pas publier
    # une fiche orpheline ou écraser une autre en silence.
    erreurs, vus = [], set()
    matieres = {m for m, _ in MATIERES}
    for f in fiches:
        slug = f.get("slug", "")
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug or ""):
            erreurs.append(f"slug invalide : {slug!r}")
            continue
        if slug in vus:
            erreurs.append(f"slug en double : {slug}")
        vus.add(slug)
        if f.get("matiere") not in matieres:
            erreurs.append(f"{slug} : matière inconnue {f.get('matiere')!r}")
        body = ROOT / "content" / "fiches" / f"{slug}.html"
        f["body"] = body.read_text(encoding="utf-8") if body.exists() else ""
        if not f["body"].strip():
            erreurs.append(f"{slug} : corps absent ou vide (content/fiches/{slug}.html)")
    if erreurs:
        sys.exit("Build refusé, fiches invalides :\n- " + "\n- ".join(erreurs))
    order = {m: i for i, (m, _) in enumerate(MATIERES)}
    fiches.sort(key=lambda f: (order.get(f["matiere"], 99), f["titre"]))
    return fiches

NAV = [("Fiches", "fiches/"), ("Outils", "outils.html"), ("Recettes", "recettes.html"),
       ("Jeux", "jeux.html"), ("Espace ICAM", "espace-icam.html"), ("Contribuer", "contribuer.html")]

def page(title, desc, body, depth=0, current="", noindex=False, extra_head="",
         path="", og_type="website", jsonld=None, prefix=None):
    p = prefix if prefix is not None else "../" * depth
    nav = "".join(
        f'<a href="{p}{href}"{" aria-current=\"page\"" if label == current else ""}>{label}</a>'
        for label, href in NAV)
    robots = '<meta name="robots" content="noindex,nofollow">' if noindex else ""
    canon = f"{BASE}/{path}"
    # Pages noindex (espace ICAM, 404, offline) : ni canonical ni Open Graph.
    seo = "" if noindex else f"""<link rel="canonical" href="{canon}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="AlexandrIcam">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc(title)} · AlexandrIcam">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{BASE}/og.svg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="AlexandrIcam, fiches pour étudiants ingénieurs">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)} · AlexandrIcam">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{BASE}/og.svg">"""
    ld = ""
    if jsonld:
        ld = ('<script type="application/ld+json">'
              + json.dumps(jsonld, ensure_ascii=False).replace("</", "<\\/")
              + "</script>")
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · AlexandrIcam</title>
<meta name="description" content="{esc(desc)}">
{robots}
{seo}
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#a63d2a">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#171512">
<link rel="icon" href="{p}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{p}icon.svg">
<link rel="manifest" href="{p}manifest.webmanifest">
<link rel="stylesheet" href="{p}assets/style.css">
<link rel="stylesheet" href="{p}assets/print.css" media="print">
{ld}
{extra_head}
</head>
<body>
<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="site"><div class="wrap">
<a class="logo" href="{p}index.html"><span class="mono" aria-hidden="true">A</span>AlexandrIcam</a>
<nav class="main" aria-label="Navigation principale">{nav}</nav>
<form class="searchbox searchbox-head" action="{p}fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
</div></header>
<main class="wrap" id="contenu" tabindex="-1">
{body}
</main>
<footer class="site"><div class="wrap">
<p>AlexandrIcam est né en 2023 dans une promo d'étudiants ingénieurs qui partageaient leurs fiches avant les DS. Il se transmet de promo en promo : écris une fiche, relis celle d'un autre, le site continue sans son fondateur.</p>
<p>Site étudiant non officiel, sans affiliation avec l'ICAM. Les fiches publiques sont originales et relues ; les documents réservés aux étudiants ICAM vivent dans l'espace privé, sans publicité.</p>
<nav aria-label="Pied de page">
<a href="{p}fiches/">Fiches</a><a href="{p}outils.html">Outils</a>
<a href="{p}recettes.html">Recettes</a><a href="{p}jeux.html">Jeux</a>
<a href="{p}espace-icam.html">Espace ICAM</a><a href="{p}contribuer.html">Contribuer</a>
<a href="{p}mentions-legales.html">Mentions légales</a>
<a href="{p}confidentialite.html">Confidentialité</a>
</nav>
<p class="small">Aucun tracker, aucun cookie de mesure sur cette version. Emplacements publicitaires fictifs en attendant l'ouverture du programme publicitaire.</p>
</div></footer>
<script src="{p}assets/app.js" defer></script>
<script src="{p}assets/favoris.js" defer></script>
</body>
</html>
"""

PUB = '<div class="pub" aria-hidden="true">Emplacement pub</div>'

def fiche_row(f, p=""):
    return (f'<li data-search="{esc((f["titre"]+" "+f["matiere"]+" "+f["resume"]+" "+f.get("motsCles","")).lower())}" '
            f'data-matiere="{esc(f["matiere"])}" data-niveau="{esc(f["niveau"])}">'
            f'<a href="{p}fiches/{f["slug"]}.html">{esc(f["titre"])}</a>'
            f'<span class="meta">{esc(f["matiere"])} · {esc(f["niveau"])} · {f["lecture"]} min</span>'
            f'<span class="desc">{esc(f["resume"])}</span></li>')

SW_TEMPLATE = r"""// AlexandrIcam, service worker généré par build.py, ne pas éditer à la main.
// Version = hash du contenu précaché : tout déploiement modifie ce fichier,
// le nouveau cache remplace l'ancien (skipWaiting + clients.claim), et les
// navigations sont réseau d'abord, donc jamais de vieille version en silence.
const VERSION = "__VERSION__";
const CACHE = "alexandricam-" + VERSION;
const PRECACHE = __PRECACHE__;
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
"""


def build():
    fiches = load_fiches()
    # Nettoyage des orphelines : une fiche retirée du catalogue ne doit
    # pas rester en ligne sur GitHub Pages.
    attendues = {f["slug"] + ".html" for f in fiches} | {"index.html"}
    for vieille in (ROOT / "fiches").glob("*.html"):
        if vieille.name not in attendues:
            vieille.unlink()
            print(f"orpheline supprimée : fiches/{vieille.name}")
    by_mat = {m: [f for f in fiches if f["matiere"] == m] for m, _ in MATIERES}
    urls = ["", "fiches/", "outils.html", "recettes.html", "jeux.html",
            "contribuer.html", "mentions-legales.html", "confidentialite.html"]

    # --- Accueil
    mat_rows = "".join(
        f'<li><a href="fiches/?matiere={esc(m)}">{esc(m)}</a>'
        f'<span class="meta">{len(by_mat[m])} fiches</span>'
        f'<span class="desc">{esc(d)}</span></li>' for m, d in MATIERES)
    populaires = "".join(fiche_row(f) for f in fiches[:8])
    recentes = "".join(fiche_row(f) for f in fiches[-6:][::-1])
    body = f"""
<h1 class="baseline">Fiches, outils et recettes, par des étudiants, pour des étudiants.</h1>
<form class="searchbox" action="fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche : torseur, Carnot, matrices…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
<h2>Matières</h2>
<ul class="rows matieres">{mat_rows}</ul>
<h2>Fiches les plus consultées</h2>
<ul class="rows">{populaires}</ul>
{PUB}
<h2>Accès rapides</h2>
<ul class="rows">
<li><a href="outils.html">Outils de calcul</a><span class="desc">Flexion de poutre, conversions, rendements, statistiques, second degré, torseurs.</span></li>
<li><a href="recettes.html">Recettes étudiantes</a><span class="desc">Prix par portion et liste de courses cumulable.</span></li>
<li><a href="jeux.html">Jeux</a><span class="desc">Démineur, Sudoku, Tetris, échecs, pour la pause entre deux révisions.</span></li>
<li><a href="espace-icam.html">Espace ICAM</a><span class="desc">Annales et documents réservés aux étudiants ICAM, sans publicité.</span></li>
<li><a href="contribuer.html">Contribuer</a><span class="desc">Proposer une fiche, relire, transmettre aux promos suivantes.</span></li>
</ul>
<h2>Dernières fiches publiées</h2>
<ul class="rows">{recentes}</ul>
"""
    (ROOT / "index.html").write_text(page(
        "Fiches de cours pour étudiants ingénieurs",
        "Bibliothèque de fiches originales de mécanique, maths, physique, thermodynamique, électricité et informatique, par des étudiants, pour des étudiants.",
        body, path="",
        jsonld={"@context": "https://schema.org", "@type": "WebSite",
                "name": "AlexandrIcam", "url": BASE + "/", "inLanguage": "fr",
                "description": "Fiches originales de cours pour étudiants ingénieurs, par des étudiants.",
                "publisher": {"@type": "Organization", "name": "Équipe AlexandrIcam"}}), encoding="utf-8")

    # --- Catalogue
    options_m = "".join(f'<option value="{esc(m)}">{esc(m)}</option>' for m, _ in MATIERES)
    rows = "".join(fiche_row(f, p="../") for f in fiches)
    body = f"""
<h1>Catalogue des fiches</h1>
<p class="muted">{len(fiches)} fiches originales, relues avant publication. Cherche, filtre, ouvre, révise.</p>
<div class="filters">
<label>Recherche <input type="search" id="cat-q" placeholder="torseur, carnot…"></label>
<label>Matière <select id="cat-matiere"><option value="">Toutes</option>{options_m}</select></label>
<label>Niveau <select id="cat-niveau"><option value="">Tous</option><option>A1</option><option>A2</option><option>A3</option></select></label>
<span class="muted small" id="cat-compteur" role="status" aria-live="polite"></span>
</div>
<ul class="rows" id="cat-liste">{rows}</ul>
<p class="muted" id="cat-vide" hidden>Aucune fiche ne correspond. Essaie un autre mot, ou propose la fiche manquante via <a href="../contribuer.html">Contribuer</a>.</p>
{PUB}
"""
    (ROOT / "fiches").mkdir(exist_ok=True)
    (ROOT / "fiches" / "index.html").write_text(page(
        "Catalogue des fiches", "Toutes les fiches AlexandrIcam, filtrables par matière et niveau.",
        body, depth=1, current="Fiches", path="fiches/"), encoding="utf-8")

    # --- Pages fiches
    for i, f in enumerate(fiches):
        urls.append(f"fiches/{f['slug']}.html")
        prev = fiches[i - 1] if i > 0 else None
        nxt = fiches[i + 1] if i + 1 < len(fiches) else None
        nav_bas = '<ul class="rows">'
        if prev: nav_bas += f'<li><a href="{prev["slug"]}.html"><span aria-hidden="true">←</span> {esc(prev["titre"])}</a><span class="meta">Fiche précédente</span></li>'
        if nxt: nav_bas += f'<li><a href="{nxt["slug"]}.html">{esc(nxt["titre"])} <span aria-hidden="true">→</span></a><span class="meta">Fiche suivante</span></li>'
        nav_bas += "</ul>"
        body = f"""
<p class="small muted"><a href="./">Catalogue</a> · <a href="./?matiere={esc(f['matiere'])}">{esc(f['matiere'])}</a> · Niveau {esc(f['niveau'])} · {f['lecture']} min de lecture</p>
<h1>{esc(f['titre'])}</h1>
<p class="baseline">{esc(f['resume'])}</p>
<p class="small muted">Fiche originale de l'équipe AlexandrIcam, relue avant publication. Une erreur ? <a href="../contribuer.html">Signale-la</a>, la correction partira avec ton nom si tu le souhaites.</p>
<article class="fiche">
{f['body']}
</article>
{PUB}
<h2>Continuer</h2>
{nav_bas}
"""
        ld = {"@context": "https://schema.org", "@graph": [
            {"@type": "LearningResource",
             "name": f["titre"], "headline": f["titre"], "description": f["resume"],
             "url": f"{BASE}/fiches/{f['slug']}.html", "inLanguage": "fr",
             "learningResourceType": "Fiche de cours",
             "educationalLevel": f["niveau"], "about": f["matiere"],
             "timeRequired": f"PT{f['lecture']}M", "isAccessibleForFree": True,
             "author": {"@type": "Organization", "name": "Équipe AlexandrIcam"},
             "publisher": {"@type": "Organization", "name": "Équipe AlexandrIcam"}},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Catalogue",
                 "item": BASE + "/fiches/"},
                {"@type": "ListItem", "position": 2, "name": f["titre"],
                 "item": f"{BASE}/fiches/{f['slug']}.html"}]}]}
        (ROOT / "fiches" / f"{f['slug']}.html").write_text(page(
            f["titre"], f["resume"], body, depth=1, current="Fiches",
            path=f"fiches/{f['slug']}.html", og_type="article", jsonld=ld), encoding="utf-8")

    # --- Fragments outils / recettes / jeux
    def frag(name):
        p = ROOT / "tools-src" / name
        return p.read_text(encoding="utf-8") if p.exists() else "<p class='muted'>Module en cours d'écriture.</p>"

    body = f"""
<h1>Outils de calcul</h1>
<p class="muted">Six calculateurs qui calculent vraiment, dans ton navigateur, sans rien envoyer nulle part.</p>
{frag('outils.html-fragment.html')}
{PUB}
"""
    (ROOT / "outils.html").write_text(page("Outils de calcul",
        "Flexion de poutre RDM, conversions, rendements, statistiques, équation du second degré et torseurs, calculés dans le navigateur.",
        body, current="Outils", path="outils.html",
        extra_head='<script src="assets/outils.js" defer></script>'), encoding="utf-8")

    body = f"""
<h1>Recettes étudiantes</h1>
<p class="muted">Des plats qui tiennent au ventre, prix par portion estimé, liste de courses cumulable.</p>
{frag('recettes.html-fragment.html')}
{PUB}
"""
    (ROOT / "recettes.html").write_text(page("Recettes étudiantes",
        "Recettes pas chères pour étudiants, prix par portion et liste de courses cumulable.",
        body, current="Recettes", path="recettes.html",
        extra_head='<script src="assets/recettes.js" defer></script>'), encoding="utf-8")

    body = f"""
<h1>Jeux</h1>
<p class="muted">La pause entre deux fiches. Quatre jeux jouables tout de suite, sans compte, réécrits proprement depuis les anciens AlexandrIcam.</p>
{frag('demineur.html-fragment.html')}
{frag('sudoku.html-fragment.html')}
{frag('tetris.html-fragment.html')}
{frag('echecs.html-fragment.html')}
{PUB}
"""
    (ROOT / "jeux.html").write_text(page("Jeux", "Démineur, Sudoku, Tetris et échecs jouables dans le navigateur, sans compte.",
        body, current="Jeux", path="jeux.html",
        extra_head='<script src="assets/demineur.js" defer></script><script src="assets/sudoku.js" defer></script><script src="assets/tetris.js" defer></script><script src="assets/echecs.js" defer></script>'), encoding="utf-8")

    # --- Espace ICAM (présentation + connexion simulée)
    body = """
<h1>Espace ICAM <span class="badge">Sans pub</span></h1>
<p>Cette partie du site est réservée aux étudiants ICAM : annales, documents de cours, listes d'entreprises pour les stages. Elle n'est pas indexée par les moteurs de recherche et ne portera jamais de publicité.</p>
<p class="muted">Sur cette version GitHub Pages, la connexion est une démonstration étiquetée : aucun document réel n'est hébergé ici, aucune adresse n'est envoyée ni conservée. Le vrai espace, avec connexion par lien envoyé à l'adresse icam.fr, arrive avec l'hébergement définitif.</p>
<div class="outil">
<h2>Connexion étudiant ICAM (démonstration)</h2>
<form id="icam-form">
<div class="champ"><label for="icam-mail">Adresse mail icam.fr</label>
<input type="email" id="icam-mail" placeholder="prenom.nom@promo.icam.fr" autocomplete="email"></div>
<button class="action" type="submit">Recevoir le lien de connexion</button>
<p id="icam-message" role="status"></p>
</form>
<div id="icam-espace" hidden>
<h3>Documents par année (aperçu de structure, aucun fichier réel)</h3>
<table>
<tr><th scope="col">Année</th><th scope="col">Filière</th><th scope="col">Contenu prévu</th></tr>
<tr><td>A1</td><td>Intégré / Apprentissage / Ouvert</td><td>Annales, corrections, documents de cours</td></tr>
<tr><td>A2</td><td>Intégré / Apprentissage / Ouvert</td><td>Annales, DS, documents de cours</td></tr>
<tr><td>A3</td><td>Intégré / Apprentissage / Ouvert</td><td>Annales, rapports, listes d'entreprises</td></tr>
<tr><td>A4-A5</td><td>Apprentissage</td><td>Stages, alternance, soutenances</td></tr>
</table>
</div>
</div>
<h2>La règle du double couche</h2>
<p>Ce qui est original et utile à tous les étudiants ingénieurs vit en public, dans les fiches. Ce qui appartient à l'école ou à ses enseignants reste ici, entre icamiens. Aucun document de prof ne passe jamais dans la partie publique.</p>
"""
    (ROOT / "espace-icam.html").write_text(page("Espace ICAM",
        "Annales et documents réservés aux étudiants ICAM, sans publicité.",
        body, current="Espace ICAM", noindex=True), encoding="utf-8")

    # --- Contribuer
    body = """
<h1>Contribuer</h1>
<p>AlexandrIcam tient parce que des étudiants écrivent pour les suivants. Une fiche qui t'a sauvé un DS peut sauver le DS de quelqu'un d'autre l'an prochain.</p>
<h2>Comment ça marche</h2>
<ol>
<li>Tu proposes une fiche : titre, matière, niveau, plan ou texte complet.</li>
<li>Un relecteur vérifie les formules, l'exemple et l'exercice. Rien n'est publié sans relecture nommée.</li>
<li>La fiche part en ligne avec ton nom d'auteur, si tu le souhaites.</li>
<li>Les erreurs signalées sont corrigées et l'historique reste visible dans le repo.</li>
</ol>
<h2>Proposer une fiche (démonstration)</h2>
<p class="muted">Formulaire de démonstration sur cette version : rien n'est envoyé. En attendant l'hébergement définitif, les propositions passent par les issues du repo GitHub du projet.</p>
<div class="outil">
<form id="contrib-form">
<div class="grille-champs">
<div class="champ"><label for="c-titre">Titre de la fiche</label><input id="c-titre" required></div>
<div class="champ"><label for="c-matiere">Matière</label>
<select id="c-matiere"><option>Mécanique</option><option>Maths</option><option>Physique</option><option>Thermodynamique</option><option>Électricité</option><option>Informatique</option></select></div>
<div class="champ"><label for="c-niveau">Niveau</label>
<select id="c-niveau"><option>A1</option><option>A2</option><option>A3</option></select></div>
<div class="champ"><label for="c-auteur">Nom d'auteur affiché (optionnel)</label><input id="c-auteur"></div>
</div>
<div class="champ"><label for="c-resume">Résumé en une phrase</label><input id="c-resume" required></div>
<div class="champ"><label for="c-texte">Plan ou texte de la fiche</label><textarea id="c-texte" rows="7" required></textarea></div>
<button class="action" type="submit">Prévisualiser la proposition</button>
<div class="resultat" id="contrib-apercu" role="status"></div>
</form>
</div>
<h2>Transmission</h2>
<p>Le site est fait pour être repris : code et fiches dans un repo public, guide de contribution et de modération dans le README, deux administrateurs minimum. Quand une promo part, la suivante prend les clés, pas un mot de passe griffonné.</p>
"""
    (ROOT / "contribuer.html").write_text(page("Contribuer",
        "Proposer une fiche, relire, transmettre AlexandrIcam aux promos suivantes.",
        body, current="Contribuer", path="contribuer.html"), encoding="utf-8")

    # --- Légal
    body = """
<h1>Mentions légales</h1>
<p>AlexandrIcam est un site étudiant non officiel, sans affiliation avec l'ICAM ni avec ses établissements. Les fiches publiées sont des contenus originaux écrits et relus par des étudiants ; elles ne reproduisent ni cours ni documents des enseignants.</p>
<h2>Édition</h2>
<p>Site édité par l'équipe étudiante AlexandrIcam. Contact : via les issues du repo GitHub du projet.</p>
<h2>Hébergement</h2>
<p>Version actuelle hébergée par GitHub Pages (GitHub, Inc.). L'hébergement définitif et le domaine propre sont en préparation.</p>
<h2>Propriété intellectuelle</h2>
<p>Chaque fiche appartient à son auteur, crédité sur la page. Toute demande de retrait ou de correction est traitée rapidement via le repo. Aucun logo ni charte graphique de l'ICAM n'est utilisé.</p>
<h2>Publicité</h2>
<p>Les emplacements marqués « Emplacement pub » sont fictifs sur cette version. Si un programme publicitaire est ouvert, il ne concernera que les pages publiques, jamais l'espace ICAM.</p>
"""
    (ROOT / "mentions-legales.html").write_text(page("Mentions légales",
        "Mentions légales d'AlexandrIcam, site étudiant non officiel.", body,
        path="mentions-legales.html"), encoding="utf-8")

    body = """
<h1>Confidentialité</h1>
<p>Cette version du site ne dépose aucun cookie de mesure, n'embarque aucun tracker et ne collecte aucune donnée personnelle. Les calculateurs, la liste de courses et les jeux fonctionnent entièrement dans ton navigateur. Tes fiches favorites sont gardées dans ton navigateur (localStorage), jamais envoyées.</p>
<h2>Formulaires de démonstration</h2>
<p>La connexion Espace ICAM et le formulaire Contribuer sont des démonstrations étiquetées : rien n'est envoyé, rien n'est conservé.</p>
<h2>Si la publicité arrive</h2>
<p>Un programme publicitaire impliquerait un bandeau de consentement conforme et une mise à jour de cette page avant toute activation. L'espace ICAM restera sans publicité et sans tracker.</p>
<h2>Hébergeur</h2>
<p>GitHub Pages peut journaliser les requêtes côté serveur, selon la politique de GitHub.</p>
"""
    (ROOT / "confidentialite.html").write_text(page("Confidentialité",
        "Aucun tracker, aucun cookie de mesure sur cette version d'AlexandrIcam.", body,
        path="confidentialite.html"), encoding="utf-8")

    body = f"""
<h1>Page introuvable</h1>
<p>Cette fiche n'existe pas, ou elle a déménagé. Repasse par le <a href="{BASE}/">catalogue</a> ou cherche directement :</p>
<form class="searchbox" action="{BASE}/fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
"""
    (ROOT / "404.html").write_text(page("Page introuvable", "Cette page n'existe pas sur AlexandrIcam.", body, noindex=True, prefix=BASE + "/"), encoding="utf-8")

    # --- Page hors ligne (secours du service worker, précachée)
    body = f"""
<h1>Tu es hors ligne</h1>
<p>Cette page n'est pas dans le cache de ton navigateur. Les fiches déjà téléchargées restent lisibles sans connexion : repasse par le <a href="{BASE}/fiches/">catalogue</a> ou l'<a href="{BASE}/">accueil</a>.</p>
<form class="searchbox" action="{BASE}/fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
"""
    (ROOT / "offline.html").write_text(page("Hors ligne",
        "Page de secours hors ligne d'AlexandrIcam.", body, noindex=True, prefix=BASE + "/"), encoding="utf-8")

    # --- Assets JS copiés depuis tools-src
    (ROOT / "assets").mkdir(exist_ok=True)
    for name in ["outils.js", "demineur.js", "recettes.js", "sudoku.js", "tetris.js", "echecs.js", "favoris.js", "print.css"]:
        src = ROOT / "tools-src" / name
        if src.exists():
            shutil.copyfile(src, ROOT / "assets" / name)
    data = ROOT / "tools-src" / "recettes-data.json"
    if data.exists():
        shutil.copyfile(data, ROOT / "recettes-data.json")

    # --- Sitemap / robots / favicon / manifest
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        sm.append(f"<url><loc>{BASE}/{u}</loc><lastmod>{TODAY}</lastmod></url>")
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm), encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nDisallow: /alexandricam-site/espace-icam.html\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
    (ROOT / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<rect x="4" y="4" width="56" height="56" fill="#faf6ef" stroke="#a63d2a" stroke-width="5"/>'
        '<text x="32" y="45" font-family="Georgia,serif" font-size="38" font-weight="bold" '
        'fill="#a63d2a" text-anchor="middle">A</text></svg>', encoding="utf-8")
    # Icônes en SVG (texte) : le connecteur GitHub ne pousse que de
    # l'UTF-8, aucun binaire PNG ne peut partir par ce canal.
    (ROOT / "icon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
        '<rect width="512" height="512" fill="#faf6ef"/>'
        '<rect x="56" y="56" width="400" height="400" fill="none" stroke="#a63d2a" stroke-width="28"/>'
        '<text x="256" y="352" font-family="Georgia,serif" font-size="300" font-weight="bold" '
        'fill="#a63d2a" text-anchor="middle">A</text></svg>', encoding="utf-8")
    (ROOT / "icon-maskable.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
        '<rect width="512" height="512" fill="#faf6ef"/>'
        '<rect x="116" y="116" width="280" height="280" fill="none" stroke="#a63d2a" stroke-width="24"/>'
        '<text x="256" y="330" font-family="Georgia,serif" font-size="210" font-weight="bold" '
        'fill="#a63d2a" text-anchor="middle">A</text></svg>', encoding="utf-8")
    (ROOT / "og.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">'
        '<rect width="1200" height="630" fill="#faf6ef"/>'
        '<rect x="90" y="115" width="400" height="400" fill="none" stroke="#a63d2a" stroke-width="18"/>'
        '<text x="290" y="410" font-family="Georgia,serif" font-size="300" font-weight="bold" '
        'fill="#a63d2a" text-anchor="middle">A</text>'
        '<text x="570" y="300" font-family="Georgia,serif" font-size="92" font-weight="bold" fill="#221d18">AlexandrIcam</text>'
        '<text x="573" y="375" font-family="Georgia,serif" font-size="40" fill="#6b6257">Fiches, outils et recettes,</text>'
        '<text x="573" y="430" font-family="Georgia,serif" font-size="40" fill="#6b6257">par des étudiants, pour des étudiants.</text></svg>',
        encoding="utf-8")
    (ROOT / "manifest.webmanifest").write_text(json.dumps({
        "name": "AlexandrIcam, fiches pour étudiants ingénieurs",
        "short_name": "AlexandrIcam", "lang": "fr", "dir": "ltr",
        "description": "Fiches originales de mécanique, maths, physique, thermodynamique, électricité et informatique, lisibles hors ligne.",
        "id": ".", "start_url": ".", "scope": ".", "display": "standalone",
        "background_color": "#faf6ef", "theme_color": "#a63d2a",
        "categories": ["education"],
        "icons": [
            {"src": "icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any"},
            {"src": "icon-maskable.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "maskable"},
            {"src": "favicon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any"},
        ],
    }, ensure_ascii=False, indent=1), encoding="utf-8")

    # --- Service worker : tout le site public précaché (fiches comprises,
    # ~750 Ko brut), version = hash du contenu précaché, donc tout
    # déploiement qui change un fichier change sw.js et renouvelle le cache.
    # Espace ICAM volontairement hors précache (contenu réservé à terme) ;
    # il passe en cache runtime si visité. Chemins relatifs : le scope suit
    # l'emplacement de sw.js, compatible GitHub Pages en sous-chemin.
    precache = ["./", "fiches/", "outils.html", "recettes.html", "jeux.html",
                "contribuer.html", "mentions-legales.html", "confidentialite.html",
                "offline.html", "manifest.webmanifest", "favicon.svg",
                "icon.svg", "icon-maskable.svg", "recettes-data.json",
                "assets/style.css", "assets/print.css", "assets/app.js",
                "assets/favoris.js", "assets/outils.js", "assets/recettes.js",
                "assets/demineur.js", "assets/sudoku.js", "assets/tetris.js",
                "assets/echecs.js"]
    precache += [f"fiches/{f['slug']}.html" for f in fiches]
    h = hashlib.sha256()
    for u in precache:
        rel = {"./": "index.html", "fiches/": "fiches/index.html"}.get(u, u)
        fpath = ROOT / rel
        h.update(u.encode())
        h.update(fpath.read_bytes() if fpath.exists() else b"")
    version = h.hexdigest()[:12]
    (ROOT / "sw.js").write_text(SW_TEMPLATE
        .replace("__VERSION__", version)
        .replace("__PRECACHE__", json.dumps(precache, ensure_ascii=False)),
        encoding="utf-8")
    (ROOT / ".nojekyll").write_text("", encoding="utf-8")
    print(f"OK : {len(fiches)} fiches, {len(urls)} URL au sitemap")

if __name__ == "__main__":
    build()
