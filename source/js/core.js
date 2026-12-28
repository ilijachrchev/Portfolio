import Lenis from 'lenis'
import { fitRoot } from './fit.js'

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const inv = (a, b, v) => clamp((v - a) / (b - a))
export const map = (v, a, b, c, d) => lerp(c, d, inv(a, b, v))
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt))
export const TAU = Math.PI * 2
export const E = {
  out3: t => 1 - (1 - t) ** 3,
  out4: t => 1 - (1 - t) ** 4,
  outX: t => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  in2: t => t * t,
  in3: t => t * t * t,
  io2: t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  io3: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  ioS: t => 0.5 - Math.cos(Math.PI * t) / 2,
  back: (t, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
  // bounce that settles like a real ball: each hop lower and shorter
  drop: t => {
    const n = 7.5625, d = 2.75
    if (t < 1 / d) return n * t * t
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375
    return n * (t -= 2.625 / d) * t + 0.984375
  },
}
export const seg = (p, a, b, e) => { const t = inv(a, b, p); return e ? e(t) : t }
export const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
// the section before or after this one, however deep the page has packed them (the full page takes every section in from its own board)
export const beside = (el, d) => { const L = $$('[data-ic-inner] section[data-ic]'), i = L.indexOf(el); return i < 0 ? null : L[i + d] || null }
export const flag = (el, k) => !!el.dataset[k] && el.dataset[k] !== '0'
export const COL = { cream: '#F4EBDC', white: '#FFFFFF', navy: '#0B1437', blue: '#1D3BFF', burg: '#6E1028', deep: '#22050D' }

// one shared state for the whole page
export const S = {
  scroller: null, inner: null, lenis: null, board: true,
  y: 0, v: 0, way: 1, calm: 9, vw: 1440, vh: 900, dpr: 1, z: 1, t: 0, dt: 0.016,
  px: 0.5, py: 0.4, mx: 0.5, my: 0.4, moved: 0, coarse: false, reduced: false, started: false,
  items: [], kinds: {},
}

// how fine a picture is drawn: never finer than the screen, and never finer than x points for a pixel of the page. an enlarged page counts its larger pixels
S.cap = x => Math.min(S.dpr, x * Math.max(1, S.z * 0.86))
if (typeof window !== 'undefined' && /127\.0\.0\.1/.test(location.host)) window.__S = S // local tests only
export const define = (name, make) => { S.kinds[name] = make }

// A clock that follows the page, but never stops between two pictures: when the scrolling ends in the middle of a change, the change finishes by
// itself. Going down it never runs back, going up everything stays until the page is really on its way out. The scroll position is not touched.
// steps: [from, to, seconds, how far in it tips over (0 to 1)]
export const clock = steps => {
  let c = null, was = 0; const span = steps[0][1] - steps[0][0]
  return t => {
    const d = Math.abs(t - was), dt = S.dt; was = t; if (S.reduced || S.still || S.gate || !S.started || c === null || Math.abs(t - c) > span * 2.2) return (c = t)
    const q = steps.find(([a, b]) => t > a && t < b); let to = t
    if (q) {
      const [a, b, sec = 1, tip = 0.35] = q, f = (t - a) / (b - a), v = (b - a) / sec * dt
      if (S.calm > 0.12) { to = f > tip ? b : a; return (c += clamp(to - c, -v, v)) }
      to = S.way > 0 ? Math.max(t, Math.min(c, b)) : f > tip ? clamp(c, a, b) : Math.min(t, Math.max(c, a))
    }
    const lim = Math.max(span / 0.42 * dt, d * 1.6); c += clamp((to - c) * (1 - Math.exp(-16 * dt)), -lim, lim); if (Math.abs(to - c) < span * 2e-4) c = to; return c
  }
}

// phones: measure against the screen that is really visible, not the one behind the browser bars
const small = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('height', '1svh')
export const vhs = n => `calc(${n}*var(--v,1${small ? 'svh' : 'vh'}))`

const mq = q => window.matchMedia && window.matchMedia(q)
const reducedQ = mq('(prefers-reduced-motion: reduce)')
S.reduced = !!(reducedQ && reducedQ.matches)
S.coarse = !!(mq('(pointer: coarse)') || {}).matches
reducedQ && reducedQ.addEventListener && reducedQ.addEventListener('change', () => { S.reduced = reducedQ.matches; setupScroll(true); measure() })

export const fontsReady = (async () => {
  try {
    await Promise.race([
      Promise.all(['100px Tanker', '500 16px Geist', '500 14px "Geist Mono"'].map(f => document.fonts.load(f, 'ILIJA8X@'))),
      new Promise(r => setTimeout(r, 3500)),
    ])
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))])
  } catch (e) {}
})()

