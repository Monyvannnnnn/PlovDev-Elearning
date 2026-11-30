# PlovDev Admin's Frontend Documentation Directory

This folder contains design, architecture, and system documentation guides for the PlovDev frontend application.

## Documentation Files Index

| Document File Name | Primary Scope / Purpose | Key Topics Covered |
| :--- | :--- | :--- |
| [auth-flow.md](./auth-flow.md) | Details the memory-state token authentication flow. | Silent Refresh, Token Rotation, AuthContext, Google OAuth catcher, Cookie security. |
| [admin-theme-spec.md](./admin-theme-spec.md) | Establishes the admin panel theme and UI style specification. | Golden Amber palette, equal-height layouts, Animated Counters, URL state sync, custom selects, borderless pagination, inline loading. |
| [EXPLAIN_INSTRUCTOR_VERIFICATION.md](./EXPLAIN_INSTRUCTOR_VERIFICATION.md) | Explains the instructor application and verification workflow. | Application steps, admin review detail view, PATCH verify endpoint, database target states. |
| [EXPLAIN_NOTIFICATIONS.md](./EXPLAIN_NOTIFICATIONS.md) | Explains admin dashboard notification types and guidelines. | Course reviews, instructor approvals, new student enrollments, job postings, payout approvals. |
| [EXPLAIN_PAYOUTS_CRON.md](./EXPLAIN_PAYOUTS_CRON.md) | Explains the payout generation schedule, calculations, and approvals. | 60/40 revenue share, automatic monthly cron jobs, status flows, Cloudinary receipt uploading. |
| [EXPLAIN_PENDING_PAYMENT.md](./EXPLAIN_PENDING_PAYMENT.md) | Explains pending payment statuses, the checkout lifecycle, and instructor support. | Checkout state machine, Stripe/Payway QR code drops, teacher earnings definitions, FAQs. |
