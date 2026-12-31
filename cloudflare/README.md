# HistoriAxe sur Cloudflare Pages

Même code serveur que sur Vercel (`api/`) ; `router.mjs` l'adapte à Cloudflare. La base Postgres reste chez Supabase.

## Réglages du projet Pages

- Nom `histori-axe`, branche `main`, commande `npm run build && node cloudflare/build.js`, sortie `www` (voir `wrangler.toml`).
- Base : créer un Hyperdrive vers Supabase **sans cache** (`--caching-disabled`, sinon les classements seraient périmés), puis dans
  `wrangler.toml` :

      [[hyperdrive]]
      binding = "HYPERDRIVE"
      id = "<identifiant donné à la création>"

  La connexion directe par `DATABASE_URL` n'a été essayée que sur une base locale sans TLS.
- Secrets : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUGGESTIONS_ADMIN_KEY` (mêmes valeurs que sur Vercel).

## Avant de publier l'application

Remplacer l'ancienne adresse (`js/classroom.js`, `capacitor.config.ts`, `HISTORIAXE_API_BASE_URL`, pages légales) et l'ajouter dans
Supabase → Authentication → URL Configuration.

## Essai local

    npm run build && node cloudflare/build.js
    npx wrangler pages dev --binding DATABASE_URL=postgres://…
