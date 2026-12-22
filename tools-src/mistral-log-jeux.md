# Journal Mistral — lot 2 AlexandrIcam, sous-lot jeux (2026-12-22)

Helper : `python3 ~/workspace/custom-connectors/custom.mistral/bin/mistral_chat.py chat`
Aucune donnée personnelle ni secret dans les prompts (que des specs de jeux).

| # | Modèle | Objet | Prompt | Complétion | Total | Résultat |
|---|--------|-------|--------|------------|-------|----------|
| 1-3 | codestral-latest | sudoku / tetris / échecs, avec `--reasoning-effort low` | — | — | — | HTTP 400 (option non supportée par codestral), aucun usage retourné |
| 4 | codestral-latest | logique sudoku (comptage MRV, résolution, génération) | 162 | 2 313 | 2 475 | relu, réécrit en version masques de bits (plus rapide, indices incohérents détectés) |
| 5 | codestral-latest | logique tetris (formes, collision, rotation, lignes) | 209 | 2 352 | 2 561 | relu : bug trouvé, sa `essayerRotation` ne tournait pas la pièce ; formes 4×4 remplacées par matrices minimales |
| 6 | codestral-latest | échecs (évaluation + minimax alpha-bêta) | 221 | 2 762 | 2 983 | relu : tables positionnelles classiques remplacées par des bonus maison simples, minimax réécrit avec gestion mat/pat |

**Total mesuré : 592 tokens de prompt + 7 427 de complétion = 8 019 tokens.**
Tout le code livré a été relu, réécrit et testé sous Node (`test-jeux.js`, 25/25).
