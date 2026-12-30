# Security Model — f-surf

## 1. Authorization matrix

| Action | Student | Lecturer | Canteen staff | Admin |
|---|---:|---:|---:|---:|
| Read published menu (signed in) | Yes | Yes | Yes | Yes |
| Vote on eligible item | Yes | Yes | Policy-defined | Policy-defined |
| Submit listing report | Yes | Yes | Optional | Yes |
| Manage assigned canteen menu | No | No | Yes | Yes |
| View assigned-canteen aggregate feedback | No | No | Yes | Yes |
| Manage canteen records/categories | No | No | No | Yes |
| Assign staff / roles | No | No | No | Yes |
| Moderate reports | No | No | No | Yes |
| Read audit logs | No | No | No | Yes |

Campus verification policy may further restrict selected actions. Use least privilege and document the policy before launch.

## 2. Security principles

- Deny by default.
- Require a valid Firebase Auth identity and active account for protected app access.
- Treat profile `accountType` as display data only; privileged role comes from trusted claims/access records.
- Check staff canteen assignment on every write and sensitive read.
- Validate every field and allowed state transition.
- Prevent changes to ownership fields (`canteenId`, `createdBy`, `createdAt`) during routine staff updates.
- Clients cannot edit roles, assignments, rating summaries, reports' moderation fields or audit logs.
- Use App Check, rate limits, monitoring and abuse review as supplementary layers.

## 3. Illustrative Firestore Rules

The snippet below is a conceptual starting point, **not a complete deployable security policy**. The exact fields, claims and query shapes must match the final schema and be tested in Firebase Emulator Suite. The example assumes server-issued claims `role` and `canteenIds`. If a server-managed access document is used instead, adjust and test the rules accordingly.

```rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function activeAccount() {
      return signedIn() && request.auth.token.disabled != true;
    }
    function isAdmin() {
      return activeAccount() && request.auth.token.role == 'admin';
    }
    function isStaffFor(canteenId) {
      return activeAccount()
        && request.auth.token.role == 'canteen_staff'
        && canteenId in request.auth.token.canteenIds;
    }

    match /users/{uid} {
      allow read: if activeAccount() && request.auth.uid == uid;
      allow create: if activeAccount()
        && request.auth.uid == uid
        && request.resource.data.keys().hasOnly([
          'uid', 'fullName', 'accountType', 'departmentId', 'level',
          'phoneNumber', 'phoneVerified', 'profileCompleted',
          'campusVerificationStatus', 'accountStatus', 'createdAt', 'updatedAt'
        ])
        && request.resource.data.accountStatus == 'active';
      allow update: if activeAccount()
        && request.auth.uid == uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly([
          'fullName', 'departmentId', 'level', 'phoneNumber', 'updatedAt'
        ]);
      allow delete: if false;
    }

    match /menuItems/{itemId} {
      allow read: if activeAccount() && (
        resource.data.status == 'published'
        || isAdmin()
        || isStaffFor(resource.data.canteenId)
      );
      // Prefer callable functions for publication and sensitive edits.
      allow create, update, delete: if false;
    }

    match /menuItems/{itemId}/ratings/{uid} {
      allow read: if activeAccount() && request.auth.uid == uid;
      // Vote mutations go through submitFoodRating callable function.
      allow write: if false;
    }

    match /canteens/{canteenId} {
      allow read: if activeAccount() && resource.data.status == 'active';
      allow write: if false;
    }

    match /userAccess/{uid} {
      allow read: if activeAccount() && (request.auth.uid == uid || isAdmin());
      allow write: if false;
    }

    match /staffAssignments/{id} {
      allow read: if isAdmin();
      allow write: if false;
    }

    match /listingReports/{id} {
      allow create: if activeAccount()
        && request.resource.data.reporterUid == request.auth.uid;
      allow read, update, delete: if isAdmin();
    }

    match /auditLogs/{id} {
      allow read: if isAdmin();
      allow write: if false;
    }
  }
}
```

Important: Firestore Rules are not filters. Query constraints must ensure every possible result satisfies the rule. Server SDK operations bypass Firestore Rules, so Cloud Functions must perform their own authorization and validation.

## 4. Security checklist

- [ ] Admin roles assigned only by trusted Admin SDK operation.
- [ ] Staff canteen assignment checked on every management operation.
- [ ] Disabled/suspended status enforced in Functions and Rules.
- [ ] Student/lecturer verification policy implemented consistently.
- [ ] Profile updates allow only expected personal fields.
- [ ] Client cannot write rating aggregate or moderation fields.
- [ ] App Check configured and observed before enforcement rollout.
- [ ] Cloudinary signed upload authorization, file type/size/folder restrictions tested; `CLOUDINARY_API_SECRET` kept server-only.
- [ ] Rate limits for reports, votes and expensive operations.
- [ ] No secrets in Git, browser bundle or logs.
- [ ] Privileged operations audited.
- [ ] Emulator security tests run in CI.
- [ ] Backup restoration and credential rotation procedures tested.

## 5. Privacy and governance

Collect only data required to operate f-surf. Keep phone numbers and private profile fields owner-only by default. Staff see aggregate ratings, not named votes. Define retention for profiles, reports and audit records. Publish privacy notice, terms and a support contact. Confirm university approval to use AJU branding and review applicable Nigerian data-protection obligations with qualified counsel/privacy support; this engineering document is not legal advice.
