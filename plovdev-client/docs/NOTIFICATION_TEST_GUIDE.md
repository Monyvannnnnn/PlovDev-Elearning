# PlovDev Notification Systems Testing Guide

This guide compiles all notification-related features implemented in the PlovDev platform (both frontend and backend) and explains how to test each system.

---

## 1. Real-Time Admin Audit System (WebSockets + DB)

This system persists administrative audit trails in the PostgreSQL database and broadcasts updates in real-time to active admin browsers via **Socket.io**.

### 🔍 Key Components
* **Backend Model**: `src/models/adminnotification.js` (persisted in `admin_notifications` table)
* **Backend Sockets helper**: `src/utils/socket.js` (emits `new_admin_notification` to `"admins"` room)
* **Frontend Context**: `src/context/NotificationContext.jsx` (handles alerts and confirmation dialog modals)
* **Frontend Components**: `src/components/layout/AdminNotificationBell.jsx`, `src/components/layout/SidebarAdmin.jsx`
* **Frontend Audit Log Page**: `src/pages/admin/AdminNotificationsPage.jsx`

### 🧪 Step-by-Step Test Procedure
1. Open a browser window, log in as an **Admin**, and view the dashboard (keep this tab open).
2. Open another browser tab (or an incognito window) and log in as a student/instructor/recruiter.
3. Perform one of the following trigger actions:
   * **Course Review Request**: Go to Course settings, create a course, add a section/lesson, and click **"Submit for Review"** (Triggers `Course.controller.js`).
   * **Instructor Verification Request**: Navigate to settings, upload your KHQR details, enter bank details, and submit (Triggers `Instructor.controller.js`).
   * **Job Post Review Request**: Enter Recruiter mode, create a job listing, and click submit (Triggers `JobListing.controller.js`).
   * **Student Purchase Enrollment**: Enroll in a paid course, complete the payment check (Triggers `Payments.controller.js`).
4. **Verification**:
   * On the Admin screen, you should immediately receive a real-time toast alert (notification popup).
   * The **Notification Bell** unread counter and the **Sidebar alert counter** should increment by `1` without reloading.
   * Go to the **Notification Log** (`/admin/notifications`), mark the alert as read, and verify that the counters decrement in sync across all components.

---

## 2. Frontend UI Event Handlers & Redirection Logic

Inside the frontend component [AdminNotificationBell.jsx](file:///d:/Related%20to%20Lesson/Projects/plodev/src/components/layout/AdminNotificationBell.jsx), incoming websocket events are processed and trigger specific UI actions:

### 🔔 Sockets & Toast Notifications
* **Events Listened to**: `new_admin_notification` and `new_user_notification`
* **Shake Animation**: The Bell icon shakes for 1 second (`bell-shake` keyframes) when a new alert is received.
* **React Toast**: A banner triggers using `react-toastify` showing the notification title and message.

### 🧭 Click Redirect Mapping
Clicking on a notification in the dropdown list automatically marks it as read and redirects the user to the correct view:
* **Q&A / Comments**:
  * Instructor's course $\rightarrow$ Redirects to `/instructor/q&a`
  * General user $\rightarrow$ Redirects to `/course/:courseId/preview?tab=qa`
* **Course Reviews**:
  * Redirects to the course detail page `/courses/:courseId?tab=reviews`
* **Student Enrollments**:
  * Teachers $\rightarrow$ Redirects to `/instructor/student?search=<studentName>` (filtered)
  * Admins $\rightarrow$ Redirects to `/admin/payments?search=<studentName>` (filtered)
* **Instructor Verification Requests**:
  * Admins $\rightarrow$ Redirects to user detail view `/admin/users/:userId`
* **Job Board Submissions**:
  * Recruiter application $\rightarrow$ Redirects to `/recruiter/candidates?search=<candidateName>`
  * Recruiter posting updates $\rightarrow$ Redirects to `/recruiter/jobs`
  * Admins (Pending listings) $\rightarrow$ Redirects to `/admin/jobs?search=<jobTitle>&tab=pending`
* **Payout Actions**:
  * Admins $\rightarrow$ Redirects to `/admin/payouts?search=<teacherName>`
  * Teachers $\rightarrow$ Redirects to `/instructor/dashboard`

---

## 3. Automated Transactional Email Engine (Nodemailer + Gmail App SMTP)

Sends custom-styled HTML notification templates for core transactional and account flows.

### 🔍 Key Components
* **SMTP Service Config**: `src/utils/sendEmail.js`
* **HTML Templates**: `src/utils/emailTemplates.js`
* **Controllers**: `src/controller/Auth.controller.js`, `src/controller/Instructor.controller.js`, `src/controller/Course.controller.js`

### 🧪 Step-by-Step Test Procedure
1. **Signup Verification**:
   * Navigate to the Signup page and create an account.
   * Verify that you receive an email containing a 6-digit OTP verification code.
2. **Forgot & Reset Password**:
   * On the Login screen, click "Forgot Password" and enter your email.
   * Verify you receive a password reset OTP code.
3. **Course Decision Alerts**:
   * As an Admin, go to `/admin/courses` and approve or reject a pending course submission.
   * If rejected, check the instructor's email for the rejection notice stating the specific revision feedback.
4. **Payout Verification Alerts**:
   * As an Admin, approve or reject an ABA payout request. Check the instructor's email to verify receipt of the decision.

---

## 4. Live Support Telegram Webhook Bot

Integrates a Telegram support bot with your Admin Group via topic threads to route live support chats natively.

### 🔍 Key Components
* **Database Model**: `src/models/telegramsupportsession.js` (tracks active sessions)
* **Controller**: `src/controller/Telegram.controller.js`
* **Webhook Route**: `src/routes/Telegram.route.js`

### 🧪 Step-by-Step Test Procedure
1. Search for your bot in Telegram and start a chat session.
2. Click the **"Contact Support"** button on the bottom keyboard and send a text query.
3. **Verification**:
   * On your Admin Telegram Group (`TELEGRAM_ADMIN_GROUP_ID`), verify the bot automatically creates a new forum topic thread named `Support: User Name (Chat ID)`.
   * The group thread will receive the user's forwarded message.
4. **Agent Replies**:
   * Write a reply inside the newly created forum topic thread in your Admin group.
   * Verify that the bot routes the reply back to the customer privately on Telegram as:
     `💬 Reply from Support: <your message>`
5. **Session Termination**:
   * Type `/close` in the admin forum topic thread.
   * Verify the support session closes and updates both the admin thread and the user chat.
