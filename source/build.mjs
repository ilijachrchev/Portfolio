// npm run build: puts the website together. npm start: the same, and shows it at http://localhost:3000 while you change things
import { build, buildSync, context } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { refresh, saved } from './github.mjs'
import { serve } from './wall_here.mjs'
import { tanker } from './tanker.mjs'
import { hung, WALL, OPEN } from './wall.mjs'
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.join(here, '..', 'website'), read = f => fs.readFileSync(path.join(here, f), 'utf8')

// The page is scaled as a whole on small windows, tablets and phones (fit() in js/core.js). That is why vw and vh are written as shares of --u and --v here
const units = s => s.replace(/(?<![\w.#-])(-?\d*\.?\d+)(vw|svh|vh)\b/g, (_, n, u) => `calc(${n}*var(--${u === 'vw' ? 'u' : 'v'},1${u}))`)
// Which windows get the phone page: phones, and tablets held upright. The same rule stands in js/core.js
const PHONE = '(max-width:820px) and (max-aspect-ratio:1/1),(max-width:699px) and (max-aspect-ratio:8/5)', TABLET = '(max-width:1100px) and (max-aspect-ratio:9/10)'
const phone = s => s.replaceAll('@media ' + PHONE + '{', '@media (max-width:820px){').replaceAll('@media (max-width:820px),' + TABLET + '{', '@media (max-width:820px){').replaceAll('@media (max-width:820px){', `@media ${PHONE},${TABLET}{`).replaceAll('@media (max-width:599px) and (max-aspect-ratio:1/1){', `@media (max-width:599px) and (max-aspect-ratio:1/1),${TABLET}{`)

const CSS = ['fonts', 'base', 'underwater', 'footer', 'footer-change', 'studies', 'work', 'town-opening', 'endorsements', 'town', 'hero', 'phone', 'phone-on-its-side', 'navbar', 'form', 'hoop'] // later files win
const sheet = L => phone(L.map(n => read(`css/${n}.css`)).join('\n').split(/(@(?:media|supports)[^{]*\{)/).map((p, i) => (i % 2 ? p : units(p))).join('')), styles = () => sheet(CSS)
// the loading screen stands in the page itself: its styles, its letters (only the ones it needs), the first picture of him and its script. so it begins at once
const data = (f, type) => `data:${type};base64,` + fs.readFileSync(path.join(here, f)).toString('base64'), pack = (f, more) => buildSync({ entryPoints: [path.join(here, f)], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', ...more }).outputFiles[0].text.trim()
const boot = () => ({ '@bootstyle@': sheet(['loader']).replace(/\/\*[^]*?\*\//g, '').replace(/@(\w+\.woff2)@/g, (_, f) => data('fonts/' + f, 'font/woff2')).trim(), '@first@': data('loader/first.webp', 'image/webp'), '@bootscript@': pack('js/boot.js', { define: { WORKER: JSON.stringify(pack('js/thought.worker.js')) } }).replaceAll('</script', '<\\/script') })
// the wall: only the endorsements I accepted. they live in data/endorsements.json, a file of this site, see wall.mjs. on this computer the form only pretends
const mine = process.argv.includes('--serve'), address = mine ? '/wall/' : WALL, esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const FROM = { Work: 'work', University: 'university', Hackathon: 'a hackathon', Volunteering: 'volunteering', Elsewhere: 'elsewhere' }
const wall = () => { const L = JSON.parse(read('data/endorsements.json')), by = q => esc(q.role || (q.how ? 'We know each other from ' + FROM[q.how] : '')); return { '@wall@': L.map(q => `<li data-end data-emblem="${esc(q.emblem)}" data-dye="${esc(q.thread)}"><blockquote>${esc(q.words)}</blockquote><div data-sig class="ot-sig" aria-hidden="true"></div><div class="by"><h3 class="vh">${esc(q.name)}</h3><p>${q.link ? `<a href="${esc(q.link)}" target="_blank" rel="noopener nofollow">${by(q) || esc(q.name)}</a>` : by(q)}</p></div></li>`).join('\n'), '@next@': L.length ? 'The next one is yours.' : 'The first one is yours.', '@lead@': L.length ? 'What people say about working with me.' : 'An empty wall, a needle and a lot of thread.' } }
// the small pictures further down come when the loading screen is through
const late = (n, s) => (n === 'loader' ? s : s.replace(/<img([^>]*?) src="(assets\/[^"]+)"(?![^>]*data-day)/g, '<img$1 data-late="$2"'))
const page = (B = boot()) => read('html/page.html').replace(/^@(\w+)@$/gm, (_, n) => late(n, read(`html/${n}.html`).trim())).replace(/@(wall|next|lead)@/g, m => wall()[m]).replaceAll('@total@', () => saved().total.toLocaleString('en-US')).replace(/style="[^"]*"/g, units).replace(/@(bootstyle|bootscript|first)@/g, m => B[m])
const write = () => { fs.writeFileSync(path.join(site, 'site.css'), styles()); fs.writeFileSync(path.join(site, 'index.html'), page()); fs.writeFileSync(path.join(site, 'yes.html'), read('html/yes.html').replace('@wall@', WALL).replace('@open@', OPEN)) }

const options = { entryPoints: [path.join(here, 'js/site.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', define: { WALL: JSON.stringify(address), OPEN: JSON.stringify(OPEN) }, outfile: path.join(site, 'site.js'), legalComments: 'none', banner: { js: '/* Ilija Chrchev, portfolio. Smooth scrolling: Lenis, MIT, darkroom.engineering */' } }
await tanker()
await refresh() // the real numbers from GitHub
if (!mine) await hung()
write()
if (mine) {
  const c = await context(options); await c.watch(); fs.watch(here, { recursive: true }, () => { try { write() } catch (e) { console.error(e.message) } })
  setInterval(refresh, 36e5); await c.serve({ servedir: site, host: '127.0.0.1', port: 3001 }); serve(3000, 3001); console.log('http://localhost:3000')
} else { await build(options); console.log('website is ready') }
