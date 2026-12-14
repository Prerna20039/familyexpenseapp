# HomeSpend — Family Expense Tracker

A mobile-friendly, installable PWA for shared household shopping expenses.
Built with React, Vite, Firebase Authentication, Firestore and Recharts.

## Features
- Family members sign up / sign in with email and password.
- Shared household expense feed (all members use the same household ID).
- Add purchases with amount, date, category and optional note.
- Dashboard: month total, today's total, purchase count, contributors,
  last-7-days trend and category breakdown.
- Search and filter expense history.
- Installable on Android and iPhone from the deployed website.

## 1. Create Firebase project
1. Go to https://console.firebase.google.com/ and create a project.
2. Add a Web App and copy its Firebase config.
3. In Authentication → Sign-in method, enable **Email/Password**.
4. In Firestore Database, create a database.
5. Copy `.env.example` to `.env` and fill in the Firebase config.
6. Set `VITE_HOUSEHOLD_ID` to a unique private phrase and share that exact value
   only with your household members.

## 2. Set Firestore rules
Open Firestore → Rules. Paste `firestore.rules`, replacing
`REPLACE_WITH_YOUR_HOUSEHOLD_ID` with the exact value in `.env`.
Publish the rules.

Important: the household ID is a shared access code, not a substitute for
strong authentication. Keep it private. This starter lets any authenticated
user who knows that ID access the household expenses. For a public production
launch, use server-verified invitations / membership documents and stricter
per-household rules.

## 3. Run locally
Install Node.js (LTS), then in this folder:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## 4. Deploy and install on phones
Build with `npm run build`. Deploy the generated `dist` folder to Firebase
Hosting, Netlify or Vercel. The site must use HTTPS for installation.

- Android: open the deployed link in Chrome → browser menu → Install app
  (or Add to Home screen).
- iPhone: open the link in Safari → Share → Add to Home Screen.

All family members should use the same deployed link and household ID, but
create their own individual login accounts.

## Notes
- Currency is currently INR (₹).
- Expenses are stored in Firestore. Do not share the Firebase admin credentials;
  the frontend only uses the public web-app config.
- The starter is online-first. Offline expense creation/sync is not implemented.
- Add receipt photos, budgets, CSV export, recurring bills and advanced roles
  as future enhancements.
