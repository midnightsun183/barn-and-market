# Security TODO

## P1: before go-live

- [x] ~~Review the Release 2 changes~~: done 2026-12-18 by hand, no vulnerabilities found (`REVIEW-LOG.md`). Run `/security-review` again before each release, from inside the repo.
- [ ] **Fix the terser advisory** (GHSA-6jpm-p5cq-9q44). Add `"pnpm": { "overrides": { "terser": ">=5.51.3" } }` to the root `package.json`, or update vitest/vite once a release pulls in a fixed terser. Then run `pnpm install` and `pnpm audit`. This needs approval to change dependencies.
- [ ] **Add `pnpm audit --audit-level=high` to `.github/workflows/check.yml`**, so a new high or critical advisory fails CI.

## P2

- [ ] Move `payment_note` out of the publicly readable `seller_accounts` table, or revoke that column from `app_reader`. Today it's kept private only by application code (review 2026-12-18, note 1).
- [ ] Cap open reservations per shopper per farm, to stop one account holding all of a farm's stock (note 2).
- [ ] In `updateReservationAction`, call `revalidatePath()` only after the command succeeds (note 3).
- [ ] Turn on Dependabot (or Renovate) security updates on the GitHub repo.
- [ ] Update vite to 8.4.4 or later the next time dependencies are updated (no advisory, just staying current).
- [ ] Never run a dev server with `--host` on an untrusted network, and never expose one through a tunnel. This covers Next.js and any future Vite or Expo tooling. Add this rule to `CLAUDE.md` conventions.
- [ ] Check the security headers (CSP, HSTS, frame-ancestors) and Turnstile on the public forms before go-live. See spec section 2.15.
