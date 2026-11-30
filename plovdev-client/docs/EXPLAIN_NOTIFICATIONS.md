# Administrative Notifications Guide

This document explains the business and operational purpose of each notification type in the PlovDev Admin Dashboard, detailing the admin's responsibilities, required actions, and platform impact.

---

## 1. Core Purpose

The Admin Notification System acts as the central operation hub of PlovDev. It is designed to:
- **Accelerate Operations**: Reduce the turnaround time for course reviews, job approvals, and payout releases.
- **Provide Audit Visibility**: Keep a historical record of system events for financial and content audits.
- **Monitor Revenue Activity**: Give real-time insight into incoming student purchases and sales volume.

---

## 2. Notification Types & Admin Action Guidelines

Below is the guide for each notification type, detailing why it triggers, what actions the admin must take, and how it impacts the platform.

### 2.1 Course Review Request
- **Purpose**: Sent when an instructor has completed editing a course (lectures, sections, prices) and requests that it be published live.
- **Admin Responsibility**:
  1. Click **Review** on the notification to navigate directly to the course review portal.
  2. Review the video quality, meta keywords, and descriptions.
  3. Ensure the course content complies with community guidelines.
  4. Click **Approve** (to publish it immediately), **Reject** (with a reason), or **Request Changes** (sending feedback to the instructor).
- **Platform Impact**: Controls the quality of courses made available to students. Quick approvals keep instructors motivated.

### 2.2 Instructor Application
- **Purpose**: Sent when a user completes their professional profile (CV, years of experience, GitHub link) and requests verification to start teaching.
- **Admin Responsibility**:
  1. Click **Review** to view the candidate's profile page.
  2. Check their experience details, profile picture, and teaching credentials.
  3. If qualified, click **Verify/Approve** to upgrade their status.
- **Platform Impact**: Allows qualified users to create courses and generate revenue, while blocking spam or unqualified accounts.

### 2.3 New Student Enrollment
- **Purpose**: Sent in real-time when a student successfully purchases a course.
- **Admin Responsibility**:
  - No manual action is required. Use this notification to track live sales transactions and monitor total platform revenue.
  - Clicking **Review** redirects to the Payments table to audit the receipt details (Stripe/Payway transaction ID, amount, date).
- **Platform Impact**: Provides clear visibility into purchase trends and validating payment integrations.

### 2.4 Job Submission
- **Purpose**: Sent when a registered recruiter posts a new job vacancy on the Job Board.
- **Admin Responsibility**:
  1. Click **Review** to inspect the job details (job title, description, company logo, salary range).
  2. Verify that the company is legitimate and the post contains no spam or misleading info.
  3. Click **Approve** to release the job onto the student board, or **Reject**.
- **Platform Impact**: Maintains a high-quality job board for students looking for placements or employment post-course completion.

### 2.5 Teacher Payout Request
- **Purpose**: Triggered automatically by the system cron job at the end of the payment cycle, calculating the earnings share owed to instructors.
- **Admin Responsibility**:
  1. Click **Review** to inspect the payment balance sheet for the instructor.
  2. Execute the manual bank transfer (via ABA PayWay or credit transfer) to the teacher's registered payout account.
  3. Once the transfer is completed, click **Approve Payout** on the dashboard to update the transaction status.
- **Platform Impact**: Ensures transparent, accurate, and timely payouts, which is critical for teacher retention.
