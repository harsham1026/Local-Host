# POLICE360

A web-based Police Station HRMS and Smart Duty Roster Management System, built around Vinobhanagara Police Station, Shivamogga. It manages personnel, duty allocation, attendance, leave and manpower availability.

## Features

- **Smart duty roster:** daily, weekly, monthly or custom rosters that consider leave, availability, rank eligibility, night-duty rotation, workload balance and geo assignments
- **Personnel management:** profiles, service register, profile correction requests and documents
- **Attendance and leave:** duty check-in, attendance register and reports, leave requests and approvals
- **Geo operations:** beats and officer assignments on a Leaflet map
- **Payroll:** salary profiles, payroll records and salary slips
- **Transfers:** transfer orders with submission, review, approval, relieving and joining
- **Access control and audit:** JWT sign-in, role-based permissions and audit logs

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript, Leaflet |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens, bcryptjs |
| Hosting | Render, MongoDB Atlas |

## Getting started

### Prerequisites

- Node.js 20.19 or later
- MongoDB (optional for local development)

### Installation

```bash
git clone https://github.com/harsham1026/Local-Host.git
cd Local-Host
npm install
cp .env.example .env
npm start
```

Open http://localhost:3000.

If MongoDB is not reachable outside production, the app starts a temporary in-memory database. Data in it is lost when the server stops. An empty database is seeded with sample data on startup.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default `3000`) |
| `MONGODB_URI` | In production | MongoDB connection string |
| `JWT_SECRET` | In production | Long random string used to sign tokens |
| `DB_NAME` | No | Overrides the database name |
| `FRONTEND_URL` | No | Comma-separated allowed CORS origins |
| `NODE_ENV` | No | Set to `production` when deployed |

### Seeding

```bash
npm run seed
```

**Warning:** this deletes existing data in the seeded collections before inserting sample records.

## Demo login

Seeded accounts use the password `police360`. These are for local demos only.

| User ID | Role |
|---|---|
| `HRMS` or `SP` | HRMS administrator |
| `CPI-1` | Circle Police Inspector |
| `SI-1` | Sub-Inspector |
| `ASI-1` | Assistant Sub-Inspector |
| `HC-1` | Head Constable |
| `PC-1` | Police Constable |
| `WPC-1` | Woman Police Constable |

## Project structure

```
├── data/         Station reference data
├── middleware/   Authentication and role checks
├── models/       Mongoose schemas
├── public/       Frontend
├── routes/       REST API handlers
├── services/     Roster engine and strength calculation
├── seed.js       Sample data
└── server.js     Entry point
```

## API overview

All endpoints except login and health checks require an `Authorization: Bearer <token>` header.

| Base path | Purpose |
|---|---|
| `/api/auth` | Login |
| `/api/dashboard` | Dashboard summary |
| `/api/personnel`, `/api/profile` | Personnel and profiles |
| `/api/roster`, `/api/duty-roles` | Rosters and duty roles |
| `/api/attendance`, `/api/leaves` | Attendance and leave |
| `/api/operations`, `/api/geo` | Station operations and beats |
| `/api/payroll`, `/api/transfers` | Payroll and transfers |
| `/api/documents`, `/api/audit` | Documents and audit logs |
| `/api/sp` | SP-level views |
| `/health`, `/api/health` | Health checks |

## Deployment

The repository includes `render.yaml`. See [DEPLOYMENT.md](DEPLOYMENT.md) for Render and MongoDB Atlas setup.

## Disclaimer

This is a demonstration project that uses sample data. It is not an official Karnataka State Police system.
