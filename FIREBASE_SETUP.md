# Firebase Setup Guide — ART SWARAJ FLOWERS

## 1. Create Firebase Project & Enable Services
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. **Authentication**: Enable **Email/Password** under *Build → Authentication → Sign-in method*.
3. **Cloud Firestore**: Create a database in production mode under *Build → Firestore Database*.
4. **Firebase Storage**: Enable Storage under *Build → Storage*.
5. **Web App Credentials**: Register a Web App under *Project Settings* and copy the config values into `.env` (see `.env.example`).

---

## 2. Deploy Security Rules & Cloud Functions
Install Firebase CLI and deploy rules + backend functions:

```bash
npm install -g firebase-tools
firebase login
firebase use --add

cd functions && npm install && cd ..
firebase deploy --only firestore:rules,storage,functions
```

If using Razorpay signature verification (`verifyRazorpayPayment`), set your secret in Firebase Functions environment (never in frontend `.env`):

```bash
firebase functions:secrets:set RAZORPAY_KEY_SECRET
```

---

## 3. Configure an Administrator Account (Trusted Server Script)
Administrators are **never** created through frontend signup and no admin password is stored in code.

1. First, register the administrator's email account normally in Firebase Authentication (via Firebase Console *Users → Add user* or `/auth`).
2. Download a Service Account JSON key from *Project Settings → Service Accounts → Generate new private key* and save it **outside** this repository.
3. Run the trusted Admin SDK script:

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\secure\path\service-account.json"
node scripts/set-admin.mjs your-admin-email@domain.com
```

This sets `{ admin: true }` custom claims on the user's Firebase Auth token and writes `admins/{uid}` in Firestore. Ask the admin to sign out and sign back in at `/admin/login`.

---

## 4. Configure Store Location for 20 KM Delivery
1. Log into `/admin/login` with your administrator account.
2. Open **Shop Location** in the Admin Dashboard sidebar.
3. Enter your actual boutique street address and exact `shopLatitude` / `shopLongitude` (or click **Use Current Shop GPS** when at the store), keep `deliveryRadiusKm` at `20`, and save.
4. Optionally open **Products** and click **Seed Starter Catalog to Firestore** to populate your initial flower inventory.
