# Journal Mistral — construction initiale AlexandrIcam (22 décembre 2026)

Total : **120 541 tokens** (lot A fiches méca/thermo/élec : 55 276 ; lot B fiches maths/physique/info : 64 908 ; lot C contre-vérification formules : 357).

Leçon apprise : mistral-large-latest sans réglage consomme tout le budget en raisonnement interne et rend une sortie vide ; --reasoning-effort low est indispensable pour la production de contenu. Environ 56 800 tokens ont été perdus sur ce premier passage.

Chaque fiche a été relue et corrigée avant publication ; le détail par appel est dans content/mistral-log-a.md, content/mistral-log-b.md et tools-src/mistral-log-c.md.

## Lot 2, 22 décembre 2026 (jeux, 30 fiches de plus, outils, recettes, polish)

Total lot 2 : **115 225 tokens** (jeux Codestral 8 019 ; fiches A sciences de l'ingénieur 36 838 ; fiches B maths/info 66 763 ; outils/recettes 3 605). Cumul projet : **235 766 tokens**.
Détail par appel : tools-src/mistral-log-jeux.md, content/mistral-log-c.md, content/mistral-log-d.md, tools-src/mistral-log-outils.md.
Leçons : --reasoning-effort low est rejeté en HTTP 400 par codestral et mistral-small via le helper (ne l'utiliser qu'avec mistral-large) ; les fiches maths/info du premier passage étaient trop courtes, un passage d'enrichissement a coûté 45 023 tokens. Chaque fiche relue et recalculée avant publication, erreurs Mistral corrigées (variance statistique, signe d'entropie, rotation Tetris, torseur 2D, etc.).

## Relecture complète des 60 fiches, 22 décembre 2026 soir

Le lot 2 couvrait déjà les 30 fiches supplémentaires (60 au total) et les jeux
Sudoku/Tetris/Échecs : au lieu de doubler, audit Mistral des 60 fiches existantes
(`mistral-large-latest`, `--reasoning-effort low`, température 0,1, groupes de 3),
chaque signalement revérifié par recalcul indépendant. Total : **133 928 tokens**
(lot 1 : 34 745 ; lot 2 : 33 212 ; lot 3 : 34 573 ; lot 4 : 31 398).
Détail : content/audit-2026-12-22-lot1.md à lot4.md.
Résultat : 54 fiches OK, 2 faux positifs Mistral écartés (premier-principe,
magnetisme), 6 fiches corrigées : rdm-flexion (facteurs à section égale),
gaz-parfaits (24 L → 25 L), rdm-torsion (r = D/2 arbre creux),
rdm-cisaillement (sens de l'erreur en double cisaillement),
logique-booleenne (exemple Karnaugh F/G), suites-et-series-numeriques
(d'Alembert avec valeur absolue).

## Lot 3, 22 décembre 2026 soir (revue de code jeux/outils/build)

Revue Mistral du code existant, chaque signalement revérifié par un agent
Muse : total **78 867 tokens** (sudoku+tetris 14 210 ; échecs 16 491,
appel bouclé finish=length, zéro point exploitable ; démineur+outils
20 358 ; recettes+favoris+app 16 832 ; build.py mistral-large
--reasoning-effort low 10 976). Codestral faible en revue (majorité de
faux positifs), mistral-large nettement meilleur sur build.py (6/8
confirmés). Les 3 bugs P1 corrigés ce soir (annuler échecs IA-blancs,
promotion+annuler, décocher « Mes fiches ») ont été trouvés pendant la
vérification Muse, pas par Mistral. Cumul projet : **448 561 tokens**
(235 766 lots 1-2 + 133 928 relecture 60 fiches + 78 867 lot 3).
