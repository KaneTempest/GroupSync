# GroupSync — Modular Interactive Web Application

**Course:** ITEC 4010 A — Systems Analysis and Design (York University)  
**Instructor:** Professor David Kwan  
**Team:** Danny Lin, Abilaksan Logathasan, Jouhan Pathmanathan, Gordon Wu  

GroupSync is a modular, multi-file interactive web application prototype built with vanilla **HTML5, CSS3, and JavaScript** with **`localStorage` persistence**. It requires **no build tools, no npm packages, and no backend installation**, and runs directly in any modern desktop browser.

---

## Architecture & Folder Structure

The codebase strictly separates concerns according to the **Entity–Control–Boundary (EBC)** architectural pattern (Deliverable 2 — Design Decision Record 1) and the `User` → `Student` / `Instructor` inheritance hierarchy (Design Decision Record 2):

```text
groupsync-app/
├── index.html                                # Entry HTML shell loading modular CSS & JS in EBC order
├── README.md                                 # Setup, run instructions & implemented vs. simulated notes
├── css/
│   ├── variables.css                         # York University color palette, radii & shadow tokens
│   ├── layout.css                            # Topbar, grids, tabs & authentication layout
│   └── components.css                        # Cards, Likert form, score ring, charts, tables & toasts
└── js/
    ├── config/
    │   └── constants.js                      # 9-question 1-5 Likert bank, status enums & NFR thresholds
    ├── entities/                             # <<entity>> layer (DDR 1 & DDR 2)
    │   ├── User.js                           # User superclass + Student & Instructor subclasses
    │   ├── StudentProfile.js                 # 0..1 StudentProfile (availability, skillSet, workStyle)
    │   ├── Course.js                         # Course & Enrollment entities (BR1-BR3)
    │   ├── Team.js                           # Team entity storing matchScore & min/max bounds
    │   ├── Task.js                           # Task entity (To Do, In Progress, Completed)
    │   └── IssueReport.js                    # IssueReport entity (Open, Under Review, Resolved)
    ├── data/
    │   ├── seedData.js                       # Realistic York University ITEC 4010A & ITEC 3020B mock data
    │   └── store.js                          # localStorage persistence engine & Reset Demo utility
    ├── services/                             # Simulated external integrations
    │   ├── SSOService.js                     # Simulated Passport York SSO verifier & token generator (C1)
    │   ├── EmailService.js                   # Simulated match notification email outbox (FR7)
    │   └── BackupService.js                  # Downloadable JSON database export & restore (NFR8)
    ├── controllers/                          # <<control>> layer (DDR 1)
    │   ├── AuthenticateController.js         # Sign-in, registration, sessions & login audit logs (FR1, NFR4)
    │   ├── CourseController.js               # Course CRUD & enrollment via unique code (FR2, FR3, BR1-BR3)
    │   ├── MatchingController.js             # 9-Q scoring, high-with-low balancing & match score (FR4-FR7, NFR1)
    │   └── CollaborationController.js        # Tasks, stacked & comparative charts, issues & RBAC (FR8-FR10, NFR3)
    ├── boundaries/                           # <<boundary>> UI layer (DDR 1)
    │   ├── uiUtils.js                        # HTML escaping, toast alerts & latency badge (NFR2)
    │   ├── LoginUI.js                        # Passport York SSO login, register & one-click demo buttons
    │   ├── StudentUI.js                      # Courses/Teams, 9-Q Profile, Tasks, Issue Reporting & Email Inbox
    │   └── InstructorUI.js                   # Course Manager, Matching, Contribution Charts, Issues & Backups
    └── app.js                                # Main router, Quick Account Switcher & Reset Demo controls
```

---

## Setup & Run Instructions

### Option 1: Open Directly in Browser (Fastest — Zero Setup)
1. Unzip `groupsync-webapp.zip`.
2. Open `groupsync-app/index.html` by double-clicking it in your file explorer (Chrome, Edge, Firefox, or Safari).
   *(Scripts load in explicit dependency order under the `window.GroupSync` namespace, avoiding `file://` ES module CORS restrictions.)*

### Option 2: Run via Local HTTP Server (Recommended for Development)
Using Python 3:
```bash
cd groupsync-app
python3 -m http.server 8000
```
Then open **http://127.0.0.1:8000** in your browser.  
*(Alternatively, open `groupsync-app/` in VS Code and click **Go Live** using the Live Server extension.)*

---

## Pre-Seeded Demo Accounts & Walkthrough

