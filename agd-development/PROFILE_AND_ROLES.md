# Profiles, Roles & Access Boundaries

## 1. Separate authentication, profile and authorization

These are different concerns:

- **Authentication:** Firebase proves which account is signed in (`uid`).
- **Profile:** name, department, level and phone/contact preferences.
- **Authorization:** what the account is allowed to do (student, lecturer, canteen staff, admin; canteen assignments).

Do not treat a user-editable profile field as proof of authorization.

## 2. Recommended user profile

Logical document: `users/{uid}`.

```ts
 type UserProfile = {
   uid: string;
   fullName: string;
   accountType: 'student' | 'lecturer' | 'canteen_staff' | 'admin';
   departmentId?: string;
   level?: string; // student-specific; values come from approved AJU list
   phoneNumber?: string; // private; store normalized E.164 if collected
   phoneVerified?: boolean;
   profileCompleted: boolean;
   campusVerificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
   createdAt: Timestamp;
   updatedAt: Timestamp;
 };
```

The `accountType` shown above is a conceptual type. In production, role/privilege data should be protected by custom claims or trusted server-managed fields. A user may edit safe profile fields but cannot update privileged role values.

## 3. Conditional profile fields

### Student

- Full name: required.
- Department: required if campus directory validation is available.
- Level: include if students and canteens/admin have a real use for it; use a controlled list from AJU rather than inventing allowed values.
- Phone: requested in the initial product idea; make optional unless it is required for sign-in, recovery or a documented support workflow.

### Lecturer

- Full name: required.
- Department: recommended/required by campus policy.
- Level: do not show.
- Phone: optional unless justified.

### Canteen staff

- Full name: required.
- Work contact: only if necessary.
- Canteen assignment: created by admin/invitation, not typed freely as a privilege claim.
- Department/level: do not require unless operationally useful.

### Admin

- Created through a trusted process.
- No public role picker.
- Require strong authentication and periodic access review.

## 4. Profile completion logic

A profile is complete only when all fields required for that account type and campus policy are valid. Keep the required-field policy in a shared schema so the frontend and backend do not disagree.

Suggested fields:
- `profileCompleted` (boolean, set by trusted validation or carefully guarded update logic).
- `campusVerificationStatus` (separate from profile completion).

A profile can be complete while campus verification is pending. This allows the product to route the user to the feed immediately while deciding which high-trust interactions require verification.

## 5. Campus verification decision

Before production, decide how AJU affiliation is established:

- Approved institutional sign-in or email domain, if AJU provides one.
- Admin verification against an authorized roster.
- A time-limited campus invitation code, with abuse controls.
- Another institution-approved process.

Do not assume an email suffix proves current enrollment or employment unless AJU confirms that policy. Do not collect student ID cards or identity documents casually; that creates a sensitive-data and retention obligation.

If the initial release uses self-declaration, label it as such internally and compensate with abuse controls. Decide whether unverified accounts can rate or report.

## 6. Authorization matrix

| Action | Student | Lecturer | Assigned staff | Admin |
|---|---:|---:|---:|---:|
| Read published menus | Yes | Yes | Yes | Yes |
| Search/filter | Yes | Yes | Yes | Yes |
| Rate eligible item | Policy-controlled | Policy-controlled | Policy-controlled; own-canteen restriction recommended | Policy-controlled |
| Report listing | Yes | Yes | Yes | Yes |
| Create/edit own canteen menu | No | No | Yes, assigned canteen only | Yes |
| Change price/availability | No | No | Yes, assigned canteen only | Yes |
| Assign staff to canteen | No | No | No | Yes |
| Grant admin | No | No | No | Trusted provisioning only |
| View individual voter identity | No | No | No | Only if a documented moderation need and privacy policy allow; never for routine dashboard use |
| View all campus reports | No | No | No | Yes |

## 7. Phone number privacy

- Never show phone numbers on food cards, public profiles or canteen dashboards.
- Restrict reads to the account owner and authorized backend functions.
- Do not expose phone numbers in logs, analytics events or error traces.
- If phone is not used by V1, consider omitting it from mandatory onboarding and collecting it later when a clear use case exists.

## 8. Account lifecycle

Support:
- Profile edit.
- Sign out.
- Re-authentication for sensitive actions.
- Account disable/suspension.
- Staff assignment removal and immediate privilege revocation.
- Admin role review and emergency lockout procedure.
- Account deletion and retention policy, subject to legal and operational requirements.

## 9. Security rules principles

- Users can read/update only permitted profile fields on their own user document.
- `role`, `accountType` when used for authorization, `canteenIds`, `isAdmin`, `createdBy`, `verificationStatus` and moderation fields are backend/admin controlled.
- Staff write access is constrained to explicit assigned canteen IDs.
- Firestore rules must enforce authorization even if the frontend hides restricted buttons.
- Test the rules in Firebase Emulator Suite, including malicious direct API calls.
