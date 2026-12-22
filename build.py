#!/usr/bin/env python3
"""Générateur statique AlexandrIcam. Usage : python3 build.py
Lit content/fiches/*.html + content/fiches-meta-*.json + tools-src/*,
écrit le site complet à la racine du repo (GitHub Pages, chemins relatifs)."""
import html, json, shutil, pathlib, datetime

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
    for f in fiches:
        body = ROOT / "content" / "fiches" / f"{f['slug']}.html"
        f["body"] = body.read_text(encoding="utf-8") if body.exists() else ""
    fiches = [f for f in fiches if f["body"].strip()]
    order = {m: i for i, (m, _) in enumerate(MATIERES)}
    fiches.sort(key=lambda f: (order.get(f["matiere"], 99), f["titre"]))
    return fiches

NAV = [("Fiches", "fiches/"), ("Outils", "outils.html"), ("Recettes", "recettes.html"),
       ("Jeux", "jeux.html"), ("Espace ICAM", "espace-icam.html"), ("Contribuer", "contribuer.html")]

def page(title, desc, body, depth=0, current="", noindex=False, extra_head=""):
    p = "../" * depth
    nav = "".join(
        f'<a href="{p}{href}"{" aria-current=\"page\"" if label == current else ""}>{label}</a>'
        for label, href in NAV)
    robots = '<meta name="robots" content="noindex,nofollow">' if noindex else ""
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · AlexandrIcam</title>
<meta name="description" content="{esc(desc)}">
{robots}
<link rel="icon" href="{p}favicon.svg" type="image/svg+xml">
<link rel="manifest" href="{p}manifest.webmanifest">
<link rel="stylesheet" href="{p}assets/style.css">
<link rel="stylesheet" href="{p}assets/print.css" media="print">
{extra_head}
</head>
<body>
<header class="site"><div class="wrap">
<a class="logo" href="{p}index.html"><span class="mono">A</span>AlexandrIcam</a>
<nav class="main">{nav}</nav>
<form class="searchbox searchbox-head" action="{p}fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
</div></header>
<main class="wrap">
{body}
</main>
<footer class="site"><div class="wrap">
<p>AlexandrIcam est né en 2023 dans une promo d'étudiants ingénieurs qui partageaient leurs fiches avant les DS. Il se transmet de promo en promo : écris une fiche, relis celle d'un autre, le site continue sans son fondateur.</p>
<p>Site étudiant non officiel, sans affiliation avec l'ICAM. Les fiches publiques sont originales et relues ; les documents réservés aux étudiants ICAM vivent dans l'espace privé, sans publicité.</p>
<nav>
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

def build():
    fiches = load_fiches()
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
<p class="baseline">Fiches, outils et recettes, par des étudiants, pour des étudiants.</p>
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
        body), encoding="utf-8")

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
<span class="muted small" id="cat-compteur"></span>
</div>
<ul class="rows" id="cat-liste">{rows}</ul>
<p class="muted" id="cat-vide" hidden>Aucune fiche ne correspond. Essaie un autre mot, ou propose la fiche manquante via <a href="../contribuer.html">Contribuer</a>.</p>
{PUB}
"""
    (ROOT / "fiches").mkdir(exist_ok=True)
    (ROOT / "fiches" / "index.html").write_text(page(
        "Catalogue des fiches", "Toutes les fiches AlexandrIcam, filtrables par matière et niveau.",
        body, depth=1, current="Fiches"), encoding="utf-8")

    # --- Pages fiches
    for i, f in enumerate(fiches):
        urls.append(f"fiches/{f['slug']}.html")
        prev = fiches[i - 1] if i > 0 else None
        nxt = fiches[i + 1] if i + 1 < len(fiches) else None
        nav_bas = '<ul class="rows">'
        if prev: nav_bas += f'<li><a href="{prev["slug"]}.html">← {esc(prev["titre"])}</a><span class="meta">Fiche précédente</span></li>'
        if nxt: nav_bas += f'<li><a href="{nxt["slug"]}.html">{esc(nxt["titre"])} →</a><span class="meta">Fiche suivante</span></li>'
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
        (ROOT / "fiches" / f"{f['slug']}.html").write_text(page(
            f["titre"], f["resume"], body, depth=1, current="Fiches"), encoding="utf-8")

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
        body, current="Outils",
        extra_head='<script src="assets/outils.js" defer></script>'), encoding="utf-8")

    body = f"""
<h1>Recettes étudiantes</h1>
<p class="muted">Des plats qui tiennent au ventre, prix par portion estimé, liste de courses cumulable.</p>
{frag('recettes.html-fragment.html')}
{PUB}
"""
    (ROOT / "recettes.html").write_text(page("Recettes étudiantes",
        "Recettes pas chères pour étudiants, prix par portion et liste de courses cumulable.",
        body, current="Recettes",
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
        body, current="Jeux",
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
<tr><th>Année</th><th>Filière</th><th>Contenu prévu</th></tr>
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
        body, current="Contribuer"), encoding="utf-8")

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
        "Mentions légales d'AlexandrIcam, site étudiant non officiel.", body), encoding="utf-8")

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
        "Aucun tracker, aucun cookie de mesure sur cette version d'AlexandrIcam.", body), encoding="utf-8")

    body = """
<h1>Page introuvable</h1>
<p>Cette fiche n'existe pas, ou elle a déménagé. Repasse par le <a href="index.html">catalogue</a> ou cherche directement :</p>
<form class="searchbox" action="fiches/" method="get" role="search">
<input type="search" name="q" placeholder="Chercher une fiche…" aria-label="Chercher une fiche">
<button type="submit">Chercher</button>
</form>
"""
    (ROOT / "404.html").write_text(page("Page introuvable", "Cette page n'existe pas sur AlexandrIcam.", body), encoding="utf-8")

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
        f"User-agent: *\nAllow: /\nDisallow: /espace-icam.html\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
    (ROOT / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<rect x="4" y="4" width="56" height="56" fill="#faf6ef" stroke="#a63d2a" stroke-width="5"/>'
        '<text x="32" y="45" font-family="Georgia,serif" font-size="38" font-weight="bold" '
        'fill="#a63d2a" text-anchor="middle">A</text></svg>', encoding="utf-8")
    (ROOT / "manifest.webmanifest").write_text(json.dumps({
        "name": "AlexandrIcam", "short_name": "AlexandrIcam", "lang": "fr",
        "start_url": ".", "display": "standalone",
        "background_color": "#faf6ef", "theme_color": "#a63d2a",
        "icons": [{"src": "favicon.svg", "sizes": "any", "type": "image/svg+xml"}],
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    (ROOT / ".nojekyll").write_text("", encoding="utf-8")
    print(f"OK : {len(fiches)} fiches, {len(urls)} URL au sitemap")

if __name__ == "__main__":
    build()
