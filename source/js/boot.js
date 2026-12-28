import { fitRoot } from './fit.js'
import { thought } from './thought.js'

// The loading screen. He sits small in the middle of the page, works, takes a sip and gets back to work. What he thinks stands over his head, a line under him
// fills up, and the number in the corner counts every single one from 1 to 100. It takes four seconds.
//
// It stands in the page itself and begins before the rest of the website has even arrived. And nothing in it needs the page to move: he is a film, the line,
// the words and the number are animations of the browser, the thought is drawn in a thread of its own. So the page can be as busy as it likes behind it, on
// the slowest phone too, and nothing here ever stutters. This file only looks at the clock ten times a second.
//
// When the website is not ready in time he simply works on and takes another sip, and the number goes slower, so that both arrive together.
const LEN = 4, CLIP = 5, RATE = CLIP / LEN, TALL = 724 / 664 // seconds: all of it, his film as it was made. the film is a little higher than he is, for his shoes
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
// How long every single number stands there: the first ones slowly, so one sees it begin, then thirty in a second, and slower again while he drinks.
const WHEN = (() => { const d = [0]; for (let n = 1; n < 100; n++) d[n] = 0.0334 + 0.080 * Math.exp(-(n - 1) / 3.2) + 0.0405 * Math.exp(-(((n - 48) / 5.5) ** 2)); const all = d.reduce((a, b) => a + b, 0), w = [0, 0]; for (let n = 1; n < 100; n++) w[n + 1] = w[n] + d[n] * LEN / all; return w })()
const numberAt = t => { let n = 1; while (n < 100 && t >= WHEN[n + 1] - 1e-6) n++; return n }

const root = document.querySelector('[data-ic-root]'), el = root.querySelector('[data-ic="load"]'), slot = el.parentNode, $ = s => el.querySelector(s)
const him = $('[data-him]'), v = $('video'), air = $('[data-float]'), cv = $('canvas'), th = $('[data-thought]'), bar = $('[data-bar]'), fill = $('[data-bar] i'), lab = $('[data-lab]'), num = $('[data-num]'), strips = [...num.querySelectorAll('i')], boxes = [...num.querySelectorAll('b')]
const coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), secs = () => performance.now() / 1000, wall = () => (performance.timeOrigin + performance.now()) / 1000
slot.style.pointerEvents = 'auto' // nobody scrolls the page behind it

// ---- the small parts
const words = (() => { const L = []; for (const n of [...th.childNodes]) { if (n.nodeType !== 3) continue; const f = document.createDocumentFragment(); n.data.split(/(\s+)/).forEach(t => { if (!t.trim()) { f.append(t); return } const s = document.createElement('span'); s.textContent = t; f.append(s); L.push(s) }); n.replaceWith(f) } return L })()
const FIG = [' 1', ' 1234567890', '0123456789'], put = (n, i) => { const c = String(n).padStart(3, ' ')[i]; return FIG[i].indexOf(c) } // hundreds, tens, ones
strips.forEach((n, i) => { for (const c of FIG[i]) { const e = document.createElement('em'); e.textContent = c === ' ' ? '\u00a0' : c; n.append(e) } })

