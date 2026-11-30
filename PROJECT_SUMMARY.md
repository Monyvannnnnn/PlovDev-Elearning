# PlovDev Platform — Complete Project Summary & Architecture Guide

Welcome to the comprehensive technical documentation and system summary for the **PlovDev** platform. This document serves as an exhaustive reference for developers, DevOps engineers, and stakeholders working across the repository.

---

## 1. Executive Overview

**PlovDev** (`https://plovdev.site`) is an end-to-end, full-stack EdTech and Tech Recruitment ecosystem tailored for software developers, IT instructors, and tech recruiters. The platform combines:

1. **An Advanced E-Learning Management System (LMS)**: Comprehensive course authoring, video streaming with HLS, interactive quizzes, progress tracking, student reviews, course Q&A discussion boards, and verifiable certificate issuance.
2. **A Specialized Developer Job Portal**: High-signal tech job postings, candidate applications, recruiter dashboards, and automated job lifecycle management.
3. **Automated Monetization & Financial Engine**: Dual-gateway payments (ABA PayWay KHQR and Stripe), instructor revenue sharing, automated monthly teacher payout jobs, and withdrawal tracking.
4. **Administrative Back-Office**: Fine-grained role-based access control (Admin, Teacher, Recruiter, Student), course review and approval workflows, payment auditing, and platform analytics.
5. **Real-Time Communication**: WebSockets via Socket.IO for live Q&A threads and real-time notifications, complemented by a Telegram support bot.

---

## 2. Monorepo Repository Structure

The workspace is organized into two primary applications:

```
Plovdev/
├── plovdev-client/                  # Frontend SPA (React 18 + Vite + Tailwind CSS)
│   ├── public/                      # Static assets, logos, and ABA PayWay script
│   ├── src/
│   │   ├── api/                     # Axios client with interceptors & auto-refresh
│   │   ├── assets/                  # Images, branding, vector illustrations
│   │   ├── components/              # Reusable UI components (layout, modal, cards)
│   │   │   ├── auth/                # Login, signup, OTP, reset password modals
│   │   │   ├── favorite/            # Wishlist and favorited courses/jobs
│   │   │   ├── layout/              # Navbar, AdminLayout, Footer, SupportChat
│   │   │   └── reviews/             # Course review and upload notifications
│   │   ├── context/                 # Global React Contexts (Auth, Notification, Upload)
│   │   ├── hooks/                   # Custom React hooks (useAuth, useCourses, etc.)
│   │   ├── pages/                   # Application views
│   │   │   ├── admin/               # Admin dashboard, payouts, users, courses review
│   │   │   ├── public/              # Home, Courses, JobBoard, Checkout, Auth pages
│   │   │   ├── recruitor/           # Recruiter dashboard, candidate reviews, job post
│   │   │   ├── student/             # Payment success, enrolled course viewer
│   │   │   └── teacher/             # Course creator studio, Q&A, analytics
│   │   ├── route/                   # Route guards and role-based redirects
│   │   ├── services/                # Backend API abstraction layer (Auth, Course, Job)
│   │   └── utils/                   # Theme helpers, ABA loader, formatters
│   ├── .env                         # Frontend environment variables
│   ├── eslint.config.js             # ESLint flat configuration (zero errors/warnings)
│   ├── package.json                 # Client dependencies and npm scripts
│   └── vite.config.js               # Vite build config with reverse-proxy for /api
│
├── plovdev-server/                  # Backend API Server (Node.js + Express + Sequelize)
│   ├── logs/                        # PM2 output and error logs
│   ├── scripts/                     # EC2 and GitLab Runner provisioning scripts
│   ├── src/
│   │   ├── config/                  # DB connection pool, Passport OAuth, Redis
│   │   ├── controller/              # Business logic handlers (Auth, Course, Payments)
│   │   ├── middlewares/             # JWT auth guards, rate limiters, upload handlers
│   │   ├── migrations/              # Sequelize database schema migrations
│   │   ├── models/                  # Sequelize ORM models (User, Course, Job, etc.)
│   │   ├── routes/                  # Express route definitions grouped by domain
│   │   └── utils/                   # Socket.IO, Nodemailer, email templates, S3/B2
│   ├── .env                         # Backend environment variables and secrets
│   ├── .gitlab-ci.yml               # Automated CI/CD deployment pipeline
│   ├── ecosystem.config.js          # PM2 cluster configuration for zero-downtime
│   ├── package.json                 # Server dependencies and lifecycle scripts
│   ├── server.js                    # Express application entrypoint and middleware
│   └── swagger.js                   # OpenAPI / Swagger specification generator
│
└── PROJECT_SUMMARY.md               # This project documentation
```

