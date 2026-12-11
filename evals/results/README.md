# Skill Eval Results

Commit-stamped JSONL logs written by `npm run eval:grade` and `npm run eval:run`.
Each line records one graded run:

```json
{
  "timestamp": "2026-12-10T18:00:00.000Z",
  "commit": "a1b2c3d",
  "caseId": "1-landing-basic",
  "tier": 1,
  "agent": "manual",
  "passed": true,
  "score": { "passed": 12, "total": 12 },
  "durationMs": 4820,
  "checks": []
}
```

Compare runs over time as `skills/knobs/` evolves to measure pass rates by tier and catch regressions.