// ---- where everything stands
let geo = null, box = null, W = 0, H = 0, z = 1, k = 1, still = null, rest = null, stamp = 0
const size = () => {
  z = fitRoot(root, coarse)[0]; const w = el.clientWidth, h = el.clientHeight; if (w < 2 || (w === W && h === H)) return; W = w; H = h; stamp++; const small = W < 821
  const hh = small ? Math.min(W * 0.60, H * 0.30) : clamp(H * 0.345, 176, 330); th.style.fontSize = clamp(hh * 0.088, 18.5, 25) + 'px'; const tw = th.offsetWidth, tt = th.offsetHeight, f = clamp(tt / 56, 0.7, 1.3), fx = Math.max(f, tw / 200), u = hh / 208
  const ww = hh * 656 / 664, foot = 0.0615, all = 88 * f + 66 * f + 44 * u + hh * (0.94 + foot) + 34, top = Math.max(18, (H - all) / 2 - H * 0.02), cy = top + 88 * f, cx = W / 2 + 26 * u, hy = cy + 66 * f + 44 * u - hh * 0.06, hx = W / 2 - ww * 0.492, ly = hy + hh * (1 + foot), head = [hx + ww * 0.475, hy + hh * 0.045]
  const L = [[-64, -30, 34], [-16, -45, 42], [44, -36, 37], [92, -9, 33], [80, 25, 29], [32, 35, 30], [-22, 37, 31], [-72, 28, 30], [-105, 1, 32]].map(([a, b, r], i) => ({ x: cx + a * fx, y: cy + b * f, r: r * f, t: 0.42 + i * 0.026, w: i * 1.7 }))
  ;[[7, -5, 3.6], [19, -18, 5.8], [35, -34, 9.2]].forEach(([a, b, r], i) => L.push({ x: head[0] + a * u, y: head[1] + b * u, r: r * u, t: 0.12 + i * 0.10, w: 9 + i, dot: true }))
  geo = { hh, ww, hx, hy, cx, cy, ly, f, fx, u, L, E: [cx - 2 * fx, cy, 112 * fx, 47 * f] }
  Object.assign(him.style, { left: hx + 'px', top: hy + 'px', width: ww + 'px', height: hh * TALL + 'px' })
  th.style.left = cx - 3 * fx + 'px'; th.style.top = cy - 1 * f + 'px'; Object.assign(bar.style, { width: W + 'px', top: ly + 'px' }); Object.assign(lab.style, { left: (small ? 20 : 32) + 'px', top: ly + 20 + 'px' })
  const fs = small ? clamp(W * 0.17, 54, 92) : clamp(H * 0.185, 84, 172), g = document.createElement('canvas').getContext('2d'); num.style.fontSize = fs + 'px'; g.font = '400 200px "Num B"'; const wide = Math.max(...[...'0123456789'].map(c => g.measureText(c).width)) / 200; for (const b of boxes) b.style.width = wide.toFixed(4) + 'em'
  // the thought is drawn only where it is, not over the whole page
  k = Math.min(Math.min(window.devicePixelRatio || 1, 2) * z, 1.75 * Math.max(1, z * 0.86)); const x0 = Math.floor((cx - 150 * fx - 50) * k), y0 = Math.floor((cy - 90 * f - 50) * k), x1 = Math.ceil((cx + 135 * fx + 60) * k), y1 = Math.ceil((hy + hh * 0.06 + 40 * u) * k)
  box = [x0 / k, y0 / k, x1 - x0, y1 - y0]; Object.assign(cv.style, { left: box[0] + 'px', top: box[1] + 'px', width: box[2] / k + 'px', height: box[3] / k + 'px' }); rest = null; tell({ g: geo, k, box }); tell({ rest: true })
}

// ---- the thought, in a thread of its own where the browser can do that
let worker = null, near = null
const got = b => { rest = b }
const tell = m => { if (worker) worker.postMessage(m); else if (near) near(m) }
const S = {}, after = new Promise(r => { S.free = r })
try { if (cv.transferControlToOffscreen && window.Worker) { const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })); worker = new Worker(url); worker.onmessage = e => { if ('rest' in e.data) got(e.data.rest); if (e.data.up) { S.up = true; think() } }; const o = cv.transferControlToOffscreen(); worker.postMessage({ cv: o }, [o]); setTimeout(() => URL.revokeObjectURL(url), 4000) } } catch (e) { worker = null }
if (!worker) try { near = thought(cv, b => { if (b === undefined) { S.up = true; setTimeout(() => think()) } else got(b) }) } catch (e) {}

