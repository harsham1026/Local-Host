# POLICE360 Production Deployment Guide

## Architecture
- **Frontend:** Vercel (`public/` static site built via `npm run build:vercel`)
- **Backend:** Render (`server.js` Express API via `npm start`, health check `/health`)
- **Database:** MongoDB Atlas (`police360` database)

## 1. Backend Environment Variables (Render)
Set these in the Render Dashboard → **Environment**:
- `NODE_ENV`: `production`
- `MONGODB_URI`: Your MongoDB Atlas connection string (targeting `/police360`)
- `JWT_SECRET`: Strong random secret string
- `FRONTEND_URL`: Your deployed Vercel frontend URL (e.g. `https://your-app.vercel.app`)
- `ALLOW_VERCEL_PREVIEWS`: `true` (optional, allows `*.vercel.app` preview deployments)

## 2. Frontend Environment Variables (Vercel)
Set these in the Vercel Dashboard → **Settings → Environment Variables**:
- `API_BASE_URL`: Your deployed Render backend URL (e.g. `https://police360-backend.onrender.com`)

## 3. MongoDB Atlas Security
- **Database User:** Grant `readWrite` on the `police360` database only (avoid `atlasAdmin` in production).
- **Network Access:** Add Render's static outbound IP addresses. If temporary `0.0.0.0/0` access is enabled for a hackathon demo, restrict it to Render's outbound IPs immediately afterward.
