# Journal des appels Mistral — lot A (15 fiches)

Modèle : `mistral-large-latest`, `--max-tokens 6000` à chaque appel. Aucune donnée personnelle ni secret dans les prompts (consignes de rédaction et données d'exercices uniquement).

| # | Objet | Tokens (prompt / completion / total) | Résultat |
|---|-------|----------------------------------------|----------|
| 1 | Groupe 1 : torseurs, statique-du-solide, rdm-traction-compression | 1671 / 6000 / 7671 | `finish=length`, sortie vide (budget consommé en raisonnement) |
| 2 | Groupe 2 : rdm-flexion, rdm-torsion, moments-quadratiques | 1727 / 6000 / 7727 | `finish=length`, sortie vide (idem) |
| 3 | Groupe 3 : dynamique-du-point, frottements, premier-principe | 1691 / 6000 / 7691 | `finish=length`, sortie vide (idem) |
| 4 | Groupe 1 relancé avec `--reasoning-effort low` | 1671 / 6000 / 7671 | `finish=length`, texte obtenu, dernière puce de la 3e fiche tronquée (complétée à la relecture) |
| 5 | Groupe 2 avec `--reasoning-effort low`, cible raccourcie à 620-780 mots/fiche | 1743 / 4163 / 5906 | `finish=stop`, complet mais fiches courtes (330-435 mots) |
| 6 | Groupe 3, mêmes réglages | 1707 / 3884 / 5591 | `finish=stop`, complet, fiches de 432-493 mots |
| 7 | Groupe 4 : second-principe, gaz-parfaits, cycles-moteurs-carnot | 1754 / 4290 / 6044 | `finish=stop`, complet, fiches de 515-628 mots |
| 8 | Groupe 5 : lois-de-kirchhoff, regime-sinusoidal-impedances, amplificateur-operationnel | 1783 / 5192 / 6975 | `finish=stop`, complet, fiches de 500-690 mots |

**Total : 55 276 tokens** (dont 23 089 tokens sur les 3 premiers appels sans sortie exploitable).

Les fiches sous 600 mots ont été étoffées et corrigées à la relecture par l'agent (voir rapport), sans appel Mistral supplémentaire.
