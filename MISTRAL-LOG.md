# Journal Mistral — construction initiale AlexandrIcam (22 décembre 2026)

Total : **120 541 tokens** (lot A fiches méca/thermo/élec : 55 276 ; lot B fiches maths/physique/info : 64 908 ; lot C contre-vérification formules : 357).

Leçon apprise : mistral-large-latest sans réglage consomme tout le budget en raisonnement interne et rend une sortie vide ; --reasoning-effort low est indispensable pour la production de contenu. Environ 56 800 tokens ont été perdus sur ce premier passage.

Chaque fiche a été relue et corrigée avant publication ; le détail par appel est dans content/mistral-log-a.md, content/mistral-log-b.md et tools-src/mistral-log-c.md.

## Lot 2, 22 décembre 2026 (jeux, 30 fiches de plus, outils, recettes, polish)

Total lot 2 : **115 225 tokens** (jeux Codestral 8 019 ; fiches A sciences de l'ingénieur 36 838 ; fiches B maths/info 66 763 ; outils/recettes 3 605). Cumul projet : **235 766 tokens**.
Détail par appel : tools-src/mistral-log-jeux.md, content/mistral-log-c.md, content/mistral-log-d.md, tools-src/mistral-log-outils.md.
Leçons : --reasoning-effort low est rejeté en HTTP 400 par codestral et mistral-small via le helper (ne l'utiliser qu'avec mistral-large) ; les fiches maths/info du premier passage étaient trop courtes, un passage d'enrichissement a coûté 45 023 tokens. Chaque fiche relue et recalculée avant publication, erreurs Mistral corrigées (variance statistique, signe d'entropie, rotation Tetris, torseur 2D, etc.).