All pre-seeded accounts use password **`york1234`**, or switch accounts instantly using the **One-Click Demo Buttons** on the sign-in page or the **Quick Account Switcher** dropdown in the topbar.

| Role | Name | Username | Recommended Demo Scenario |
| :--- | :--- | :--- | :--- |
| **Instructor** | Professor David Kwan | `dkwan` | Create/delete courses, click **Generate Matching Teams** on `ITEC3020B`, view **Contribution Charts**, triage **Issue Reports**, inspect **SSO Login Logs**, and export/restore a **JSON Backup**. |
| **Student** | Danny Lin | `dlin` | Pre-matched into `ITEC4010A` with a 0–100 Match Score ring, active **Team Tasks**, **Email Inbox**, confidential **Issue Reporting**, and **Test NFR3 Guard** button. |
| **Student** | Noah Kim | `nkim` | Enrolled in `ITEC4010A` **without** a profile yet (demonstrates the `0..1 StudentProfile` modeling decision and live 9-question `/45` scoring). |
| **Student** | Chloe Tremblay | `ctremblay` | Not yet enrolled in `ITEC4010A` (demonstrates joining a course via unique code `ITEC4010A`). |

Click **Reset Demo** in the topbar at any time to wipe `localStorage` and regenerate the clean ITEC 4010A / ITEC 3020B dataset.

---

## Implemented vs. Simulated Components

### Fully Implemented in This Prototype
- **EBC Architecture & Inheritance (DDR 1 & DDR 2):** Distinct `entities/`, `controllers/`, and `boundaries/` modules with `Student` and `Instructor` inheriting from `User`, `Enrollment` mediating `Student`–`Course`–`Team` (enforcing **BR1**), and separate `0..1 StudentProfile`.
- **Course Management & Enrollment (FR2, FR3, BR1–BR3):** Instructors create/delete courses with enforced `[minTeamSize, maxTeamSize]` bounds; students join via unique course codes (`ITEC4010A`, `ITEC3020B`, or new codes); instructors can directly enroll students.
- **9-Question Student Profile (FR4, NFR5):** Interactive 1–5 Likert form across Availability, Skill Set, and Work Style with real-time category subtotals (`/15`) and total score (`/45`).
- **Balanced Team Matching & 0–100 Score (FR5, FR6, NFR1):** High-with-low snake-draft algorithm honoring instructor team size bounds and calculating a transparent 0–100 compatibility score (Balance 40%, Availability Alignment 35%, Skill Coverage & Work Style Fit 25%) in milliseconds.
- **Team Task Board & Instructor Contribution Charts (FR8, FR9):** Creating tasks or updating task statuses (`To Do`, `In Progress`, `Completed`) immediately updates both stacked per-member bars and comparative completed-task bar charts in the Instructor dashboard.
- **Confidential Issue Reporting & RBAC Security (FR10, NFR3):** Students can submit confidential issue reports while controller-level role checks strictly block students from viewing contribution charts, issue reports, or audit logs (verifiable via the **Test NFR3 Guard** button).
- **Login Audit Logging & Latency Monitoring (NFR2, NFR4, NFR6):** Every successful and failed login is persisted in `loginLogs`; controller execution times display live in the topbar (`Op: X.X ms`, well under 2,000 ms). Out-of-scope chat, file sharing, and video/voice calling are intentionally omitted.
- **Database Backup & Restore (NFR8):** Exports a real downloadable `.json` snapshot of the application state and supports restoring from any exported snapshot.

### Simulated Components (Client-Side Prototype Scope)
- **Passport York SSO (FR1, C1 — `js/services/SSOService.js`):** Simulates York University single sign-on locally with deterministic password hashing and `PYSSO-*` tokens rather than live SAML 2.0 / OIDC federation (which requires university IT authorization and funding).
- **Database Persistence (`js/data/store.js`):** Uses browser `localStorage` so the app runs cleanly without installing a database server; production deployment would back the exact same EBC controllers with a relational database (PostgreSQL / SQLite).
- **Email Notification Delivery (FR7 — `js/services/EmailService.js`):** Formats and persists match notification emails into an in-app Student Inbox and Instructor Outbox instead of dispatching live SMTP mail.
- **Automated Daily Backup Schedule & 1,000-User Concurrency (NFR7, NFR8, NFR9):** Backups are triggered on demand in the browser UI; production deployment would pair server-side scheduled daily backups with horizontal web workers and connection pooling to support 1,000+ concurrent users.
