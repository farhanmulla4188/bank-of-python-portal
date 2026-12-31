# F.M FINANCIAL frontend

This directory contains the React customer and administrator portal, built
with Vite. The frontend calls the FastAPI backend; start the backend from
the repository's `backend` directory before using authenticated features.

## Requirements

- Node.js and npm
- The backend running locally at `http://127.0.0.1:8000`, unless the API
  base URL is overridden

## Run locally

From this directory in PowerShell:

```powershell
npm ci
npm run dev
```

Vite prints the local URL when the development server starts. The API
client defaults to `http://127.0.0.1:8000/api/v1`. To override it, create
`.env.local` in this directory:

```text
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

This is a non-secret frontend setting. If using a different frontend
origin, configure that origin in the backend's `CORS_ORIGINS`.

## Verify changes

```powershell
npm run lint
npm run build
```

The production bundle is written to `dist/`. See the root README for
backend setup, database configuration, API documentation, and test
instructions.
