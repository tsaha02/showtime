# DevOps Journal

Write one entry per working session, newest at the bottom. Be specific:
copy the exact commands and the exact error messages. These details are
what you'll be asked about in reviews and interviews.

**Never paste secrets here** (passwords, keys, tokens, connection
strings with passwords). Write `<redacted>` instead.

---

## Entry template (copy this for each session)

```
## YYYY-MM-DD: Phase N: <short title>

**Goal for today:**

**What I did:**
1.
2.

**Commands I ran (and what each one does):**
    <command>        # explanation

**What broke and how I fixed it:**
- Error:
- Cause:
- Fix:

**What I learned (in my own words):**

**Resources created in GCP (so I remember to clean up):**

**Cost so far (from the Billing page):** $

**Validation evidence (tests, logs, redacted screenshots, PR link):**

**Environment and data isolation checked:**

**Recovery/rollback tested and limitations:**

**Cleanup performed / resources still running:**

**Next step:**
```

---

## Progress tracker

| Phase | Topic | Status | Date done | PR |
|---|---|---|---|---|
| 0 | Tools, Linux/networking, cost controls, Git workflow | Not started | | |
| 1 | Docker | Not started | | |
| 2 | Docker Compose | Not started | | |
| 3 | CI + race/auth/booking tests | Not started | | |
| 4 | GCP foundations + Artifact Registry | Not started | | |
| 5 | VM + Nginx + HTTPS | Not started | | |
| 6 | Isolated data, Cloud SQL, secrets, restore + migration safety | Not started | | |
| 7 | Kubernetes locally | Not started | | |
| 8 | GKE routing/TLS, two-pod tests + recovery | Not started | | |
| 9 | CD with GitHub Actions | Not started | | |
| 10 | Terraform | Not started | | |
| 11 | Monitoring and alerts | Not started | | |
| 12 | Security hardening | Not started | | |
| 13 | Cutover and cleanup | Not started | | |

---

## Entries


## 2026-12-04: Documentation review (before Phase 0)

**Goal for today:** refine the learning plan before implementation.

**What changed:** added Linux/networking foundations, behavioural CI tests,
correct Socket.IO affinity requirements, staging/production data isolation,
health/shutdown checks, Redis/Spot failure exercises, safe migrations and
cutover, earlier observability, and explicit cost/recovery limitations.
Updated the companion PDF and current-deployment/interview documentation.

**What has not been completed:** no phase implementation or cloud setup
was performed. All phase statuses remain Not started.

**Resources created in GCP:** none during this documentation session.

**Cost so far:** not checked; no new cloud resources requested.

**Next step:** Phase 0, with the learner running commands and recording
actual results. Add the documentation commit/PR link when available.
