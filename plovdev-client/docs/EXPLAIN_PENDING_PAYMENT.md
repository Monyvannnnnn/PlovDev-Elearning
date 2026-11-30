# Understanding Pending Payments on PlovDev

This document explains what a **Pending** payment status represents, why it is displayed on the platform, and how to explain this state to instructors.

---

## 1. What is "Pending" Status?

A **Pending** transaction indicates that a student initiated the checkout process but has not completed the payment transaction yet.

### The Checkout Lifecycle

```mermaid
sequenceDiagram
    participant Student
    participant Frontend
    participant Backend
    participant PaymentGateway (Stripe/Payway)
    participant Database

    Student->>Frontend: Clicks "Buy Now"
    Frontend->>Backend: POST /payments/initiate (or /create-payment-intent)
    Backend->>Database: Creates payment record (PENDING)
    Backend-->>Frontend: Returns clientSecret / qrImage
    Frontend-->>Student: Displays checkout QR code / Form
    Note over Student, PaymentGateway: [A] Student scans/completes payment
    PaymentGateway->>Backend: Callback / Webhook confirmation
    Backend->>Database: Updates payment to APPROVED / SUCCESSFUL
    Note over Student, PaymentGateway: [B] Student closes tab or drops off
    Note over Database: Payment remains PENDING forever
```

- **Path [A]**: The student finishes the transaction. The gateway validates it, notifies the backend, and the record updates to **Completed (APPROVED)**.
- **Path [B]**: The student closes the browser tab, abandons the cart, or has an internet issue. No confirmation is received, so the record remains **Pending** indefinitely.

---

## 2. Why do we display Pending transactions to Admins?

Showing pending transactions is a standard e-commerce practice for three primary reasons:

1. **Troubleshooting & Support**: If a student is charged but does not receive access, support teams can search their username, find the **Pending** record, check details, and verify transaction states with Stripe/Payway using the unique transaction ID.
2. **Abandonment Analysis**: Knowing how many people opened checkouts but did not pay helps the marketing and product teams measure conversion rates and identify payment flow issues.
3. **Double-Purchase Prevention**: It tracks active payment sessions so that a user cannot submit multiple parallel checkouts for the same course simultaneously.

---

## 3. Explaining "Pending" to Instructors (Teachers)

If an instructor asks you why they see **Pending** payments on their course reports or dashboard, use the following guide:

> [!TIP]
> **Suggested Response to Instructors:**
> 
> * **Definition**: "A **Pending** status means a student clicked the 'Buy Now' button and generated a checkout QR code or payment form, but **has not finished scanning or paying yet**."
> * **No Action Needed**: "This is a normal part of the checkout flow. You do not need to take any action. The student will not get access to your course materials until they complete the checkout."
> * **Payout Earnings**: "Your earnings and payout percentages (60% teacher commission) are only calculated from **Completed** transactions. Pending checkouts have no effect on your payouts."
> * **Value**: "This actually shows student interest! It helps you see how many students are interested in your course and almost purchased it before deciding to wait."

---

## 4. Frequently Asked Questions (FAQ)

#### Q: If a transaction is Pending, does the student need to pay again?
**No.** The student has not paid yet. They simply need to scan the QR code or fill out the payment details on the checkout page to complete the existing transaction. If they closed the page, they can click "Buy Now" again to start a new transaction.

#### Q: Can a student get course access on a Pending transaction?
**No.** Access to course videos, quizzes, and lessons is only granted once the status changes to `APPROVED` (Completed) and the enrollment record is created in the database.
