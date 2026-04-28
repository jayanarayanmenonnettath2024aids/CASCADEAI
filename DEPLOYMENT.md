# CascadeIQ Deployment

Fastest path:

1. Deploy the backend to Render.
2. Deploy the frontend to Vercel.
3. Point the frontend at the backend URL.

## Backend deployment on Render

Use the root repository with [render.yaml](render.yaml).

Required env vars:

- `ALLOWED_ORIGINS` - comma-separated frontend origins, for example `https://your-frontend.vercel.app`
- `AI_ENGINE_URL` - optional external engine URL, for example `http://127.0.0.1:8050` or a deployed URL
- `GCP_PROJECT` - only if you are using the real Pub/Sub / Vertex / BigQuery path

Render start command:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

## Frontend deployment on Vercel

Use the `frontend` folder as the project root.

Required env vars:

- `NEXT_PUBLIC_API_BASE_URL` - backend URL, for example `https://cascadeiq-backend.onrender.com`

Build command:

```bash
npm run build
```

Start command:

```bash
npm run start
```

## Local production-like test

Backend:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Frontend:

```bash
cd frontend
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8000'
npm run build
npm run start
```
