# Deployment Guide (Vercel)

## 1) Push the repository
Push the `main` branch to GitHub.

## 2) Create a Vercel project
1. Open Vercel dashboard.
2. Import the GitHub repository.
3. Set **Root Directory** to `web`.
4. Keep framework as **Next.js**.

## 3) Configure production environment variables
Add the following in Vercel Project Settings -> Environment Variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Only the public anon key is used in the frontend. Do not configure or expose the Supabase service role key.

## 4) Deploy
Trigger the first deployment. Vercel runs:

- install: `npm ci`
- build: `npm run build`

## 5) Post-deploy verification
- App loads and auto-creates anonymous guest session.
- Board reads/writes tasks.
- Drag-and-drop persists status changes.
- Assignees and labels work as expected.
