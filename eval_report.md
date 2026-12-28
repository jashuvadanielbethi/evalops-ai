# EvalOps AI — LLM Evaluation Pipeline

| Version | Run | Accuracy | Pass | Compliance | Relevance | Mean µs | Est. USD | Gate |
|---|---|---|---|---|---|---|---|---|
| v1 Strict Policy | #7 | 72.0% | 68.0% | 72.0% | 68.0% | 1.171 | 0.000425 | Fail |
| v2 Balanced Policy | #8 | 90.0% | 90.0% | 98.0% | 90.0% | 16.313 | 0.000429 | Pass |

Accuracy threshold 85%. Cost models equivalent API usage. Local inference has no API fee.

## Run #8 · 2026-12-28T07:36:33.558097+00:00

- RF-004 Wristwatch — Expected Approve, got Reject · Window expired instead of damage verified · Policy violation
- RF-011 Birthday cake — Expected Approve, got Clarify · Deadline unconfirmed instead of deadline missed
- RF-041 Glass set — Expected Partial, got Review · Allocation unclear instead of partial loss
- RF-042 Notebook pack — Expected Partial, got Review · Allocation unclear instead of partial loss
- RF-044 Tool kit — Expected Partial, got Review · Allocation unclear instead of partial loss
