# Class 12-N Memory

A read-only public memory site for Class 12-N (2026–2027), with a private single-administrator dashboard.

## Architecture
- Next.js App Router on Vercel.
- Supabase Auth + Postgres RLS.
- Private GitHub repository for original media assets.
- Public pages display only approved/published records.
- Student content remains empty until consent and approval.

## Local setup
1. Copy .env.example to .env.local.
2. Add the Supabase project URL and publishable key.
3. Run npm install and npm run dev.

Never commit .env.local, private media tokens, or service-role keys.