// ---- the clock
// Two plans. The first is made in the first moment and needs nobody: one and a half seconds at full speed, then slower and slower, never quite at the end.
// The second one is made when the website is ready: from there to 100 in exactly the time he needs to finish his sip and get back to work.
const FULL = 1.5, CAP = 3.72, SPAN = 90, slowly = T => (T <= FULL ? T : FULL + (CAP - FULL) * (1 - 1 / (1 + (T - FULL) / (CAP - FULL)))), when = t => (t <= FULL ? t : FULL + (CAP - FULL) * (1 / (1 - (t - FULL) / (CAP - FULL)) - 1))
let t0 = 0, A = [], F = null, landing = null, ready = false, over = false, playing = false, loops = 0, was = 0, timer = 0
const an = (n, fr, o) => n.animate(fr, { fill: 'both', ...o })
// the line and the three strips from number to number. at: the second in which a number comes, to: the last one, all: how long it takes
const count = (from, to, at, all) => {
  const old = A, o = { duration: all * 1000 }, L = [{ offset: 0, transform: `translateX(${from - 100}%)` }], K = strips.map((s, i) => [{ offset: 0, transform: null, easing: 'step-end', q: put(Math.max(1, Math.floor(from)), i) }])
  for (let n = Math.max(2, Math.floor(from) + 1); n <= to; n++) { const f = n === 100 ? 1 : clamp(at(n) / all); L.push({ offset: f, transform: `translateX(${n === 100 ? 0 : n - 100}%)` }); K.forEach((k, i) => { const q = put(n, i); if (q !== k[k.length - 1].q) k.push({ offset: f, transform: null, easing: 'step-end', q }) }) }
  if (L[L.length - 1].offset < 1) L.push({ offset: 1, transform: L[L.length - 1].transform })
  A = [an(fill, L, o)]; K.forEach((k, i) => { const y = q => `translateY(${-(q * 100 / FIG[i].length)}%)`, F = k.map(({ q, ...r }) => ({ ...r, transform: y(q) })); if (F[F.length - 1].offset < 1) F.push({ offset: 1, transform: F[F.length - 1].transform }); A.push(an(strips[i], F, o)) })
  for (const a of old) a.cancel()
}
const begin = () => {
  if (t0 || over) return; t0 = secs(); const u = geo.u
  an(him, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); an(him, [{ transform: `translateY(${26 * u}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.165,.84,.44,1)' })
  count(1, numberAt(slowly(SPAN)), n => when(WHEN[n]), SPAN); timer = setInterval(beat, 100); if (S.up) think()
}
const think = () => { // as soon as the graphics card is ready for it
  if (S.t || !t0 || over) return; S.t = secs(); const u = geo.u
  words.forEach((w, i) => an(w, [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 620 + i * 55, easing: 'cubic-bezier(.215,.61,.355,1)' }))
  F = air.animate(Array.from({ length: 33 }, (_, i) => ({ transform: `translateY(${(Math.sin(i / 32 * Math.PI * 2) * 2.4 * u).toFixed(3)}px)` })), { duration: Math.PI * 2 / 1.9 * 1000, iterations: Infinity }); tell({ t0: wall() })
}
const gone = () => { if (!t0) return 0; if (over) return LEN; const now = secs(); return landing ? landing.t + (LEN - landing.t) * clamp((now - landing.at) / landing.all) : slowly(now - t0) }
const left = () => (playing ? Math.max(0, CLIP - v.currentTime) / v.playbackRate : LEN - (secs() - t0) % LEN) // until he has put the cup down and works again
const beat = () => {
  if (over) return; const t = gone(), l = left(); el.setAttribute('aria-valuenow', numberAt(t)); if (l > was + 1) loops++; was = l
  if (!landing) {
    if (ready && l > 0.9 && (LEN - t) / l < 2.1) {
      const n = numberAt(t), all = l; landing = { t, at: secs(), all }; v.loop = false; count(n, 100, m => (WHEN[m] - t) / (LEN - t) * all, all); A[0].onfinish = () => { over = true; el.setAttribute('aria-valuenow', 100) }; tell({ land: wall() + l })
    } else if (playing && v.playbackRate < 1.5 && ready) v.playbackRate = 1.55 // he hurries a little
  } else if (F && l < 0.95) { const m = new DOMMatrix(getComputedStyle(air).transform).m42; F.cancel(); F = null; air.animate([{ transform: `translateY(${m}px)` }, { transform: 'translateY(0px)' }], { duration: Math.max(200, l * 1000 - 60), easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }) }
}

// ---- he himself
const film = async () => {
  const small = geo.ww * (window.devicePixelRatio || 1) * z < 400
  try { const r = await fetch(el.dataset[small ? 'filmSmall' : 'film'], { priority: 'high' }), u = URL.createObjectURL(await r.blob()); S.url = u; v.muted = true; v.defaultPlaybackRate = v.playbackRate = RATE; v.src = u } catch (e) {}
  const m = new Image(); m.decoding = 'async'; m.src = el.dataset.last; m.decode().then(() => { still = m }).catch(() => { still = false })
}
const roll = () => { v.playbackRate = RATE; v.play().then(() => { playing = true; was = 9; v.style.opacity = 1 }).catch(() => {}) }
v.addEventListener('canplay', () => { S.can = true; if (t0) roll() }, { once: true })

// ---- the last picture of the loading screen, everything on it, as one flat picture. the first screen of the page takes it over and turns it around tile by tile
const page = q => {
  const c = document.createElement('canvas'); c.width = Math.round(W * q); c.height = Math.round(H * q); const g = c.getContext('2d'); g.fillStyle = '#F4EBDC'; g.fillRect(0, 0, c.width, c.height); g.scale(q, q); g.imageSmoothingQuality = 'high'
  if (still) g.drawImage(still, geo.hx, geo.hy, geo.ww, geo.hh * TALL); if (rest) g.drawImage(rest, box[0], box[1], box[2] / k, box[3] / k); g.fillStyle = '#1D3BFF'; g.fillRect(0, geo.ly, W, 6)
  const zz = el.getBoundingClientRect().width / el.offsetWidth || 1, say = (s, p, r, r0, mid) => { g.font = `${p.fontWeight} ${p.fontSize} ${p.fontFamily}`; g.letterSpacing = p.letterSpacing === 'normal' ? '0px' : p.letterSpacing; g.fillStyle = p.color; g.textBaseline = 'alphabetic'; const m = g.measureText(s), h = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent; g.fillText(s, (r.left - r0.left) / zz + (mid ? (r.width / zz - m.width) / 2 : 0), (r.top - r0.top) / zz + (r.height / zz - h) / 2 + m.fontBoundingBoxAscent) }
  const a = air.getBoundingClientRect(), b = el.getBoundingClientRect(), rect = n => { const R = document.createRange(); R.selectNodeContents(n); return R.getBoundingClientRect() }
  for (const w of words) say(w.textContent, getComputedStyle(w), rect(w), a); say('Loading', getComputedStyle(lab), rect(lab), b); const p = getComputedStyle(num); boxes.forEach((n, i) => say('100'[i], p, n.getBoundingClientRect(), b, true)); const pc = num.querySelector('u'); say('%', getComputedStyle(pc), rect(pc), b)
  return c
}
const end = () => { over = true; clearInterval(timer); removeEventListener('resize', size); v.pause(); v.removeAttribute('src'); v.load(); S.url && URL.revokeObjectURL(S.url); if (worker) worker.terminate(); else tell({ end: true }); worker = near = null; if (rest && rest.close) rest.close(); slot.style.pointerEvents = 'none'; slot.style.display = 'none'; for (const n of document.querySelectorAll('img[data-late]')) { n.src = n.dataset.late; n.removeAttribute('data-late') } S.free() }

// what the website gets to know (load.js)
window.__load = { el, page, end, after, get geo() { return geo }, get stamp() { return stamp }, get over() { return over }, get late() { return t0 ? secs() - t0 : 0 }, get left() { return over ? 0 : landing ? landing.at + landing.all - secs() : 9 }, get can() { return t0 > 0 && (!S.t || secs() - S.t > 1.3) && still !== null && (rest || S.none) }, go() { ready = true } }
setTimeout(() => { S.none = true; S.up = true; think() }, 3000) // no graphics on this computer: the words stand there without their cloud
// The website itself: it has been on its way since the first moment, and starts working once he sits there and thinks
const site = () => {
  const css = document.querySelector('link[rel=stylesheet]'), t = secs(), go = () => { if ((!css || !css.sheet || document.readyState === 'loading') && secs() - t < 20 || !S.t && secs() - t < 1.5) return setTimeout(go, 25); const s = document.createElement('script'); s.src = 'site.js'; document.body.append(s) }; go()
}
Promise.race([Promise.all(['600 20px "Load A"', '52px "Load B"', '99px "Num B"'].map(f => document.fonts.load(f, 'Load1'))), new Promise(r => setTimeout(r, 700))]).catch(() => {}).then(() => {
  size(); addEventListener('resize', size); film(); const t = secs(), wait = () => { if (S.can || secs() - t > 0.25) { begin(); if (S.can) roll() } else return setTimeout(wait, 30); site() }; el.classList.remove('wait'); him.style.opacity = 0; wait()
})
