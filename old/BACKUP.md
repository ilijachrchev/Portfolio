# The old portfolio

This was https://ilijachrchev.com until December 2026. It is a Next.js app and it is complete, with all its pictures. It is only kept here: `.vercelignore` in the main folder leaves this folder out, so nobody can open it on the website.

## Look at it on a computer

    cd old
    npm install
    npm run dev

It needs three settings, the same ones it had online. They are still saved in the Vercel project: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_WEB3FORMS_KEY`.

## Put it online again

Revert the commit "Put the new site online and keep the old one as a backup". It moves everything back to where it was, and Vercel puts the old site online by itself.
