# Security

Security records for Barn & Market. Newest entries go at the top of each file.

| File | What it holds |
| --- | --- |
| `REVIEW-LOG.md` | Each security review: date, scope, method, findings, outcome |
| `DEPENDENCY-AUDIT.md` | CVE and advisory checks against the locked dependency versions |
| `UPDATES.md` | Security changes made to the code or dependencies, with the reason |
| `TODO.md` | Open security work, by priority |

Conventions:

- Dates are absolute (YYYY-MM-DD).
- Cite advisories by GHSA ID, plus the CVE when one exists. Some advisories have no CVE, so the GHSA ID is the reliable reference.
- When a TODO is done, move it to `UPDATES.md` with the commit or PR that fixed it.
- Don't put secrets, tokens or real user data in these files.