// titles drawn by code use the same readable J as the ones in the page
export const caps = s => s.toUpperCase().replace(/J/g, 'j')

// the pictures of the sections further down wait until the loading screen is through: everything that comes over the net before that is for the first screen
export const after = async () => { if (window.__load) await window.__load.after }
export const loadBitmap = async url => {
  if (url.startsWith('fa:')) return window.__FB(url) // packed into the script
  await after(); const r = await fetch(url); const b = await r.blob()
  return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
}

// ---- scrolling: free, inertial, no snapping -------------------------------
function setupScroll(re) {
  const el = S.scroller
  if (!el) return
  if (S.lenis) { S.lenis.destroy(); S.lenis = null }
  if (S.reduced) return
  S.lenis = new Lenis({ wrapper: el, content: S.inner, lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, autoRaf: false })
}
export const goTo = (y, opt = {}) => {
  if (S.lenis) S.lenis.scrollTo(y, { duration: opt.duration || 1.5, easing: t => 1 - (1 - t) ** 4, ...opt })
  else if (S.scroller) S.scroller.scrollTop = y
}

// Arrow keys, space, page keys, Home and End move the page from the first moment, not only after a click into it.
// What is on screen gets them, so the Tab key goes on from there too.
export const here = it => { const q = it || S.items.find(i => i.live && !i.fixed && !i.off && i.known && S.y >= i.top - 2 && S.y < i.top + i.h), n = q ? q.el : S.scroller; if (!n) return; if (!n.hasAttribute('tabindex')) n.tabIndex = -1; n.focus({ preventScroll: true }) }
window.addEventListener('keydown', e => {
  const a = document.activeElement; if (S.board || !S.scroller || e.ctrlKey || e.altKey || e.metaKey || !/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) return
  if (S.loading) { if (!a || a === document.body || a === S.scroller) e.preventDefault(); return }
  if (a && a !== document.body && (S.scroller.contains(a) || a.closest('[data-menu],input,textarea,select,[contenteditable]') || (e.key === ' ' && a.matches('button,[role=button],summary')))) return
  here()
}, true)

let cov = 0
function fit() {
  const el = $('[data-ic-root]'); if (!el || S.hold) return
  if (!el.__o) { el.__o = 1; document.documentElement.style.overflow = 'hidden' } // the page scrolls inside. half a pixel too much must not bring scroll bars
  if (S.below && FE) { const k = window.innerWidth + 'x' + window.innerHeight; if (k !== covK) { const c = cover(); if (c >= 0) { cov = covQ = c; covK = k } } } // another size: look at once, so nothing jumps later
  const [z, side] = fitRoot(el, S.coarse, cov); S.z = z; S.side = side
}
// The viewer can lay its bar over the first pixels of a board that fills the window. A board that wants it (S.below) moves down below that bar.
// Two equal answers are needed, and a menu that hangs open over everything is no answer.
let covT = 0, covQ = 0, covK = ''
const cover = () => { try { const d = FE.ownerDocument, v = d.defaultView, r = FE.getBoundingClientRect(); if (Math.abs(r.width / window.innerWidth - 1) > 0.02 || r.width < v.innerWidth * 0.85 || r.height < 300) return 0; let m = 0; for (const x of [0.5, 0.03, 0.97]) { let y = 0; for (; y < 96; y += 2) if (d.elementFromPoint(r.left + r.width * x, r.top + y + 1) === FE) break; if (y >= 96) return -1; m = Math.max(m, y) } return m } catch (e) { return -1 } }
const below = now => { if (!FE || !S.below || now - covT < 450) return; covT = now; const c = cover(), k = window.innerWidth + 'x' + window.innerHeight; if (c < 0) return; const same = c === covQ; covQ = c; if (!same || c === cov || (c < cov && k === covK)) return; cov = c; covK = k; measure() }
// a phone keyboard must not squeeze the page while somebody types
const field = t => S.coarse && !S.board && t && /^(INPUT|TEXTAREA)$/.test(t.tagName)
document.addEventListener('focusin', e => { const el = $('[data-ic-root]'); if (el && field(e.target)) { S.hold = true; el.style.setProperty('--v', S.vh / 100 + 'px') } })
document.addEventListener('focusout', e => { if (!field(e.target)) return; S.hold = false; setTimeout(() => { if (S.hold) return; const el = $('[data-ic-root]'); if (el && !el.__z) el.style.removeProperty('--v'); window.scrollTo(0, 0); fit(); remeasure() }, 350) })

// turning a phone or resizing the window keeps the place: same scene, same moment in it
let place = null
const keep = () => { if (place || !S.scroller) return; for (const it of S.items) if (it.live && !it.fixed && !it.off && it.known && S.y >= it.top - 1 && S.y < it.top + it.h) place = { it, f: (S.y - it.top) / it.h, vh: S.vh, small: S.vw < 821 } }

