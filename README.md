# SAIQ — Smart Attendance IQ
### Complete Full-Stack Student Attendance Intelligence Platform
> *"Attendance is more than a number. Don't just record attendance. Understand it, predict problems, and keep everyone connected."*

---

## 1. Product Vision & Architecture

**SAIQ (Smart Attendance IQ)** is a comprehensive higher-education platform designed to transform attendance tracking into actionable academic intelligence. Connecting **Students**, **Teachers**, **Parents**, **Administrators**, and **Academic Coordinators**, SAIQ unites real-time dynamic QR attendance, predictive mathematical risk modeling, absence recovery packages, and multi-channel guardian communications.

### Technology Stack
- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS, Recharts, Lucide React, HTML5-QRCode, Canvas-Confetti.
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, Socket.IO, JWT Authentication, bcryptjs, Multer, QRCode.
- **Database**: MongoDB (local or Atlas) with 16 normalized Mongoose schemas, compound unique indexes preventing duplicate check-ins, and persistent immutable audit logs for record corrections.

---

## 2. Design System — Modern Academic Editorial

Adhering strictly to human product designer craftsmanship and magazine-inspired typography tailored for higher education:

| Token | Hex Code | Purpose |
| :--- | :--- | :--- |
| **Main Background** | `#F7F8F5` | Clean off-white academic canvas |
| **Card Background** | `#FFFFFF` | Crisp white card surfaces |
| **Secondary Surface** | `#EEF0EA` | Subtle neutral panel backgrounds |
| **Primary Text** | `#252A26` | Charcoal ink typography |
| **Primary Accent** | `#496653` | Deep forest green (active nav, compliant states, key actions) |
| **Secondary Accent** | `#8B967A` | Muted olive highlights & charts |
| **Borders & Dividers** | `#DDE1D8` | Crisp 1px subtle grey-green hairline borders |
| **Muted Text** | `#747B73` | Secondary labels and metadata |
| **Crimson (Shortage)** | `#A43E32` | Attendance shortages & urgent notices |
| **Amber (Warning)** | `#B87B28` | Borderline attendance & pending leaves |
| **Slate (Info)** | `#3B596A` | Informational academic states |

- **Typography**: `DM Serif Display` for editorial page headings; `Inter` and `DM Sans` with tabular figures (`font-variant-numeric: tabular-nums`) for body text, tables, and data visualizations.
- **Geometry**: Restrained rectangular geometry (`rounded-md`, 4px–6px), subtle micro-shadows (`box-shadow: 0 1px 3px rgba(37,42,38,0.05)`), and zero neon/floating gradients.

---

## 3. The 5 User Roles & Pre-Configured Demo Accounts

A **1-Click Quick Demo Switcher** is embedded in the top banner and login screen for instantaneous evaluation.

| Role | Demo Email | Name & Profile Highlights | Demo Password |
| :--- | :--- | :--- | :--- |
| **Student (At Risk)** | `aarav@saiq.edu` | Aarav Sharma (CS-5A, 68.4% attendance — triggers shortage alerts) | `Demo@123` |
| **Student (High Achiever)** | `maya@saiq.edu` | Maya Patel (CS-5A, 92.1% attendance — exemplary honors standing) | `Demo@123` |
| **Teacher** | `elena@saiq.edu` | Prof. Elena Vance (Head of CS, teaches DSA & Computer Networks) | `Demo@123` |
| **Parent** | `rajiv@saiq.edu` | Rajiv Sharma (Linked to Aarav, receives SMS & shortage alerts) | `Demo@123` |
| **Administrator** | `admin@saiq.edu` | Dr. Katherine Howard (Dean of Academic Affairs, policy governance) | `Demo@123` |
| **Academic Coordinator** | `coordinator@saiq.edu` | Dr. Marcus Reed (Faculty duty roster & substitute teacher assignments) | `Demo@123` |

---

## 4. Core Modules & Standout Capabilities

### 1. Smart Dynamic QR Attendance (Anti-Spoofing & Live Socket.IO Feed)
- **20-Second Cryptographic Rotation**: Tokens rotate dynamically every 20 seconds using cryptographically signed timestamps, preventing screenshot sharing.
- **PIN Fallback**: Includes a 6-character alphanumeric classroom PIN for devices with camera issues.
- **Anti-Duplicate Enforcement**: MongoDB compound unique index (`{ session: 1, student: 1 }`) prevents duplicate check-ins.
- **Live Faculty Stream**: As students scan or enter their PIN, their name and roll number appear on the faculty screen in real-time via WebSockets.
- **Presence Limitations Disclaimer**: Transparently notes that QR code freshness validates session participation while faculty spot-checks remain the definitive institutional authority.

