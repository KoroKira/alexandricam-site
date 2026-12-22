# Journal Mistral — lot OUTILS + RECETTES + POLISH

Helper : `python3 ~/workspace/custom-connectors/custom.mistral/bin/mistral_chat.py`
Aucune donnée personnelle ni secret envoyés (maths et recettes génériques).

| # | Modèle | Objet | Prompt | Completion | Total | Résultat |
|---|--------|-------|--------|------------|-------|----------|
| 0 | codestral-latest + mistral-small-latest | mêmes prompts avec `--reasoning-effort low` | — | — | 0 | HTTP 400 sur les deux (option non acceptée par ces modèles via ce helper), relancés sans |
| 1 | codestral-latest | définitions/cas limites stats, trinôme, torseur, 1 exemple chiffré chacun | 244 | 1243 | 1487 | Utilisé comme relecture ; son exemple torseur 2D était faux (moment traité en vecteur 2D), remplacé par des exemples 3D vérifiés à la main et testés |
| 2 | mistral-small-latest | 8 idées de recettes étudiantes chiffrées | 325 | 1793 | 2118 | Idées reprises en partie (soupe lentilles, shakshuka via omelette épinards écartée, porridge, mug cake) ; prix, sommes et étapes réécrits et vérifiés par script (ses totaux et prix d'huile ne tenaient pas, poulet micro-ondes écarté) |

Total lot : 3605 tokens (569 prompt + 3036 completion), 2 appels réussis.
Tout le code et tous les chiffres livrés ont été relus et testés
(`node test-outils.js` vert) ; rien n'est repris tel quel de Mistral.
