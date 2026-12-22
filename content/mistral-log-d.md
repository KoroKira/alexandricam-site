# Journal Mistral — lot D (15 fiches maths/info)

Modèle : `mistral-large-latest`, via `mistral_chat.py chat --reasoning-effort low`. Aucune donnée personnelle ni secret dans les prompts (sujets de cours uniquement, exemples chiffrés imposés dans le prompt puis recalculés indépendamment en Python à la relecture).

## Premier passage (rédaction, max-tokens 7000, temperature 0.3)

Fiches correctes mais trop courtes (304 à 574 mots contre 622 à 937 visés).

| Appel | Objet | Tokens (prompt / completion / total) | Fin |
|---|---|---|---|
| 1 | series-de-fourier, transformee-de-laplace, changement-de-base-matrices | 904 / 2973 / 3877 | stop |
| 2 | suites-et-series-numeriques, fonctions-de-plusieurs-variables, probabilites-continues | 844 / 4142 / 4986 | stop |
| 3 | regression-lineaire-moindres-carres, nombres-complexes, trigonometrie-formules | 832 / 3707 / 4539 | stop |
| 4 | graphes-parcours, recursivite-et-diviser-pour-regner, bases-de-donnees-sql | 890 / 2946 / 3836 | stop |
| 5 | logique-booleenne, analyse-dimensionnelle, signaux-et-systemes | 796 / 3706 / 4502 | stop |

Sous-total : 21 740 tokens.

## Deuxième passage (enrichissement, max-tokens 8000, temperature 0.3)

Réécriture enrichie à nombres imposés inchangés. L'appel 2 a fini en `length` : fonctions-de-plusieurs-variables tronquée dans les erreurs classiques (complétée à la relecture) et probabilites-continues absente de la sortie (version du premier passage enrichie à la relecture).

| Appel | Objet | Tokens (prompt / completion / total) | Fin |
|---|---|---|---|
| 1 | series-de-fourier, transformee-de-laplace, changement-de-base-matrices | 3151 / 3936 / 7087 | stop |
| 2 | suites-et-series-numeriques, fonctions-de-plusieurs-variables, probabilites-continues | 4477 / 8000 / 12477 | length (voir ci-dessus) |
| 3 | regression-lineaire-moindres-carres, nombres-complexes, trigonometrie-formules | 3619 / 4818 / 8437 | stop |
| 4 | graphes-parcours, recursivite-et-diviser-pour-regner, bases-de-donnees-sql | 3119 / 5246 / 8365 | stop |
| 5 | logique-booleenne, analyse-dimensionnelle, signaux-et-systemes | 3966 / 4691 / 8657 | stop |

Sous-total : 45 023 tokens.

## Total

21 740 + 45 023 = **66 763 tokens**.