let mt = 0, begun = false, lateT = 0
// a preview can be a strip of 40 pixels for a moment. nobody measures, draws or builds anything for a window like that
const strip = () => window.innerWidth < 140 || window.innerHeight <= 120
export function measure() {
  const root = S.scroller, own = document.documentElement
  if (!own.clientWidth || !own.clientHeight || strip()) { clearTimeout(mt); mt = setTimeout(measure, 250); return } // hidden for a moment, for example on the way to the full window: nothing has a size now, so ask again later
  fit()
  const box = root || $('[data-ic-root]')
  S.vw = box ? box.clientWidth : window.innerWidth
  S.vh = box ? box.clientHeight : window.innerHeight
  S.dpr = Math.min(window.devicePixelRatio || 1, 2) * S.z
  // while the page still sits small on the laptop lid, everything on screen is scaled: count in page pixels
  const rr = root && root.getBoundingClientRect(), z = rr ? rr.height / (parseFloat(getComputedStyle(root).height) || root.offsetHeight) || 1 : 1 // offsetHeight is rounded, at the end of the page that would be 20 pixels
  for (const it of S.items) {
    if (!it.el.isConnected || it.off) continue
    if (it.api.size) it.api.size()
  }
  for (const it of S.items) {
    if (!it.el.isConnected || it.off) continue
    const r = it.el.getBoundingClientRect()
    it.top = rr ? (r.top - rr.top) / z + root.scrollTop : r.top; it.h = r.height / z; it.known = true
  }
  if (place) {
    const q = place; place = null
    if (q.it.el.isConnected && (Math.abs(q.vh - S.vh) > 1 || q.small !== S.vw < 821)) { const y = q.it.top + q.f * q.it.h; if (S.lenis) { S.lenis.resize(); S.lenis.scrollTo(y, { immediate: true, force: true }) } else root.scrollTop = y; S.y = y }
  }
  // a board can open at a later screen of its section, for example at ERASMUS+ in the studies. only once, then it scrolls like any other
  if (!begun && root) { const q = S.items.find(it => it.el.isConnected && it.api.at && +it.el.dataset.start); if (q) { begun = true; const y = q.top + q.api.at(+q.el.dataset.start); if (S.lenis) { S.lenis.resize(); S.lenis.scrollTo(y, { immediate: true, force: true }) } root.scrollTop = y; S.y = root.scrollTop } }
  S.dirty = true
}
export const remeasure = () => { clearTimeout(mt); mt = setTimeout(measure, 60) }

// ---- mounting ---------------------------------------------------------------
function mount(el) {
  const kind = el.getAttribute('data-ic')
  if (el.__ic || !S.kinds[kind]) return
  if (strip()) { clearTimeout(lateT); lateT = setTimeout(scan, 200); return }
  const it = { el, kind, top: 0, h: 1, p: 0, vis: false, api: {}, off: !!el.__off, hold: false, pre: false }
  if (S.anew && S.gate) el.__was = el.cloneNode(true)
  el.__ic = it
  S.items.push(it)
  it.live = !!el.closest('[data-ic-scroller]') || !!(el.closest('[data-ic-root]') && $('[data-ic-scroller]'))
  it.fixed = it.live && !el.closest('[data-ic-scroller]')
  if (S.coarse) $$('[data-touch]', el).forEach(n => { n.textContent = n.dataset.touch }) // a finger drags, it does not point
  it.api = S.kinds[kind](el, it) || {}
  remeasure()
}
export function scan() {
  const sc = $('[data-ic-scroller]')
  if (sc && sc !== S.scroller) {
    S.scroller = sc; S.inner = $('[data-ic-inner]', sc) || sc.firstElementChild; S.board = false; begun = false
    fit(); setupScroll()
    new ResizeObserver(remeasure).observe(S.inner)
  }
  $$('[data-ic]').forEach(mount)
  S.items.sort((a, b) => (a.el === b.el ? 0 : a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1)) // boards can arrive in any order
  S.items = S.items.filter(it => it.el.isConnected || (it.api.destroy && it.api.destroy(), false))
}

// ---- pointer ----------------------------------------------------------------
window.addEventListener('pointermove', e => {
  S.mx = e.clientX / window.innerWidth; S.my = e.clientY / window.innerHeight
  S.cx = e.clientX; S.cy = e.clientY; S.moved = S.t
}, { passive: true })
window.addEventListener('resize', () => { if (S.hold) return; keep(); fit(); remeasure() })
// with the keyboard, focus brings the scene it lands in to its resting point
document.addEventListener('focusin', e => {
  const t = e.target; if (!t.matches || !t.matches(':focus-visible')) return
  const el = t.closest('[data-ic]'), it = el && el.__ic; if (!it || !it.live || it.fixed || !it.api.focus) return
  const y = it.api.focus(t); if (y != null) requestAnimationFrame(() => goTo(it.top + y, { duration: 0.9 }))
})

