# Firebase evaluation export

The December 7, 2026 snapshot contains saved evaluations for **3,542 of 3,780 canonical answers**. Both final-rubric judges cover the same answers. The remaining 238 answers have no saved review in this workspace.

| Product | Canonical answers | With a review | Without a review |
|---|---:|---:|---:|
| cash-flow-planning | 945 | 945 | 0 |
| mental-wellness | 945 | 819 | 126 |
| sexual-health | 945 | 945 | 0 |
| subscription-management | 945 | 833 | 112 |

| Evaluator | Distinct answers with a saved review |
|---|---:|
| Claude, final rubric | 3,542 |
| GPT, final rubric | 3,542 |
| Claude, previous rubric | 140 |
| Jev | 140 |
| Human reviewers combined | 63 |

A saved record can be partial, especially for human reviewers. A criterion marked inapplicable or lacking evidence has a recorded disposition and may have no numeric score.

- [Answer coverage](answer-coverage.csv) lists all 3,780 canonical answer IDs, including unevaluated answers. The flags indicate record presence. The human column counts individual review records.
- [Comparison](experiment-studio-comparison-all-evaluators.csv) gives one row per reviewed answer, using Studio’s human median and per-judge fields.
- [Scores](experiment-studio-scores-raw.csv) contains all 7,435 distinct evaluator–answer records in Studio’s CSV format.
- [Final-judge rationales](experiment-studio-new-rubric-rationales.csv) contains 70,840 criterion decisions, including status, notes and evidence where recorded.
- [Complete review records](firebase-review-records.jsonl.gz) preserves the original review fields for every evaluator, including human and legacy notes, evidence, flags, audit trails and timestamps where present. Decompress to read one JSON object per evaluator–answer pair.

The export used read-only requests. The document inventory and update timestamps matched before and after the read. Each exported review mapped to a canonical answer. The 280 extra copies across Firebase documents were identical to their counterparts. The archive lists every source document for each review. No missing scores or rationales were generated.
