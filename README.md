# Market Performance Analysis

A role-based web application for recording daily vessel hire rates and market rates by region, and comparing individual vessel performance with aggregated market performance.

## Features

- JWT authentication with Admin and Office User roles.
- Admin-only creation and modification of regions, vessels, and daily performance records.
- Read-only access to dashboards for authenticated Office Users.
- Region and vessel master-data management (create, list, edit, delete).
- Daily performance records with date, hire rate, market rate, and HS code.
- Individual vessel dashboard with date filtering and hire/market rate comparison.
- Aggregated dashboard showing daily and overall sums; HS codes are excluded from aggregation.
- Database constraints prevent duplicate vessel/date records and negative rates. Foreign-key `PROTECT` rules preserve referenced historical data.
- Axios authentication handling with access-token refresh.

## Technology

- Backend: Python, Django 5.2, Django REST Framework, SimpleJWT.
- Database: PostgreSQL.
- Frontend: React, Vite, React Router, Axios, Recharts.

## Architecture

```text
market-performance/
├── backend/
│   ├── config/       # Django settings, URLs, WSGI/ASGI
│   ├── accounts/     # Custom user, roles, JWT authentication
│   └── performance/ # Region, Vessel, DailyPerformance, APIs
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
├── README.md
└── .gitignore
```

## Database structure

- **User**: Django custom user with `ADMIN` or `OFFICE_USER` role.
- **Region**: unique region name, description, active flag, timestamps.
- **Vessel**: belongs to one Region; vessel name is unique within its region.
- **DailyPerformance**: belongs to one Vessel; contains date, market rate, hire rate and HS code. A vessel can have at most one record per date. Both rates must be non-negative.

Deletion uses `PROTECT`: a region referenced by a vessel cannot be deleted, and a vessel referenced by performance records cannot be deleted.

## Prerequisites

- Python 3.10 or later (the project was developed with Python 3.14).
- Node.js compatible with the installed Vite version (Node.js 22+ recommended).
- PostgreSQL 15+ and a database/user with permission to connect.

## Backend setup (Windows PowerShell)

```powershell
cd backend
py -3.14 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` with your PostgreSQL credentials. Create the database before migrating:

```sql
CREATE DATABASE market_performance;
```

Then run:

```powershell
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Backend runs at `http://127.0.0.1:8000/`. The superuser is assigned the `ADMIN` application role automatically. To create an Office User, create a user through Django Admin or Django shell and set `role='OFFICE_USER'`.

### Backend automated tests

Tests use an isolated in-memory SQLite database; the application itself uses PostgreSQL through `.env`.

```powershell
python manage.py test accounts performance --settings=config.test_settings
```

## Frontend setup (separate terminal)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend runs at the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend `.env` value must end with `/`.

## Frontend checks

```powershell
npm run lint
npm run build
```

## API endpoints

All API endpoints are under `/api/` and require a JWT access token except login.

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/login/` | Obtain access/refresh tokens | Public |
| POST | `/api/auth/refresh/` | Refresh access token | Refresh token |
| GET | `/api/auth/me/` | Current user profile | Authenticated |
| GET, POST | `/api/regions/` | List/create regions | Read: authenticated; write: Admin |
| GET, PUT, PATCH, DELETE | `/api/regions/{id}/` | Retrieve/update/delete region | Read: authenticated; write: Admin |
| GET, POST | `/api/vessels/` | List/create vessels | Read: authenticated; write: Admin |
| GET, PUT, PATCH, DELETE | `/api/vessels/{id}/` | Retrieve/update/delete vessel | Read: authenticated; write: Admin |
| GET, POST | `/api/performance/` | List/create daily records | Read: authenticated; write: Admin |
| GET, PUT, PATCH, DELETE | `/api/performance/{id}/` | Retrieve/update/delete record | Read: authenticated; write: Admin |
| GET | `/api/dashboard/vessel/?vessel_id={id}` | Individual vessel time series | Authenticated |
| GET | `/api/dashboard/aggregated/` | Daily and overall sums | Authenticated |

Optional date filters use `from_date=YYYY-MM-DD` and `to_date=YYYY-MM-DD`. Performance listing also supports `vessel_id` and `region_id` filters. Dashboard date ranges are validated.

## Environment variables

See `backend/.env.example` and `frontend/.env.example`. Never commit actual `.env` files or production credentials. `SECRET_KEY` must be a strong private value outside local development.

## Screenshots

Add current screenshots of the Login page, Admin overview, Daily Data Entry, Manage Regions, Manage Vessels, Individual Performance, and Aggregated Performance to a `docs/screenshots/` directory if screenshots are required by the submission instructions. No screenshots are fabricated or included in this source archive.

## Submission notes

Do not include Python virtual environments, `node_modules`, frontend build output, local `.env` files, database dumps containing personal data, or editor caches. Install dependencies using the instructions above.
