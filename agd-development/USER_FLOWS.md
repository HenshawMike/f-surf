# User Flows — f-surf

## 1. Primary navigation model

```mermaid
flowchart TD
    A[Open f-surf] --> B{Authenticated?}
    B -- No --> C[Welcome / Sign in]
    C --> D[Firebase Authentication]
    D --> E{Authentication successful?}
    E -- No --> C
    E -- Yes --> F{Profile complete?}
    B -- Yes --> F
    F -- No --> G[Profile setup]
    G --> H{Profile valid and saved?}
    H -- No --> G
    H -- Yes --> I[Food discovery feed]
    F -- Yes --> I
    I --> J[Search / Filter / Food detail]
    I --> K[Rate current food item]
    I --> L[Report a listing problem]
```

## 2. New student or lecturer

### Screen A — Welcome / sign in

Purpose: establish identity before app access.

Required UI:
- f-surf wordmark and short value statement.
- Primary action: “Sign in”.
- Secondary action: “Create account” (or a unified provider button if the selected auth provider supports account creation automatically).
- Clear note that the service is for the AJU campus community.
- Links to Terms and Privacy Notice.

Do not assume an AJU email domain, student portal SSO or phone-auth policy exists. Confirm the identity method before implementation. Firebase Authentication provider can be email/password, phone OTP or an approved institutional provider; the choice is a product/security decision.

### Screen B — Authentication

- Existing users authenticate with the selected provider.
- New users create their Firebase Auth identity.
- Show progress, invalid credentials, expired OTP, rate limit, offline and retry states.
- Never store plaintext passwords in Firestore.

### Screen C — Profile setup

Recommended short sequence:

1. **About you:** full name and account type (student or lecturer).
2. **Campus details:** department and level only when relevant to the selected account type.
3. **Contact:** phone number, with a clear explanation of why it is requested and who can see it.
4. **Finish:** privacy acknowledgment and “Continue to f-surf”.

The form should be one screen with conditional fields if it remains short; split into steps only if mobile usability testing shows the single screen is crowded. Preserve entered values if validation fails.

### Profile field behaviour

| Field | Student | Lecturer | Canteen staff | Admin |
|---|---|---|---|---|
| Full name | Required | Required | Required | Required |
| Department | Required or policy-defined | Required or policy-defined | Optional / work assignment | Optional |
| Level | Required only if confirmed useful | Hidden | Hidden | Hidden |
| Phone | Optional unless justified | Optional unless justified | Optional unless operationally required | Optional |
| Account type | Student | Lecturer | Invitation/approval route | Admin-provisioned |
| Canteen assignment | None | None | Set by admin | Admin policy |

**Do not ask every user for every field.** A lecturer should not be forced to enter a student level. A staff user must not gain staff permissions by choosing “canteen staff” in a public dropdown.

### Screen D — Immediate app entry

After the profile is validated and saved, route directly to the food feed. Do not add an unnecessary “wait for approval” screen for ordinary student/lecturer discovery unless campus verification is mandatory.

If campus affiliation is not yet verified, product policy may still permit browsing while restricting ratings or other higher-trust actions. Decide the rule explicitly; do not leave it as hidden frontend logic.

## 3. Returning user

```mermaid
flowchart TD
    A[Open app] --> B[Sign in]
    B --> C[Firebase Auth success]
    C --> D[Load users/{uid}]
    D --> E{Profile complete and account active?}
    E -- Yes --> F[Food feed]
    E -- Incomplete --> G[Complete missing fields]
    G --> F
    E -- Disabled --> H[Access blocked / contact support]
    D -- Network unavailable --> I[Retry / offline state]
```

## 4. Canteen staff onboarding

1. Admin creates or approves a staff invitation.
2. Invitation is bound to a canteen ID and has an expiry/consumption rule.
3. Staff member authenticates with Firebase.
4. Staff completes their personal profile.
5. Backend verifies invitation and assigns staff permissions and canteen assignment.
6. Staff lands on the staff workspace; if approval is pending, they can still enter the public discovery feed but cannot manage listings.

Staff may be assigned to more than one canteen only through an explicit admin action. Removing a staff member must revoke their assignment promptly.

## 5. Admin onboarding

Admin accounts are provisioned by a trusted owner using a protected server-side process. There is no public “Create admin account” route. Require strong authentication and, where available, multi-factor authentication. Maintain at least two accountable administrators so the platform is not locked to one individual.

## 6. Food-card interactions

- Tap the food card body to open a detail view.
- Tap thumbs up/down on a card to record or change the user's vote for that food item.
- Tap search to search food/canteen names.
- Tap filters to select canteen, category, availability and price range.
- Tap report to submit a structured listing issue.
- Tapping a canteen name opens the canteen information view, not an order flow.

Do not use an invisible swipe gesture as the only way to navigate, rate or dismiss content. Buttons must remain visible and accessible.

## 7. Failure and recovery paths

| Situation | Expected behaviour |
|---|---|
| Auth provider unavailable | Explain, allow retry; do not clear entered profile values |
| Profile save fails | Keep values, show field/network error and retry |
| User closes app mid-onboarding | Resume at profile setup after next sign-in |
| User changes phone | Re-verify if phone is used for authentication/recovery |
| Staff invitation expired | Explain and direct user to admin/support; do not grant role |
| Account disabled | Block protected actions and show support route |
| Menu feed offline | Show cached content only if safely available and label its timestamp; allow retry |
| Rating request times out | Re-fetch the user's current vote before allowing a duplicate submission |
| Filter returns no items | Explain that no food matches and offer “Clear filters” |
