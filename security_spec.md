# Security Specification — Medical Manpower Consultancy Agency

## 1. Data Invariants
1. **Default Deny**: No path is accessible unless explicitly matched and permitted.
2. **Admin Identity**: Verified email `mutongwawekesamwenya@gmail.com` (`email_verified == true`) or membership document in `/admins/{request.auth.uid}`. Never derived from client claims or user profile fields.
3. **Role Immutability**: A user's `role` (`employer` or `professional`) and `verificationStatus` cannot be escalated or changed by the user after registration.
4. **PII Isolation**: Emails, phone numbers, medical license numbers, and CV documents are strictly restricted to the owning user, the hiring employer for a specific application (scoped copy in `/applications/{applicationId}/attachment/cv`), or an admin.
5. **Job Moderation Integrity**: Employers can only create vacancies with `status == 'pending'`. Only admins can transition a vacancy to `'active'` or `'rejected'`.
6. **Application Relational Sync**: Applications require an existing active job vacancy whose `employerUid` matches the payload's `employerUid`. Applications start with `status == 'submitted'` and cannot be altered by the applicant after creation. Employers can only update `status`, `employerNotes`, and `updatedAt` for their own job's applications, and cannot alter terminal states (`offered` / `rejected`).
7. **CV Payload Guard**: CV base64 attachments are restricted to `sizeBytes <= 512000` and `contentBase64.size() <= 700000` to prevent Firestore document exhaustion.
8. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must equal `request.time`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/professionals/{uid}` (PII leak attempt).
2. Unauthenticated list of `/employers` (PII scraping attempt).
3. Signed-in user creating `/users/{uid}` with `status: 'verified'` or shadow key `isAdmin: true`.
4. Professional attempting to update their own `verificationStatus` to `'verified'`.
5. Employer attempting to create a job vacancy with `status: 'active'` (bypassing admin moderation).
6. Employer attempting to update another employer's job vacancy.
7. Non-admin attempting to list `/jobs` without `status == 'active'` or own `employerUid`.
8. Applicant submitting an application with mismatched `employerUid` or `applicantUid`.
9. Applicant attempting to change their own application's `status` to `'offered'`.
10. Unrelated employer reading `/applications/{applicationId}/attachment/cv`.
11. Attacker injecting a 2KB malformed document ID containing invalid characters into `/jobs/{jobId}`.
12. Unverified-email user attempting to spoof admin access using `email: 'mutongwawekesamwenya@gmail.com'`.
