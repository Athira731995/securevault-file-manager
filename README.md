# SecureVault – Personal File Manager

A full-stack portfolio project built with React, FastAPI, SQLAlchemy and SQLite. Users can register, sign in, and upload, list, download and delete their own files.

## Features

- Registration and login with Argon2 password hashing
- JWT bearer-token authentication
- Protected React dashboard
- Private file upload, listing, download and deletion
- Per-user file ownership checks on every file endpoint
- File extension/content-type allowlist and 10 MB limit
- Random server-side storage names (original filenames are never used as paths)
- SQLite + SQLAlchemy
- Swagger API documentation at `/docs`

## Architecture

- `frontend/`: React + Vite application
- `backend/app/`: FastAPI routes, SQLAlchemy models, authentication and security
- `backend/uploads/`: local file storage (ignored by Git)

## Requirements

- Python 3.10+
- Node.js 18+
- Git

## Run locally

### 1. Backend

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:
```powershell
.venv\Scripts\Activate.ps1
```

macOS/Linux:
```bash
source .venv/bin/activate
```

Install dependencies:
```bash
pip install -r requirements.txt
```

Create your local environment file:
- Windows: `copy .env.example .env`
- macOS/Linux: `cp .env.example .env`

Generate a strong secret key:
```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```
Paste the generated value into `SECRET_KEY` in `backend/.env`. Do not commit `.env`.

Start the API:
```bash
uvicorn app.main:app --reload
```

Check:
- API health: http://localhost:8000/api/health
- Swagger docs: http://localhost:8000/docs

### 2. Frontend (open a second terminal)

```bash
cd frontend
npm install
```

Create `.env` from `.env.example` (or use the default localhost API URL):
- Windows: `copy .env.example .env`
- macOS/Linux: `cp .env.example .env`

Start React:
```bash
npm run dev
```

Open http://localhost:5173

## Try the app

1. Register an account using an email and a password of at least 10 characters.
2. Sign in.
3. Upload a PDF, PNG, JPG, TXT, DOCX or CSV (maximum 10 MB).
4. Download and delete your uploaded file.
5. Register a second account and verify that it cannot see or download the first account's files.

## API endpoints

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/health` | Health check | No |
| POST | `/api/auth/register` | Create account | No |
| POST | `/api/auth/login` | Get JWT | No |
| GET | `/api/auth/me` | Current user | Yes |
| POST | `/api/files` | Upload a file | Yes |
| GET | `/api/files` | List own files | Yes |
| GET | `/api/files/{id}/download` | Download own file | Yes |
| DELETE | `/api/files/{id}` | Delete own file | Yes |

## Security notes and production hardening

This is a learning/portfolio project, not a security-audited production service.

- Passwords are **hashed**, not reversibly encrypted, using Argon2.
- JWT tokens are stored in browser localStorage in this demo. For production, consider short-lived access tokens with refresh-token rotation and secure, HttpOnly, SameSite cookies, plus CSRF protections where applicable.
- The upload allowlist checks extension and declared content type. For production, also inspect file signatures/magic bytes, scan uploads for malware, consider quotas/rate limits, and store files in private object storage.
- Local disk storage is suitable for local development, not multi-instance hosting. Back up the database and files together.
- Use HTTPS in deployment, a managed database, secret manager, restrictive CORS, rate limiting, audit logging and monitoring.
- Add account verification, password reset, brute-force protection and automated tests before production use.
- Avoid serving uploaded files inline from the application origin.

## Suggested next enhancements

- Search, sorting and pagination
- Password reset and email verification
- Admin dashboard and audit logs
- S3-compatible object storage
- Docker Compose
- Pytest backend tests and Playwright frontend tests
- CI with GitHub Actions

## Push to GitHub

1. Create a new **public** GitHub repository named `securevault-file-manager`.
2. Do not initialize it with a README if you already have this README.
3. From the project root, run:

```bash
git init
git add .
git status
git commit -m "Build SecureVault full-stack file manager"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/securevault-file-manager.git
git push -u origin main
```

4. Replace `YOUR-USERNAME` with your GitHub username.
5. Confirm `.env`, database files, uploaded files, `node_modules` and `.venv` are not staged. The `.gitignore` files exclude these.
6. Add screenshots and a short demo GIF to the README after running the project.

## Portfolio description

**SecureVault – Secure Personal File Manager**

Built a full-stack file management application using React and FastAPI. Implemented user registration, JWT authentication, Argon2 password hashing, protected file upload/download/delete APIs, file validation, per-user authorization, SQLAlchemy ORM and SQLite persistence. Designed a responsive React dashboard and documented REST APIs with Swagger/OpenAPI.
