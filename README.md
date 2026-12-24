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
3. Configure Cloudflare Turnstile:
   - Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to the widget's site key.
   - Set `TURNSTILE_SECRET` to the matching private widget secret. Never expose or commit this value.
   - Set `TURNSTILE_HOSTNAMES` to a comma-separated list of exact hostnames accepted by the widget (for example, `localhost,127.0.0.1,your-production-hostname,your-preview-alias`). Use hostnames only: no scheme, port, path, or trailing slash. Include every hostname on which password reset verification should work.
   - Configure the same variables separately in each Vercel environment (Development, Preview, and Production) as appropriate for that environment's hostnames.
4. Generate a recovery-intent secret with `openssl rand -hex 32` and set `AUTH_RESET_INTENT_SECRET`.
5. Add the private GitHub media token as `GITHUB_MEDIA_TOKEN` in every deployment environment that serves published photos or signatures. The media API uses this token both to deliver existing media to visitors and to upload new media from the admin dashboard; without it, media requests return 503. Keep the token private and grant only the repository permissions required by the private media repository.
6. Run `npm install` and `npm run dev`.

The recovery-intent secret must be configured for each deployment environment. Keep it private and do not reuse it in other applications. Request a recovery email and open its link in the same browser so the short-lived recovery-request cookie can be checked.

Never commit .env.local, Turnstile secrets, recovery-intent secrets, private media tokens, or service-role keys.