// ---- the one loop -----------------------------------------------------------
// Heavy one-off work is cut into slices of a few milliseconds, so it never costs a frame.
const jobs = []
export const job = (gen, n, first) => new Promise(res => (first ? jobs.unshift({ gen, res, n }) : jobs.push({ gen, res, n })))
const work = ms => { const t = performance.now(); while (jobs.length && performance.now() - t < ms) { const j = jobs[0]; let r; const q0 = performance.now(); try { r = j.gen.next(); if (window.__steps) window.__steps.push([j.n, performance.now() - q0]) } catch (e) { jobs.shift(); console.error(e); continue } if (r.done) { jobs.shift(); j.res(r.value) } } }

// ---- one of many boards on a canvas -------------------------------------------
// A browser gives a page about sixteen graphics contexts, and all boards of a design canvas share them. So while a
// board is shown small it shows finished stills of its pictures and asks for no context at all. Zoomed in, or
// opened on its own, it comes alive. When it gets small again it keeps its last picture and hands the contexts back.
// On a normal website none of this does anything.
const FE = (() => { try { return window.frameElement } catch (e) { return null } })(), SMALL = 0.42
const EDIT = 'data-dc-editor-on'
// the viewer lays a cover over every board that nobody plays. can a pointer reach this frame?
const free = (f, w, h) => { const r = f.getBoundingClientRect(), l = Math.max(r.left, 0), t = Math.max(r.top, 0), a = Math.min(r.right, w) - l, b = Math.min(r.bottom, h) - t; return a > 4 && b > 4 && [[0.5, 0.5], [0.25, 0.3], [0.75, 0.3], [0.25, 0.7], [0.75, 0.7]].some(([x, y]) => f.ownerDocument.elementFromPoint(l + a * x, t + b * y) === f) }
let freeT = 0
const played = (w, h) => { try { // Play, right on the canvas: the cover is gone and the editor has let go of the board. only one board can be played at a time
  const edits = f => f.contentDocument.body.hasAttribute(EDIT), now = performance.now()
  if (!free(FE, w, h) || edits(FE) || [...FE.ownerDocument.getElementsByTagName('iframe')].some(f => { try { return f !== FE && free(f, w, h) && !edits(f) } catch (e) { return false } })) { freeT = 0; return false }
  freeT = freeT || now; return !FE.hasAttribute('tabindex') || now - freeT > 1200
} catch (e) { return false } }
const look = () => { // how large this board is on screen (1 is real size, 0 is out of sight), whether it fills it, and whether it is played right where it is
  if (!FE) return { k: 1, full: true, play: false }
  try {
    const v = FE.ownerDocument.defaultView, w = v.innerWidth, h = v.innerHeight, r = FE.getBoundingClientRect(), seen = r.width > 0 && r.right > 0 && r.left < w && r.bottom > 0 && r.top < h
    const fills = q => { const a = (Math.min(q.right, w) - Math.max(q.left, 0)) / w, b = (Math.min(q.bottom, h) - Math.max(q.top, 0)) / h; return a > 0 && b > 0 && ((a > 0.85 && b > 0.6) || (b > 0.85 && a > 0.6)) }, full = seen && fills(r)
    const under = seen && !full && [...FE.ownerDocument.getElementsByTagName('iframe')].some(f => f !== FE && fills(f.getBoundingClientRect()))
    return { k: seen && !under ? r.width / (window.innerWidth || 1) : 0, full, under, play: seen && !full && !under && played(w, h) }
  } catch (e) { return FE.isConnected && FE.ownerDocument.defaultView ? { k: 1, full: true, play: false } : { k: 0, full: false, play: false } } // the page around it is on its way out
}
S.scenes = []; S.gate = S.still = !!FE // the first moments show how large the board is. still: start finished, without the entrance
let big = !FE, rest = false, wokeT = 0, seenT = -1e9, since = 0, room = -1e9, told = -1e9, bornB = 0, yes = 0, busyT = 0, touched = -1e9, hurry = false, filled = !FE, opened = !FE, shutT = -1e9
const waiting = []
if (FE) for (const e of ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown']) window.addEventListener(e, () => { touched = performance.now() }, { passive: true, capture: true }) // somebody plays with it right on the canvas
// Sixteen contexts for everything on the canvas. The finished design keeps ten of them, so all the tests together share five places.
const PLACES = 5, take = q => new Promise(res => { let i = 0; const next = () => { if (i >= PLACES) return res(false); navigator.locks.request('ilija-gl-' + i++, { ifAvailable: true }, l => { if (!l) { next(); return } return new Promise(r => { q.free = r; res(true) }) }).catch(() => res(true)) }; next() })
// asked once for all boards, so a computer without WebGL gets its flat pictures right away
const hasGL = () => { try { const P = FE.ownerDocument.defaultView; if (P.__ilijaGL === undefined) { const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); P.__ilijaGL = !!g; x && x.loseContext() } return P.__ilijaGL } catch (e) { return true } }
let ownGL = null; export const canGL = () => { if (FE) return hasGL(); if (ownGL === null) { try { const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); ownGL = !!g; x && x.loseContext() } catch (e) { ownGL = false } } return ownGL } // no graphics on this computer: then there is a quiet page instead
const give = q => { q.place = false; const f = q.free; q.free = null; f && f() }
const line = q => { // wait for a place. a board that fills the screen does not wait for long
  if (q.asking) return; q.asking = true; const t0 = performance.now()
  const go = async () => { if (!q.want || S.gate || rest || q.place) { q.asking = false; return } const ok = !navigator.locks || await take(q), late = performance.now() - t0; if (!q.want || S.gate || rest) { if (ok) give(q); q.asking = false; return } if (ok || (opened && late > 700)) { q.place = true; q.asking = false; q.warm(); return } if (late > 500 && S.board) posters(); setTimeout(go, 350) }; go()
}
export const whenOpen = f => { S.gate ? waiting.push(f) : f(true) }
// opened like a website, in the full window or with Play right on the canvas. on a canvas that can happen more than once
const opens = []
export const onOpen = f => { FE ? opens.push(f) : f() }
const boards = FE && window.BroadcastChannel ? new BroadcastChannel('ilija-boards') : null
if (boards) boards.onmessage = () => { room = performance.now() }
const printed = q => (q.drawn !== undefined ? q.drawn : q.drew)
const lay = (q, n, seen) => { // put a picture over a canvas, in exactly its place
  const cv = q.cv; if (q.over && q.over !== n) q.over.remove(); cv.classList.remove('ic-under'); n.className = cv.className; n.style.cssText = cv.style.cssText; n.style.opacity = 1; if (seen) n.style.visibility = 'visible'; n.style.pointerEvents = 'none'; n.setAttribute('aria-hidden', 'true')
  cv.after(n); cv.classList.add('ic-under'); q.veil = false; q.over = q.pic = n; q.onover && q.onover()
}
const bare = q => { q.over.remove(); q.over = null; q.veil = true } // nothing until the first print
const still = (src, then) => { const n = new Image(); n.alt = ''; n.draggable = false; n.onload = () => then(n); n.src = window.__FU ? window.__FU(src) : src } // a real picture scales down cleaner than a canvas
const keepLast = q => {
  const cv = q.cv, c = document.createElement('canvas'), k = Math.min(1, 1600 / (cv.width || 1)); c.width = Math.max(1, Math.round(cv.width * k)); c.height = Math.max(1, Math.round(cv.height * k)); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); lay(q, c)
  c.toBlob && c.toBlob(b => { if (!b || q.over !== c) return; const u = URL.createObjectURL(b); still(u, n => { if (q.over === c) lay(q, n); setTimeout(() => URL.revokeObjectURL(u), 4000) }) }, 'image/webp', 0.86)
}
const uncover = (q, soft) => { const c = q.over; if (!c) return; q.over = null; { const i = (q.cv.closest('[data-ic]') || {}).__ic; i && i.api.free && i.api.free() } q.cv.classList.remove('ic-under'); if (!soft) return c.remove(); c.style.transition = 'opacity .4s'; c.style.opacity = 0; setTimeout(() => { if (q.over !== c) c.remove() }, 450) }
const posters = () => S.items.forEach(it => { const n0 = +it.el.dataset.start || 0, u = (n0 && it.el.dataset['poster' + n0]) || it.el.dataset.poster; if (!u || it.posted || it.vis === false || it.off) return; const own = S.scenes.filter(q => q.cv.closest('[data-ic]') === it.el), L = u.trim().split(/\s+/); if (own.length < L.length) return; it.posted = true; L.forEach((x, i) => { if (x === '-') return; still(x, n => { if (!own[i].ok && !own[i].over) { lay(own[i], n, true); it.api.stand && it.api.stand(true) } }) }) })
const wake = full => {
  const first = S.gate; if (first && (full || performance.now() - bornB < 900)) S.still = false; wokeT = S.t
  // opened in the full window it gets another shape, so a still would be stretched: nothing until the first print, and then the real entrance
  if (full || (first && !S.still)) S.scenes.forEach(q => { if (q.over) bare(q) })
  if (full) S.items.forEach(it => it.api.free && it.api.free(true))
  S.gate = rest = false; nudge(); S.quality = 1; slow = 0; waiting.splice(0).forEach(f => f(full))
  if (first) S.items.forEach(it => { it.near && it.api.near && it.api.near(true) })
  S.scenes.forEach(q => { if (q.want || q.slept) { q.want = q.slept = false; q.warm() } }); if (first) S.dirty = true; remeasure()
}
// S.anew: on the canvas such a board stands there finished. when somebody opens it, it is built once more, so its arrival is seen from the first moment
const anew = () => { for (const it of S.items) { const n = it.el.__was; if (!n) continue; S.scenes.forEach(q => { if (it.el.contains(q.cv)) q.sleep() }); it.el.replaceWith(n) } S.scenes = S.scenes.filter(q => q.cv.isConnected); scan() }
const board = now => { // 0: go on, 1: resting, 2: draw once more and keep the picture
  bornB = bornB || now; for (const q of S.scenes) if (q.veil && (q.dead || (q.ok && printed(q)))) { q.veil = false; if (!q.over) q.cv.classList.remove('ic-under') }
  if (now - seenT > (S.gate && now - bornB < 1200 ? 90 : 300)) {
    seenT = now; const L = look(), open = L.full || L.play; let b = open || (L.k >= (big ? SMALL * 0.88 : SMALL) && now - room > 5000) || (L.k > 0 && now - touched < 20000)
    if (b && open && boards && now - told > 2500) { told = now; boards.postMessage(1) }
    yes = b ? yes + 1 : 0; if (S.gate && yes < (L.play && now - bornB > 1200 ? 1 : 2)) b = false
    if (b !== big) { big = b; since = now; if (b) wake(open) } hurry = L.under || now - room < 5000; filled = open
    { const k = L.full || !L.k ? 1 : Math.min(1, L.k); if (big && Math.abs(k / S.shown - 1) > 0.15 && document.documentElement.clientWidth && document.documentElement.clientHeight) { S.shown = k; S.items.forEach(it => { if (it.api.fine && it.known) it.api.size() }) } } // fine patterns are drawn as fine as they are seen
    if (S.still && big && !S.gate && ((open && (opens.length || S.anew)) || (!S.anew && S.t - wokeT > 4))) { S.still = false; if (S.anew) anew() } // a quiet start is only a start: a board that woke up on the canvas and is opened afterwards moves like any other
    if (opened !== (open && big)) { opened = open && big; if (opened) { S.scenes.forEach(q => { if (q.over) q.ok && printed(q) ? uncover(q, true) : bare(q) }); if (now - shutT > 2500) opens.forEach(f => f()) } else shutT = now }
    if (S.gate && now - bornB > 500) { posters(); for (const q of S.scenes) if (q.over) for (const k of ['top', 'left', 'width', 'height']) if (q.over.style[k] !== q.cv.style[k]) q.over.style[k] = q.cv.style[k] }
    if (big) for (const it of S.items) { const o = S.scenes.filter(q => q.over && q.cv.closest('[data-ic]') === it.el); it.calm = o.length && !jobs.length && o.every(q => q.dead || (q.ok && printed(q))) ? (it.calm || 0) + 1 : 0; if (it.calm > 4) o.forEach(q => uncover(q, true)) }
  }
  if (big) return 0; if (rest) return S.dirty ? 0 : 1 // measured again while resting: one more pass puts everything back in its place
  if (S.gate) { if (S.loading || !S.fonts) busyT = S.t; if (now - bornB > 6000 && S.t - busyT > 4.5) rest = true; return 0 }
  return hurry || now - since > 2200 ? 2 : 0
}
// the browser took a context away: show the last picture until it comes back, never an empty white box
const stolen = q => { q.cv.classList.add('ic-lost'); if (q.over) return; if (q.pic) lay(q, q.pic); else if (S.board) { const el = q.cv.closest('[data-ic]'); if (el && el.__ic) { el.__ic.posted = false; posters() } } if (boards && opened) { told = performance.now(); boards.postMessage(1) } }
const putAway = () => { S.scenes.forEach(q => { if (!q.over && q.cv.isConnected) try { if (q.ok && q.now && printed(q)) keepLast(q); else if (q.pic && S.board) lay(q, q.pic) } catch (e) {} if (q.awake || q.want) { q.slept = true; q.sleep() } }); rest = true }

