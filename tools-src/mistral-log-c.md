# Journal Mistral — modules interactifs AlexandrIcam (lot C)

Date : 2026-12-22. Aucune donnée personnelle envoyée.

| Appel | Modèle | Objet | Tokens (stderr du helper) |
|---|---|---|---|
| 1 | codestral-latest | Vérification des formules de flexion (3 cas) et rendements Otto/Diesel | `[mistral codestral-latest prompt=119 completion=238 total=357 finish=stop]` |

Total : **357 tokens** (119 prompt + 238 completion), 1 appel, succès.

## Usage fait de la réponse

- Confirmé : console δ=PL³/(3EI), M=PL ; appuis centrale δ=PL³/(48EI), M=PL/4 ;
  appuis répartie M=qL²/8.
- **Corrigé avant usage** (réponse Mistral fausse/incomplète) :
  - flèche répartie : Mistral donnait qL⁴/(384EI), la formule exacte est
    **5qL⁴/(384EI)** — c'est celle codée et testée ;
  - Otto/Diesel : notation confondue chez Mistral ; codé les formules
    standards η_Otto = 1 − r^(1−γ) et
    η_Diesel = 1 − (ρ^γ − 1)/(γ(ρ − 1)·r^(γ−1)), ρ = 2 par défaut.
- Le code des trois modules a été écrit et testé localement (Node),
  Mistral n'a servi que de contre-vérification de formules.
