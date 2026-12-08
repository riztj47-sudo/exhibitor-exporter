# Exhibitor Exporter

A beginner-friendly web app that extracts exhibitor names and website addresses from public event directories and exports them as CSV.

## Run with Docker

1. Install Docker Desktop.
2. Open a terminal in this project folder.
3. Run `docker compose up --build`.
4. Open http://localhost:8000.

## Run without Docker

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the local address shown by Vite, normally http://localhost:5173.

## Use the app

1. Enter a public exhibitor-directory URL.
2. Click **Find exhibitors**.
3. Review or edit the results.
4. Click **Download CSV**.

Only use publicly accessible pages that you are allowed to access. This app does not bypass sign-ins or CAPTCHAs.