// what comes later on the page is fetched quietly once the opening is over, one file after the other, so nobody waits for it when it comes
let calmT = 0, sent = false
const ahead = async () => {
  if (navigator.connection && navigator.connection.saveData) return
  const U = []; for (const n of $$('[data-ic-scroller] [data-pack],[data-ic-scroller] [data-face],[data-ic-scroller] canvas').filter(n => !n.__off)) for (const [k, v] of Object.entries(n.dataset)) if (!/^(still|poster)/.test(k) && /^(\.?\/)?assets\//.test(v) && !U.includes(v)) U.push(v)
  for (const u of U) { while (S.v > 900 || document.hidden) await new Promise(r => setTimeout(r, 300)); try { await (await fetch(u, { priority: 'low' })).arrayBuffer() } catch (e) {} }
}

let last = 0, slow = 0, awake = 0, good = 0, ups = 0, tries = 0
S.quality = S.shown = 1
const nudge = () => { awake = performance.now() }
for (const e of ['pointermove', 'pointerdown', 'keydown', 'resize', 'focus']) window.addEventListener(e, nudge, { passive: true })
function frame(now) {
  if (strip()) { setTimeout(() => requestAnimationFrame(frame), 200); last = now; return }
  below(now)
  // a preview on a board plays for a while, then rests until somebody touches it. filling the screen, it never stops
  const away = FE ? board(now) : 0; if (away === 1) { setTimeout(() => requestAnimationFrame(frame), 300); last = now; return }
  if (S.board && !S.dirty && !away && !filled && now - awake > 24000) { setTimeout(() => requestAnimationFrame(frame), 220); last = now; return }
  requestAnimationFrame(frame)
  if (away) { S.dirty = true; S.scenes.forEach(q => { q.now = false }) }
  const raw = (now - last) / 1000 || 0.016
  last = now
  S.dt = clamp(raw, 0.001, 0.05); S.t += S.dt
  if (S.lenis) S.lenis.raf(now)
  if (S.scroller) {
    const y = S.scroller.scrollTop
    S.v = damp(S.v, (y - S.y) / Math.max(S.dt, 0.004), 14, S.dt); if (Math.abs(y - S.y) > 0.3) { S.way = y > S.y ? 1 : -1; S.calm = 0 } else S.calm += S.dt; S.y = y
  }
  S.px = damp(S.px, S.mx, 5, S.dt); S.py = damp(S.py, S.my, 5, S.dt)
  // drop canvas resolution a step when a device cannot keep up
  if (S.started && !S.loading && raw < 0.8 && big) {
    slow = raw > 0.024 ? slow + Math.min(raw, 0.2) : Math.max(0, slow - raw * 0.35)
    if (slow > 1.4 && S.quality > 0.5) { S.quality = Math.max(0.5, S.quality - (raw > 0.07 ? 0.34 : 0.17)); slow = good = 0; if (ups) { ups = 0; tries++ } remeasure() }
    // a hiccup is not a slow computer: after a calm while the pictures get sharp again, step by step, unless that was too much for it
    good = raw > 0.03 ? 0 : raw < 0.0195 ? good + raw : good
    if (S.quality < 1 && tries < 3 && good > 6 * (1 + tries * 3) && Math.abs(S.v) < 4) { S.quality = Math.min(1, S.quality + 0.17); ups++; slow = good = 0; remeasure() }
  }
  const wait = S.loading && S.items.some(x => /^hero/.test(x.kind) && !x.ready)
  for (const it of S.items) {
    if (it.off) { if (!!it.near !== it.pre) { it.near = it.pre; it.api.near && it.api.near(it.near) } if (it.near && it.api.prep) it.api.prep(); it.vis = it.wasVis = false; continue }
    if (it.fixed) { it.vis = true; it.p = 0 } else if (it.live) {
      const rel = S.y - it.top
      it.vis = it.known && rel > -S.vh * 1.05 && rel < it.h + S.vh * 0.05 // before the first measuring nobody knows where it is
      it.p = clamp(rel / Math.max(1, it.h - S.vh))
      it.enter = clamp((rel + S.vh) / S.vh)
      it.rel = rel
    } else { it.vis = true; it.p = it.api.board ?? 0; it.enter = 1; it.rel = 0 }
    if (it.api.near && (it.known || !it.live) && !(S.loading && (S.started ? !it.near : wait && !/^hero/.test(it.kind)))) { // while the loading screen runs the first screen comes first. and while that one opens, nothing new begins
      // What comes next is prepared a few screens ahead, and rather while the page stands still. Once ready it stays ready for a while, so going a little back and forth never builds it twice.
      const more = it.near ? (S.way > 0 ? 1.6 : 1) : S.calm > 0.35 ? 0.9 : 0, n = !it.live || it.fixed || (it.rel > -S.vh * ((it.api.reach || 3.2) + more) && it.rel < it.h + S.vh * (it.near ? 1.9 : 1.6)); if (n !== it.near) { it.near = n; it.api.near(n) }
    }
    if ((it.vis || it.wasVis !== it.vis || it.el.__keep) && !it.hold) it.api.tick && it.api.tick(it) // __keep: out of sight, but still putting something away
    else if (it.near && !it.vis && !it.hold && it.api.prep) it.api.prep() // pictures go to the graphics card one by one before anybody comes by
    it.wasVis = it.vis
  }
  if (!sent && big && !S.board) { calmT = S.loading || !S.fonts ? 0 : calmT + S.dt; if (calmT > 2.5) { sent = true; ahead() } }
  S.dirty = false
  if (away) { putAway(); return }
  if (jobs.length && !(S.loading && S.started)) work(S.board ? 12 : S.loading ? 12 : Math.max(4, Math.min(24, raw * 180)))
}

export function start() {
  const go = () => {
    scan()
    new MutationObserver(m => { for (const x of m) if (x.addedNodes.length) { scan(); break } }).observe(document.documentElement, { childList: true, subtree: true })
    fontsReady.then(() => { S.fonts = true; remeasure() })
    requestAnimationFrame(t => { last = t; nudge(); frame(t) })
  }
  // never mount half a section while the page is still being read
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go, { once: true }) : go()
}