### 2. Standout Feature: Attendance Risk Prediction Engine
- Real mathematical formula comparing actual student records against configurable institutional thresholds.
- **Exact Recovery Target Formula**:
  $$\text{Classes Needed to Reach 75\%} = \left\lceil \frac{0.75 \times T - A}{1 - 0.75} \right\rceil$$
- **Safe Skips Buffer**:
  $$\text{Safe Skips Remaining} = \left\lfloor \frac{A - 0.75 \times T}{0.75} \right\rfloor$$

### 3. Standout Feature: Interactive "What-If" Scenario Simulator
- Students adjust interactive sliders to project their future trajectory:
  - *"If I attend the next $X$ consecutive lectures..."*
  - *"If I miss the next $Y$ lectures..."*
- Instantly recalculates projected aggregate and subject percentages against institutional pass marks.

### 4. Standout Feature: Absence Recovery Assistant
- Every missed class automatically aggregates:
  - The syllabus topic taught on that date
  - Teacher presentation slides and notes
  - Practice exercises and tutorial assignments
- One-click downloads allow students to catch up immediately after an absence.

### 5. Standout Feature: Guardian Alert Hub & Telephony Simulator
- Automated triggers for attendance dropping below policy thresholds.
- **Parent Alert Acknowledgement**: Guardians must click *"Acknowledge Notice"*, which logs their identity and timestamp in official institutional records.
- **Transparent Channel Labeling**: Clearly distinguishes actual in-app notifications from simulated SMS and Email previews.

### 6. Configurable Policies & Leave Accounting
- System administrators can dynamically configure thresholds (e.g. 75% minimum, 65% warning, 55% critical).
- **Approved Leave Treatment Policy**: Selectable between `excused_neutral` (recorded but not counted as present), `excused_exempt` (excluded from denominator), and `excused_counted`.
- **Examination Eligibility Notice**: Configurable statutory circular text.

### 7. Immutable Attendance Correction Audit Trail
- Faculty or administrators can correct records only with a mandatory justification reason.
- Every modification is cataloged in the `AttendanceAuditLog` with previous status, new status, modifier user ID, and justification.

### 8. Teacher Availability & Substitute Reallocation
- Faculty update duty status (Available, Busy, Unavailable, On Leave).
- The Academic Coordinator schedule monitor detects vacant periods and assigns available substitutes with automated student/faculty notifications.

---

## 5. Getting Started & Execution

### Prerequisites
- Node.js v18+
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection URI)

### Environment Configuration
Copy [`server/.env.example`](server/.env.example) to `server/.env` and update the values for your environment:
```bash
cp server/.env.example server/.env
```
Required variables: `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`.

### Installation & Seeding
```bash
# 1. Install server dependencies
cd server
npm install

# 2. Seed database with multi-role realistic records (45 days history)
npm run seed

# 3. Start backend API server (runs on http://localhost:5000)
npm start

# 4. In a separate terminal, install and run client (runs on http://localhost:5173)
cd ../client
npm install
npm run dev
```

### Production Build (Single-Server Mode)
```bash
# Build React frontend into client/dist
npm run build

# Start Express server (automatically serves client/dist + /api + Socket.IO)
npm run server
```

Open your browser to `http://localhost:5173` (dev) or `http://localhost:5000` (production build). Use the **1-Click Demo Accounts Selector** to explore each role!

---

## 6. Project Structure

```text
SAIQ/
├── client/          # React + Vite frontend
│   └── src/
│       ├── components/   # Reusable UI, layout, and QR components
│       ├── context/      # Auth and Socket.IO contexts
│       ├── pages/        # Role-specific dashboards and modules
│       └── services/     # API client wrapper
├── server/          # Node.js + Express + MongoDB backend
│   ├── config/           # Database connection & auto-seed check
│   ├── controllers/      # Route handlers per module
│   ├── middleware/       # JWT auth, RBAC, and Multer upload validation
│   ├── models/           # 16 Mongoose schemas with unique/compound indexes
│   ├── routes/           # REST API route definitions
│   ├── services/         # QR rotation, notifications, and risk intelligence
│   ├── uploads/          # Runtime upload target (contents gitignored)
│   ├── .env.example      # Environment variable template
│   ├── seed.js           # Demo data seeder
│   └── server.js         # Express + Socket.IO entry point
└── package.json     # Root workspace orchestration scripts
```
# SAIQ – AI Powered Platform

 **Live Demo:** [Open SAIQ](https://saiq-platform.netlify.app/)

