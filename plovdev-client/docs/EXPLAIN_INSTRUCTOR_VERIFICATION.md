# Instructor Profile Verification

This guide explains the verification workflow for instructors (teachers) on the PlovDev platform, covering how users apply, how admins approve requests, and what changes occur in the database.

---

## 1. System Overview

To upload and publish courses on PlovDev, a user must have their profile verified by an administrator.

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database

    User->>Frontend: Fills out Verification Info (bio, yearsExp, ABA, etc.)
    Frontend->>Backend: PUT /user/me/profile (Updates profile details)
    Frontend->>Backend: POST /instructor/apply (Requests verification)
    Backend->>Database: Creates admin notification record
    Backend-->>Frontend: Returns Success response
    Note over Frontend, Database: Admin Panel Flow
    Admin->>Frontend: Reviews application in admin panel
    Admin->>Frontend: Clicks "Verify"
    Frontend->>Backend: PATCH /api/v1/admin/users/:userId/verify
    Backend->>Database: Updates user_profiles (is_verified = true)
    Backend-->>Frontend: Returns verified status response
```

---

## 2. The Verification Flow

### Step 1: Instructor Application
When a user wants to become an instructor, they enter their teaching details (such as `bio`, `yearsExp`, `github_url`, and payment account details) and submit a request. This updates their entry in the `user_profiles` table.

### Step 2: Admin Review
Admin notifications lists the verification application. The redirect path points to:
`/admin/users/:userId` (Admin User Detail View)

This detail page loads the user's application details from their profile:
- Profile picture
- Bio and years of experience
- Payout account information (ABA account name and number)

### Step 3: Admin Approval
To verify the instructor, the administrator clicks **Verify**. This triggers an API request:

```http
PATCH /api/v1/admin/users/:userId/verify
Authorization: Bearer <adminToken>
```

#### Backend Controller Logic
The request is handled by the `approveInstructor` handler in the `Admin` controller:
1. Locates the profile corresponding to the `userId`.
2. Sets the `is_verified` column to `true`.
3. Returns a successful `200 OK` status payload.

---

## 3. Database Schema Modifications

When an instructor is approved, the following column is updated:

| Table | Column | Type | Target State |
| :--- | :--- | :--- | :--- |
| `user_profiles` | `is_verified` | `BOOLEAN` | `true` |

Once `is_verified` is true, the user is authorized to create course drafts, submit courses for review, and access their instructor dashboard.
