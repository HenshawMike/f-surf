# Deployment & Operations Runbook

## 1. Project setup

Create dev, staging and production Firebase projects. Enable only required services. Register separate web apps per environment. Configure authorized domains and authentication providers. Configure billing alerts before production traffic.

## 2. Repository and CI

- Commit lockfile, TypeScript strict config, Firebase config and Firestore rules/indexes.
- CI: install with frozen lockfile, lint, typecheck, unit tests, emulator integration tests, production build.
- Deploy dev on feature branches if desired; staging on main; production only from tagged/reviewed release.
- Require human approval for production deploy and rules changes.

## 3. Secrets

Use Google Cloud Secret Manager / Firebase Functions secrets for backend-only secrets (including `CLOUDINARY_API_SECRET`). Do not commit `.env` files. Provide `.env.example` with variable names and safe placeholders only. Rotate credentials if exposed. Paystack secret keys are not needed until payment phase.

## 4. Pre-release checklist

- [ ] University/canteen permission confirmed.
- [ ] Terms, privacy notice and support contact published.
- [ ] Initial canteen data verified by operators.
- [ ] Sign-in-first policy, campus verification and profile fields confirmed.
- [ ] New/returning profile routing and staff invitation paths tested.
- [ ] Rating/report privacy and moderation owners confirmed.
- [ ] Roles and assignments reviewed.
- [ ] Firestore rules deployed and emulator tests pass.
- [ ] Cloudinary credentials configured (API secret backend-only) and signed upload flow tested.
- [ ] Indexes deployed.
- [ ] App Check configured and rollout tested.
- [ ] Backups and restore procedure tested.
- [ ] Budget alerts and error alerts configured.
- [ ] Mobile browser smoke tests complete.
- [ ] Rollback plan and release owner identified.

## 5. Rollback

Frontend: redeploy previous known-good Hosting release. Functions: deploy previous compatible version or roll forward with a hotfix; avoid destructive schema changes. Rules: keep previous reviewed rules version in Git and redeploy only after confirming impact. Database: prefer additive migrations; export before destructive changes.

## 6. Incident response

For unauthorized access, exposed secrets, payment mismatch or data loss: disable affected privileged function/credential, preserve logs, assess scope, rotate secrets, notify responsible university/platform contacts, restore safely and document root cause. Define an incident owner and escalation contact before launch.