---

## 3. Technology Stack

### Frontend Architecture (`plovdev-client`)
| Component | Technology | Description |
| :--- | :--- | :--- |
| **Framework** | **React 18.3.1** | Functional components with Hooks & Suspense code-splitting |
| **Build Tool** | **Vite 5.3+** | Fast ESM dev server with built-in API proxying |
| **Styling** | **Tailwind CSS 3.4** | Utility-first styling with custom glassmorphism and dark mode |
| **State Management** | **React Context & TanStack Query** | In-memory token management, BroadcastChannel session sync |
| **Routing** | **React Router v6** | Nested route layouts, protected route guards, Splat routing |
| **Media & Video** | **Hls.js & React Player** | Adaptive bitrate video streaming for course lectures |
| **Documents & PDF** | **html2canvas-pro & jsPDF** | In-browser high-resolution course completion certificate generator |
| **Payments Integration** | **Stripe Elements & ABA PayWay** | Inline credit card processing and Cambodian KHQR popup |
| **Realtime** | **Socket.io Client 4.8** | Low-latency WebSockets for thread messaging and notifications |

### Backend Architecture (`plovdev-server`)
| Component | Technology | Description |
| :--- | :--- | :--- |
| **Runtime** | **Node.js (v18 - v24)** | High-throughput asynchronous JavaScript runtime |
| **Web Framework** | **Express 5.2** | Robust HTTP server with modular middleware pipeline |
| **Database ORM** | **Sequelize 6.37 + PostgreSQL** | Relational data modeling, connection pooling, and migrations |
| **Cloud Database** | **Neon PostgreSQL (Serverless)** | AWS ap-southeast-1 pooler with SSL encryption |
| **Authentication** | **JWT + Passport.js (Google OAuth2)** | Dual-token rotation with secure httpOnly cookies |
| **Storage & CDN** | **Cloudinary & Backblaze B2 (S3)** | Profile pictures, receipts, and encrypted lecture video storage |
| **Email Service** | **Nodemailer (SMTP)** | Automated HTML email templates for OTPs and password resets |
| **Job Scheduling** | **node-cron** | Nightly token cleanup, monthly instructor payouts, expired jobs |
| **Clustering & Process**| **PM2 (Cluster Mode)** | Zero-downtime rolling reload, automatic worker memory limits |

---

## 4. Key Functional Modules

### 4.1. Authentication & Security Engine
- **Dual-Token System**:
  - `accessToken`: Short-lived (15 minutes), kept purely in memory (never in `localStorage` or `sessionStorage` to mitigate XSS attacks).
  - `refreshToken`: Long-lived (7 days), stored in a secured `httpOnly` cookie with automatic rotation on each refresh.
- **Cross-Tab Synchronization**: A browser `BroadcastChannel("auth_channel")` broadcasts login and logout events across browser tabs in real-time.
- **Google OAuth 2.0 with Auto-Linking**:
  - Users can register or log in using Google.
  - Accounts registered originally via email/password are automatically linked with `google_id` upon Google authentication without throwing conflict errors.
- **OTP Verification & Password Recovery**: Six-digit verification codes sent via SMTP with configurable expiration and rate limiting.
- **Rate Limiting**: Configured using `express-rate-limit` with Redis support to guard against brute-force attacks on login and OTP verification.

### 4.2. E-Learning Management System (LMS)
- **Course Studio**: Instructors can structure courses hierarchically: **Course &rarr; Sections &rarr; Lessons & Quizzes**.
- **Video Delivery**: Video lessons are uploaded to Backblaze B2/S3 and served via Cloudflare CDN or HLS playlists with signed URLs.
- **Interactive Quizzes**: Multiple-choice assessments with automatic scoring, attempt tracking, and minimum passing score requirements.
- **Progress & Completion**: Per-lesson progress tracking (`LessonProgress`) automatically calculates course progress percentage (`CourseProgress`).
- **Dynamic Certificates**: When a course is 100% completed, the frontend renders a customized certificate with verifiable ID, downloadable as high-resolution PNG or PDF using `jsPDF`.
- **Course Reviews & Q&A**: Students can rate courses (1–5 stars) and initiate discussion threads (`QAPost` and `QAReply`) linked to specific lessons.

