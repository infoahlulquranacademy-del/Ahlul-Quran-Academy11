# Firestore Security Specification — Ahlul Quran Academy

## 1. Data Invariants
1. Default-deny catch-all closes all unspecified Firestore paths.
2. Public visitors can submit `contact_messages` ONLY with `status == 'unread'`, server-validated `createdAt == request.time`, valid email pattern, and bounded fields (`name <= 80`, `email <= 140`, `message <= 2000`). Visitors cannot read, list, update, or delete any `contact_messages` (zero PII leakage).
3. Verified Admins (`email == 'info.ahlulquranacademy@gmail.com' && email_verified == true` OR `/admins/{uid}` document lookup) are the only identities authorized to read/update/delete `contact_messages`, list `registered_users`, and mutate `cms_content`, `cms_courses`, or `admins`.
4. Authenticated users syncing `registered_users/{uid}` can ONLY write their own `uid` document, MUST have `email_verified == true`, MUST assign `role == 'member'` on creation, cannot escalate `role`, and cannot alter immutable `uid` or `createdAt`.
5. `cms_content` and `cms_courses` are publicly readable (non-PII marketing copy/images/courses) and strictly writable only by verified Admins with server timestamps (`updatedAt == request.time`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof (`contact_messages` list)**: Authenticated user with `email: "info.ahlulquranacademy@gmail.com"` and `email_verified: false` listing `contact_messages`.
2. **Public PII Scrape (`contact_messages` get/list)**: Unauthenticated user or non-admin authenticated user reading `/contact_messages/msg_1`.
3. **Forged Read Status on Contact Create (`contact_messages` create)**: Submitting `{ name: "Ali", email: "ali@example.com", message: "Salaam", status: "read", ... }`.
4. **Shadow Ghost Field on Contact Create (`contact_messages` create)**: Adding extra key `isAdmin: true` to `contact_messages`.
5. **Backdated Client Timestamp (`contact_messages` create)**: Passing a past ISO/Timestamp value in `createdAt` instead of `request.time`.
6. **Self-Privilege Escalation (`registered_users` create)**: Signing in and creating `/registered_users/{uid}` with `role: "owner"`.
7. **Cross-User Profile Hijack (`registered_users` write)**: User A updating `/registered_users/user_b`.
8. **Role Escalation Update (`registered_users` update)**: Member updating their own doc with `affectedKeys` containing `role: "owner"`.
9. **ID Poisoning (`cms_content` create)**: Creating a document with an oversized or invalid-character ID (`../admin` or 200 chars).
10. **Non-Admin CMS Vandalism (`cms_content` / `cms_courses` write)**: Regular student/member attempting to write `/cms_content/hero_title`.
11. **Oversized Denial-of-Wallet Payload (`contact_messages` create)**: Submitting a 50KB `message` string (> 2000 chars).
12. **Self-Admin Injection (`admins` create)**: Non-admin user creating `/admins/{uid}` to grant themselves admin permissions.
