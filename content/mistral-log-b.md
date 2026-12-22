# Journal Mistral — lot B (15 fiches)

Modèle : `mistral-large-latest`, via `mistral_chat.py chat --max-tokens 6000`. Aucune donnée personnelle ni secret dans les prompts (sujets de cours uniquement).

## Appels perdus (raisonnement interne, sortie vide)

Premier passage sans `--reasoning-effort` : le modèle a consommé les 6000 tokens en raisonnement interne, `finish=length`, fichiers de sortie vides. Cause identifiée par un appel test, puis relance avec `--reasoning-effort low`.

| Appel | Objet | Tokens (prompt / completion / total) |
|---|---|---|
| 1 | derivees-primitives, developpements-limites, matrices-determinants | 668 / 6000 / 6668 |
| 2 | espaces-vectoriels, equations-differentielles, probabilites-discretes | 646 / 6000 / 6646 |
| 3 | integrales-doubles, optique-geometrique, electrocinetique | 709 / 6000 / 6709 |
| 4 | magnetisme, ondes, mecanique-des-fluides | 726 / 6000 / 6726 |
| 5 | complexite-algorithmique, structures-de-donnees, python-pour-l-ingenieur | 722 / 6000 / 6722 |
| test | phrase de test, `--reasoning-effort low`, max-tokens 500 | 22 / 205 / 227 |
| test | phrase de test, `--reasoning-effort none` (rejeté, HTTP 400, aucun token facturé visible) | — |

Sous-total perdu : 33 471 + 227 = 33 698 tokens.

## Appels utiles (`--reasoning-effort low`)

| Appel | Objet | Tokens (prompt / completion / total) | Fin |
|---|---|---|---|
| 1 | derivees-primitives, developpements-limites, matrices-determinants | 668 / 5540 / 6208 | stop |
| 2 | espaces-vectoriels, equations-differentielles, probabilites-discretes | 646 / 6000 / 6646 | length (probabilites-discretes tronquée, complétée à la relecture) |
| 3 | integrales-doubles, optique-geometrique, electrocinetique | 709 / 4728 / 5437 | stop |
| 4 | magnetisme, ondes, mecanique-des-fluides | 726 / 5664 / 6390 | stop |
| 5 | complexite-algorithmique, structures-de-donnees, python-pour-l-ingenieur | 722 / 5807 / 6529 | stop |

Sous-total utile : 31 210 tokens.

## Total

33 698 + 31 210 = **64 908 tokens** (dont 33 698 perdus sur le premier passage sans réglage du raisonnement).
