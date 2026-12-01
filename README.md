# ART SWARAJ FLOWERS — Complete E-Commerce & Admin Platform

A luxury, mobile-first flower e-commerce storefront and administrator control center built with **React, Vite, Tailwind CSS, Framer Motion, and Firebase** (Authentication, Cloud Firestore, Firebase Storage, and Cloud Functions).

---

## Key Features

### Customer Storefront
- **Luxury Floral Aesthetic**: Soft Pink (`#F8DDE5`), Cream (`#FFF9F2`), Rose Pink (`#D96C91`), Dark Brown (`#352A2A`), and White (`#FFFFFF`) with `Cormorant Garamond` and `Plus Jakarta Sans`.
- **Interactive Touch/Click Bubbles**: Lightweight, reduced-motion-aware decorative soft-pink and white bubbles on pointer/touch interactions (`src/Components/ClickBubbles.jsx`).
- **Customer Authentication Gate**: Viewing product details or adding flowers to cart prompts unauthenticated guests to sign in or register (`src/Pages/Auth.jsx`), then automatically returns them to their selected flower. Includes Forgot Password and Account/Orders history (`src/Pages/Account.jsx`).
- **20 KM Delivery Radius System**:
  - Uses browser Geolocation or address lookup + accurate **Haversine formula** (`src/Utils/distance.js`).
  - Backend Cloud Function (`validateDeliveryAndCreateOrder`) independently validates distance against `adminSettings/storeConfig`, verifies product prices, and deducts stock atomically via a Firestore Transaction.
  - Customers outside 20 KM receive a welcoming modal offering **Visit Our Shop** (saves a `shopVisits/` request to Firestore) or **Continue Shopping**.

### Administrator Portal (`/admin/login` & `/admin`)
- **Separate Secure Admin Login**: Accessible via a discreet shield/lock icon at the bottom of the homepage (`Home.jsx`). Verified via Firebase Custom Claims (`admin: true`) or the server-managed `admins/{uid}` allowlist.
- **8 Dashboard Modules**:
  1. **Overview & Sales Analytics**: Real-time KPI cards + Daily/Weekly/Monthly animated revenue & order graphs + product-wise sales (`SalesCharts.jsx`).
  2. **Order Management**: View order details, accept/reject/process/ship/deliver/cancel orders with atomic stock restoration on cancellation or rejection.
  3. **Product Management**: Add/edit/delete flowers, upload images to Firebase Storage, set categories/discounts/featured flags, or seed the starter catalog.
  4. **Inventory Management**: Track total, sold, remaining stock, low-stock alerts, and quick restock.
  5. **Payment Management**: Order payment status ledger (`Paid` only set through verified Razorpay signature check).
  6. **Customer Management**: Registered customers with order count and spend totals.
  7. **Shop Visit Management**: Out-of-radius customer visit bookings and status updates.
  8. **Shop Location Settings**: Configure actual shop address, latitude, longitude, and delivery radius (`20 KM`).

---

## Local Development

1. Install frontend dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Firebase web app credentials:
   ```bash
   cp .env.example .env
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

---

## Firebase & Vercel Deployment

- See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for Firebase Authentication, Firestore Rules (`firestore.rules`), Storage Rules (`storage.rules`), Cloud Functions (`functions/index.js`), and Admin SDK setup (`scripts/set-admin.mjs`).
- `vercel.json` is preconfigured with SPA rewrites so React Router paths (`/shop`, `/auth`, `/admin`, `/checkout`, etc.) work seamlessly on Vercel. Add your `VITE_FIREBASE_*` keys in Vercel Project Settings → Environment Variables.