// ---- tiny WebGL helper --------------------------------------------------------
export function glx(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', ...opt })
  if (!gl) return null
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }
  // building and asking are two steps, so the driver can compile while the page keeps moving
  const link = (v, f) => { const p = gl.createProgram(); p.__s = [sh(gl.VERTEX_SHADER, '#version 300 es\nprecision highp float;\n' + v), sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n' + f)]; p.__s.forEach(x => gl.attachShader(p, x)); gl.linkProgram(p); return p }
  const wrap = p => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.error('shader', gl.getProgramInfoLog(p), p.__s.map(x => gl.getShaderInfoLog(x)).join('\n'))
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a) }
    return { p, u, a: k => gl.getAttribLocation(p, k) }
  }
  const prog = (v, f) => wrap(link(v, f))
  const tex = (src, o = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, o.i || gl.RGBA8, o.f || gl.RGBA, gl.UNSIGNED_BYTE, src)
    const w = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    if (o.mip !== false && src) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    return t
  }
  return { gl, prog, link, wrap, tex }
}

// Graphics contexts are scarce, on phones above all. A scene asks for one a few screens
// before it is needed, hands it back once it is far behind, and rebuilds itself on return.
export function scene(cv, opt, srcs, build, onLost) {
  const s = { ok: false, dead: false, G: null, P: [], cv, want: false, drew: false, get awake() { return !!s.G && !asleep && !gone } }; S.scenes.push(s)
  let ext = null, par = null, raw = null, t0 = 0, asleep = false, gone = false, back = false
  const compile = () => { par = s.G.gl.getExtension('KHR_parallel_shader_compile'); raw = srcs.map(([v, f]) => s.G.link(v, f)); t0 = performance.now() }
  s.warm = () => {
    if (S.gate) { s.want = true; return }
    if (s.dead || s.ok || raw) return
    if (FE && !s.place) { if (!hasGL()) { s.dead = true; return } s.want = true; line(s); return } s.want = false
    if (asleep || gone) { if (gone && asleep) { ext.restoreContext() } else back = true; return }
    if (s.G) return
    const G = glx(cv, opt); if (!G) { s.dead = true; return }
    s.G = G; ext = G.gl.getExtension('WEBGL_lose_context'); if (FE) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = G.gl[k].bind(G.gl); G.gl[k] = (...a) => { s.drew = s.now = true; f(...a) } }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); s.ok = false; raw = null; gone = true; if (!asleep && FE) stolen(s); onLost && onLost(); if (back) { back = false; s.warm() } })
    cv.addEventListener('webglcontextrestored', () => { gone = asleep = false; s.drew = false; if (FE && !s.place) { asleep = true; ext.loseContext(); return } compile() })
    compile()
  }
  // true once everything is ready to draw
  s.poll = now => {
    if (!raw) return s.ok
    const gl = s.G.gl; if (gl.isContextLost()) return false
    if (!now && (par ? !raw.every(p => gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) : performance.now() - t0 < 180)) return false
    s.P = raw.map(p => s.G.wrap(p)); raw = null; s.ok = true; cv.classList.remove('ic-lost'); build && build(s); return true
  }
  s.sleep = () => { s.want = false; if (ext && !asleep && !gone && (s.ok || raw)) { s.ok = false; raw = null; asleep = true; back = false; ext.loseContext() } if (FE) give(s) }
  return s
}
