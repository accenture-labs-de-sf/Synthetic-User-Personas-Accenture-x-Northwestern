# Research handoff for Adolfo and the Accenture team

Can an emotional trajectory change what a synthetic user tells a product team? In this study, grounding sometimes surfaced a condition for adoption, a reason to walk away, or a specific design change. The effect depended on the question, the trajectory, and the criterion being scored. The practical use is to identify hypotheses worth testing with real users.

Start with the [Analysis dashboard](https://capstone-experimentstudio.vercel.app/experiment-studio.html#analysis) for the findings. Use the [evaluation snapshot](../v3_conversation_loop_evaluation/experiment_studio/exports/README.md) for counts and the [final rubric](../v3_conversation_loop_evaluation/experiment_studio/judge_rubric.md) for score definitions. All three have copies on Accenture’s `main` branch, including the [dashboard analysis](../v3_conversation_loop_evaluation/experiment_studio/analysis/index.html). The saved evidence can be read offline without API keys or Firebase access.

## What was compared

Five synthetic persona identities from NVIDIA Nemotron were each represented by three biography variants. Each variant answered seven questions for each of four products. The baseline received the biography alone. Eight grounded conditions used four emotional trajectories derived from CMU-MOSEI recordings, each delivered through brief or detailed cues. This produced 540 interviews and 3,780 answers. The three biographies for a person are variants of the same identity. The four trajectories are distinct from the eight grounding conditions.

The final Claude and GPT judges scored seven common criteria. Three are especially relevant to product decisions: **specificity** asks how concrete the answer is, **product insight** asks what the team can learn about a design decision, and **user consequence** asks what happens to the user or someone affected. A separate pass evaluates how the answer follows its assigned journey. Keep the judge, criterion, and scoring pass attached to each result.

## One finding you can trace to the answers

Mental wellness Q3 asks what someone would do if none of the check-in labels fit. With Filomena’s full biography, the baseline says she would pick the closest label and wants room to explain. With detailed cues from trajectory C2, she wants to know **how the app will use that explanation before she gives it**. That gives the team a concrete design question: would explaining the use of the information at the point of disclosure change willingness to share?

| Final judge | Specificity | Product insight | User consequence |
|---|---:|---:|---:|
| Claude | 2 → 3 | 2 → 3 | 2 → 2 |
| GPT | 3 → 3 | 3 → 3 | 2 → 3 |

Scores run from baseline to grounded on the 0–3 scale. Both judges picked up a gain, but on different criteria. To reproduce this example, look up `S4_wellness_text_only_full#2` and `C2_wellness_fine_full#2` in the [comparison CSV](../v3_conversation_loop_evaluation/experiment_studio/exports/experiment-studio-comparison-all-evaluators.csv). The example illustrates what changed in one answer pair. It does not establish that this trajectory is best across products.

## How to follow an answer through the repository

1. **Start with the denominator.** [Answer coverage](../v3_conversation_loop_evaluation/experiment_studio/exports/answer-coverage.csv) has one row for each of the 3,780 canonical answers. Use its `item` field to join the exports. The ID ends in a zero-based turn index, so `#2` means question 3.
2. **Read the actual words.** The [saved Studio HTML](../v3_conversation_loop_evaluation/experiment_studio/experiment-studio.html) embeds the interview data in `window.STUDIO_DATA`. Split the item ID at the last `#`, look up `sessions[run_id].turns[index]`, and read `question` and `reply`. Use the coverage CSV as the index because the embedded payload also has four legacy duplicate session IDs.
3. **Check what the judges rewarded.** The comparison CSV puts the judges side by side. The [rationale CSV](../v3_conversation_loop_evaluation/experiment_studio/exports/experiment-studio-new-rubric-rationales.csv) has one row per answer, final judge, and criterion, with status, rationale, and cited evidence. For individual human reviews, earlier Claude scores, Jev, or original notes and audit fields, use the [complete review archive](../v3_conversation_loop_evaluation/experiment_studio/exports/firebase-review-records.jsonl.gz). Decompress it and read one JSON object per evaluator–answer pair.
4. **Make matched comparisons.** Hold product, persona identity, biography variant, question, criterion, and judge fixed when comparing baseline with grounded answers. To isolate trajectory variation, also hold cue detail fixed. Use only pairs with numeric scores on both sides for a score difference. Report the number of eligible pairs and remember that several conditions share one baseline. To study variation in content, read the replies: equal scores can describe different concerns.

## Coverage and limits of the submitted evidence

The December 7, 2026 Firebase snapshot contains 3,542 answers scored by both final judges. Cash flow planning and sexual health each have 945 of 945 answers reviewed. Mental wellness has 819 of 945 and subscription management has 833 of 945. The remaining 238 answers have interview text and no saved review. Human reviewers covered 63 distinct answers, and Jev and the previous Claude judge each covered 140. Their results describe smaller subsets.

To reproduce the headline counts, read the coverage CSV from the repository root:

```python
import csv
from pathlib import Path

exports = Path("v3_conversation_loop_evaluation/experiment_studio/exports")
with (exports / "answer-coverage.csv").open() as source:
    answers = list(csv.DictReader(source))

assert len(answers) == len({row["item"] for row in answers}) == 3780
assert all(row["claude_new"] == row["gpt_new"] == row["any_review"] for row in answers)
assert sum(row["any_review"] == "1" for row in answers) == 3542
```

A present review can contain an inapplicable criterion or insufficient evidence. Preserve those statuses. When reporting a dashboard or poster figure, check its stated cohort and denominator before comparing it with the full snapshot. Synthetic answers suggest what users might care about. Establishing how often real users share a concern requires a separate user study.

For local setup, see the [Studio README](../v3_conversation_loop_evaluation/experiment_studio/README.md). For a presentation or client walkthrough, use the [final slides](../Behaviorally_Grounded_Synthetic_Personas_Final_Submission.pptx), [printable poster](../v3_conversation_loop_evaluation/experiment_studio/analysis/Behavioral-Grounding.pdf), and [submission links](final-submission-links.md). The committed snapshot is sufficient for analysis. Generating new interviews or submitting evaluations is a separate operation that can change the live workspace.
