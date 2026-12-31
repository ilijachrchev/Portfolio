# Ilija Chrchev, portfolio

`source` is what the site is built from.
`website` is what goes online: the pictures and fonts, and the page itself once it is built.

## Run it

    npm install
    npm start

Then open http://localhost:3000. It rebuilds while you edit, reload the page to see it.
`npm run build` writes the site into `website` again.

## Where things are

| What | Where |
| --- | --- |
| Words | `source/html`, one file per section |
| Styles | `source/css` |
| Code | `source/js`, `site.js` lists the sections |
| Pictures and video | `website/assets` |
| Small icon, link preview | `website/icon.svg`, `website/card.jpg` |

## Online

Every change on `main` goes live on https://ilijachrchev.com by itself. Vercel builds it with the settings in `vercel.json`.

- **GitHub number and town:** they use my real contributions, saved in `source/data/github.json`.
- **Endorsements:** the form sends the words to my database at Supabase, where nobody else can read them (`supabase/migrations`). It mails me a link, the link opens a page with a yes button, and only then the words are for everybody. Whoever wrote them gets no mail. To take one down again, empty its `accepted_at` in the table `private.wall`. The mail needs one secret in the Vault of the Supabase project, `RESEND_API_KEY`. Without it nothing is lost: the words are saved, and the mails go out once the key is there. On this computer the form only pretends.
- **Every hour** `.github/workflows/keep-up.yml` takes over the endorsements I accepted, and once a day my new contributions. GitHub is often hours late with it. That is why the page also asks the database itself when it opens (`source/js/latest.js`), so an endorsement hangs there as soon as I accept it. They are saved in `source/data`, so the wall stays as it is even if the database is gone one day.
- **The loading screen** comes first and runs on its own: `source/js/boot.js` and `source/html/loader.html` stand in the page itself, `source/js/load.js` hands over to the first screen. Keep other work out of it.

## The old site

`old` is the portfolio that was online until December 2026. Nothing in it is built or served. `old/BACKUP.md` says how to bring it back.

## Licences

- Tanker: ITF Free Font License. My own website may use it, but the file may not be passed on, so it is not in this repository. `source/tanker.mjs` gets it from Fontshare at the first build.
- Geist, Geist Mono and Fraunces (the loading number): SIL Open Font License.
- Lenis (smooth scrolling) and Bootstrap Icons (logos): MIT.
- Underwater photo: NEOM on Unsplash.
