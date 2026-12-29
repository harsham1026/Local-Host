# POLICE360 — Render + MongoDB Atlas Deployment Guide

## Architecture
- **Unified Render Web Service:** Node.js + Express (`server.js`) serving both the frontend (`public/`) and all `/api/*` + `/health` endpoints on the same origin.
- **Database:** MongoDB Atlas (`police360` database).

## Deploy on Render
1. Open https://dashboard.render.com → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository `harsham1026/Local-Host` (`main` branch).
3. Render automatically reads `render.yaml`:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
4. Set these **Environment Variables** in Render:
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: Your MongoDB Atlas connection string (targeting `/police360`)
   - `JWT_SECRET`: Auto-generated or strong random secret
   - `FRONTEND_URL`: (Optional) Your Render service URL, e.g. `https://police360-hrms.onrender.com`
5. In **MongoDB Atlas → Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` temporarily during the hackathon demo, then restrict afterward).