### 4.3. Job Board & Recruitment Portal
- **Job Creation**: Recruiters can post tech job openings specifying title, category, salary range, seniority level, tech stack, and location.
- **Application Workflow**: Candidates apply with resumes and portfolio links. Recruiters can review candidate profiles, download CVs, and update application status (`pending`, `reviewed`, `rejected`, `accepted`).
- **Job Expiration & Feedback**: Background crons automatically flag expired listings and collect closure feedback from recruiters.

### 4.4. Payments & Teacher Payouts
- **ABA PayWay (KHQR)**: Native Cambodian payment gateway integration generating merchant transaction hashes and receiving webhook callbacks.
- **Stripe**: International card payments using PaymentIntents and Stripe Elements.
- **Instructor Revenue Share**: Automated background calculations track course sales, compute net revenue shares, and generate monthly teacher payout records (`TeacherPayout`).

### 4.5. Admin Back-Office
- **Content Moderation**: Review pending courses submitted by instructors before publishing.
- **User Management**: Inspect user accounts, toggle instructor/recruiter roles, and suspend malicious users.
- **Financial Auditing**: View system-wide revenue, platform commission vs teacher earnings, and payout disbursement history.

---

## 5. Database Schema & Data Models

The database contains over 30 Sequelize models:

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ USER_PROFILES : has
    USERS ||--o{ COURSES : creates
    USERS ||--o{ ENROLLMENTS : purchases
    USERS ||--o{ CERTIFICATES : earns
    USERS ||--o{ JOB_LISTINGS : posts
    USERS ||--o{ JOB_APPLICATIONS : submits
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ QA_POSTS : asks
    
    COURSES ||--o{ SECTIONS : contains
    SECTIONS ||--o{ LESSONS : contains
    LESSONS ||--o{ QUIZZES : contains
    QUIZZES ||--o{ QUIZ_QUESTIONS : has
    
    COURSES ||--o{ ENROLLMENTS : registers
    COURSES ||--o{ COURSE_CATEGORIES : categorized
    COURSES ||--o{ REVIEWS : receives
    
    JOB_LISTINGS ||--o{ JOB_APPLICATIONS : receives
    JOB_LISTINGS ||--o{ FAVORITE_JOBS : bookmarked
```

### Key Models Reference:
- **`Users`**: Primary identity table (`id`, `fullName`, `email`, `password`, `role`, `auth_provider`, `google_id`, `is_active`, `is_blocked`).
- **`Courses`**: Course metadata (`title`, `slug`, `price`, `original_price`, `thumbnail`, `is_published`, `status`).
- **`Sections` & `Lessons`**: Course curriculum structure and video asset URLs.
- **`Quizzes` & `QuizQuestions`**: Assessment definitions, choices, and correct answer indices.
- **`Enrollments` & `Payments`**: Transaction records linking users, courses, payment providers, and amounts.
- **`TeacherPayout`**: Aggregated monthly earnings and payout status (`pending`, `processing`, `paid`).
- **`JobListing` & `JobApplication`**: Tech vacancies, requirements, applicant resumes, and statuses.

---

## 6. Stability Fixes & Technical Decisions (Recent)

During recent stability audits, the following architectural improvements were implemented:

1. **Vite Development Proxy Integration**:
   - `plovdev-client/.env` configures `VITE_API_BASE_URL=` as empty in development.
   - All client network requests target `/api/v1/...` relative to `http://localhost:5173`.
   - `vite.config.js` transparently proxies `/api` to `http://localhost:5000`.
   - **Benefit**: Completely eliminates browser CORS preflight checks (`OPTIONS`), resolves port mismatch errors, and prevents CORS cache poisoning in Chromium.

2. **Cross-Origin Cookie Security Alignment**:
   - Updated `getCookieOptions` in `Auth.controller.js`:
     - **Production**: `secure: true`, `sameSite: "none"` or `"lax"`, `domain: ".plovdev.site"`.
     - **Local Development**: `secure: false`, `sameSite: "lax"`, host-only domain.
   - **Benefit**: Resolves Chrome silently dropping `oauthToken` and `refreshToken` cookies over plain HTTP (`http://localhost:5000`).

3. **Google OAuth Account Conflict Resolution**:
   - In `passport.js`, removed the hard block that threw `email_exists_local` when an existing email logged in via Google.
   - The strategy now verifies the email and links the user's `google_id` seamlessly.

4. **Multi-Instance Cron Job Safety**:
   - Guarded startup payout calculations and `node-cron` intervals in `server.js` with `if (process.env.NODE_ENV !== 'test' && isFirstInstance)`.
   - Prevents duplicate cron executions and database deadlocks when running across multiple PM2 cluster workers.

5. **Client Build & Linting Remediation**:
   - Fixed empty `catch` blocks in `Favorite.jsx`.
   - Cleaned deprecated vendor attributes (`webkit-playsinline`) in `CourseCreator.jsx` and `AdminCourseReviewPage.jsx`.
   - Added `window.AbaPayway` safety checks in `abaScriptLoader.js`.
   - Configured `eslint.config.js` to detect React version automatically. Both `npm run lint` and `npm run build` pass with 0 errors.

---

## 7. Environment Variables Reference

### Backend (`plovdev-server/.env`)
```ini
# Application Mode & Port
PORT=5000
NODE_ENV=development

# Database (Neon PostgreSQL Cloud / Local)
DB_USER=neondb_owner
DB_PASSWORD=npg_****************
DB_NAME=neondb
DB_HOST=ep-silent-firefly-ao7sngve-pooler.c-2.ap-southeast-1.aws.neon.tech
DB_PORT=5432
DB_SSL=true

# Authentication Tokens
JWT_SECRET=********************************
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=********************************
JWT_REFRESH_EXPIRES_IN=7d
JWT_RESET_SECRET=********************************

# Google OAuth
GOOGLE_CLIENT_ID=395951497573-****************.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-************************
GOOGLE_CALLBACK_URL=http://localhost:5000/api/v1/auth/google/callback

# CORS & Domain
FRONTEND_URL=http://localhost:5173
NGROK_URL=https://crumb-filing-claw.ngrok-free.dev

# Mailing (OTP & Alerts)
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# Cloudinary & Payment Gateways
CLOUDINARY_NAME=dg4opfe6c
CLOUDINARY_API_KEY=****************
CLOUDINARY_API_SECRET=****************
ABA_PAYWAY_MERCHANT_ID=ec000262
ABA_PAYWAY_BASE_URL=https://checkout-sandbox.payway.com.kh
ABA_PAYWAY_API_KEY=****************************************
```

### Frontend (`plovdev-client/.env`)
```ini
# Leave empty in development to route through Vite proxy without CORS issues
VITE_API_BASE_URL=

# Production example:
# VITE_API_BASE_URL=https://api.plovdev.site
```

---

## 8. Local Setup & Execution Guide

### Prerequisites
- Node.js 18.x or 20.x+
- PostgreSQL or access to Neon Cloud DB

### Step 1: Start Backend Server
```bash
cd plovdev-server
npm install
npm run migrate      # Run pending database migrations
npm run dev          # Starts nodemon on http://localhost:5000
```

### Step 2: Start Frontend Application
```bash
cd plovdev-client
npm install
npm run dev          # Starts Vite dev server on http://localhost:5173
```

Open your browser and navigate to **`http://localhost:5173`**.

---

## 9. Production Deployment & Monitoring

### PM2 Process Management
To run the server in a clustered production environment:
```bash
cd plovdev-server
npx pm2 start ecosystem.config.js
npx pm2 monit
```

### Automated CI/CD
GitLab CI/CD (`.gitlab-ci.yml`) runs on tagged runners on AWS EC2:
1. **Build**: Verifies Node dependencies and client build.
2. **Test**: Runs the backend test suite with Jest.
3. **Deploy**: Rsyncs codebase to `/home/ubuntu/plovdev-backend`, executes migrations, and issues zero-downtime reloads: `pm2 reload ecosystem.config.js`.

---

*Document generated for the PlovDev team. Keep this file updated as new features and schema changes are introduced.*
