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
3. Generate a recovery-intent secret with \`openssl rand -hex 32\` and set \`AUTH_RESET_INTENT_SECRET\`.
4. Add the required Turnstile and private media credentials.
5. Run npm install and npm run dev.

The recovery-intent secret must be configured for each deployment environment. Keep it private and do not reuse it in other applications. Request a recovery email and open its link in the same browser so the short-lived recovery-request cookie can be checked.

Never commit .env.local, recovery-intent secrets, private media tokens, or service-role keys.
