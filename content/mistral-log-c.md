# Journal des appels Mistral — lot C (15 fiches, sous-lot FICHES A du lot 2)

Modèle : `mistral-large-latest` avec `--reasoning-effort low`, `--max-tokens 8000` à chaque appel, 3 fiches par appel. Aucune donnée personnelle ni secret dans les prompts (consignes de rédaction et données d'exercices uniquement). Les 5 appels se sont terminés en `finish=stop`, aucune fiche tronquée.

| # | Objet | Tokens (prompt / completion / total) | Résultat |
|---|-------|----------------------------------------|----------|
| 1 | mecanique-des-fluides-bernoulli, vibrations-systemes-masse-ressort, cinematique-du-solide | 821 / 6995 / 7816 | `finish=stop`, complet |
| 2 | rdm-cisaillement, induction-electromagnetique, interferences-diffraction | 782 / 7889 / 8671 | `finish=stop`, complet (fiche cisaillement raccourcie à la relecture : 1011 → 825 mots) |
| 3 | transfert-thermique-conduction, machines-thermiques-reelles, changements-de-phase | 797 / 6352 / 7149 | `finish=stop`, complet |
| 4 | air-humide-psychrometrie, circuits-rc-rl-transitoires, puissance-electrique-triphase | 813 / 5806 / 6619 | `finish=stop`, complet |
| 5 | diodes-transistors-bases, statistiques-descriptives, algorithmes-de-tri | 729 / 5854 / 6583 | `finish=stop`, complet |

**Total : 36 838 tokens** (3 942 prompt / 32 896 completion).

Relecture par l'agent : chaque exemple chiffré et chaque exercice recalculés indépendamment (Python). Corrections notables : variance de l'exemple de statistiques (5,75 → 5,5, écart-type 2,40 → 2,35 : un écart à la moyenne était faux), signe du bilan d'entropie (machines thermiques), formule de ζ présentée à tort comme fausse dans les erreurs classiques (vibrations), orientation du diagramme psychrométrique rendue indépendante des axes, « courbe de rosée » → « dôme de saturation », facteur d'erreur de préfixes RC/RL corrigé. Aucun appel Mistral supplémentaire pour ces corrections.
