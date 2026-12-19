# Nithi (நிதி)

Simple, mobile-first Personal & Company Finance Tracker (PWA) — **Developed by Jaz**.

## Features
- **Multi-Account Login** — Create separate **Personal** or **Company / Shop** accounts with salted SHA-256 password hashing.
- **Forgot / Reset Password** — Offline password reset via **Security Question** or **12-character Recovery Key**.
- **Income & Expense (Varavu / Selavu)** — Monthly cashflow, categories, payment modes, search, **Monthly Budget** alerts, and CSV export.
- **Loans & EMI Tracker** — Track paid EMIs, balance EMIs, remaining amount, next due date, **Pay EMI / Prepayment**, and repayment history.
- **Savings** — Create **any custom saving type** yourself (e.g., RD, FD, Chit Fund, Gold, Travel Fund, Daily Deposit, etc.) with optional quantity/weight tracking, type filter chips, and deposit logs.
- **Insurance** — Track Life/LIC, Health, Vehicle, Term, and Business policies with sum assured, premiums, nominee details, renewal countdowns, and payment history.
- **Upcoming Dues & Reports** — 60-day reminder view, 6-month cashflow chart, Net Worth summary, Print/PDF reports, and JSON Backup/Restore.
- **English / Tanglish Toggle** — Switch languages anytime inside Settings.
- **Playful Emoji Feedback** — Animated emoji reactions when adding income, expenses, loans, savings, or insurance payments.
- **Offline-ready PWA** — Installable on Android/iOS via *Add to Home Screen*.

## Live Links (after enabling GitHub Pages)
- **App URL:** `https://spmohamed.github.io/nithi-app/`
- **Privacy Policy:** `https://spmohamed.github.io/nithi-app/privacy.html`

## Run Locally
Requires Node.js 18+.

```bash
node server.js
```

Open `http://localhost:4173` (or the printed `Mobile` URL on a phone connected to the same Wi-Fi).

## Demo Account
Tap **Try Demo Account** on the login screen (or log in with username `demo`, password `demo123`).

## Verify
```bash
node test/verify.js
```

## Notes
All accounts and data are currently stored privately on-device in browser `localStorage`. Export a **JSON Backup** from Settings regularly.
