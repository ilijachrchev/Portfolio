import { S, define, $, $$, goTo, here } from './core.js'
import { navbar } from './navbar.js'
import { band, CREAM, NAVY, WINE } from './band.js'

const PAPER = { work: NAVY, orgs: WINE, onethread: WINE, contact2: NAVY } // where one colour is enough for the whole section
const paper = it => { const up = it.el.parentNode.closest('[data-ic]'); return (it.api.paper && it.api.paper(it)) || PAPER[it.kind] || (up && up.__ic ? paper(up.__ic) : '') } // a footer lies in the section that changes the footers
// words, and things with a surface of their own, that may pass under the bar
const RUN = 'h1,h2,h3,p,li,a,button,span,b,strong,blockquote,dt,dd,label,figcaption', SOLID = '[data-end],[data-you],[data-badge],[data-sv],[data-ball]'

// colour of the bar follows whatever sits behind it, links glide instead of jumping
define('nav', el => {
  let tone = '', hid = false, dir = 0, ly = 0, moved = -9, looked = -9, under = false, met = -9, mine = []
  const links = $$('.nav-links a', el), root = el.closest('[data-ic-root]') || document
  const menu = $('[data-menu]', root), btn = $('[data-menu-btn]', el), main = $('[data-ic-scroller]', root)
  const nb = navbar(el); document.fonts && document.fonts.ready.then(() => nb.size())
  let open = false
  const setMenu = (v, focus) => {
    if (!menu || open === v) return
    open = v; menu.classList.toggle('on', v); btn.classList.toggle('on', v); btn.setAttribute('aria-expanded', v); menu.setAttribute('aria-hidden', !v)
    const [a, b] = $$('span', btn); a.setAttribute('aria-hidden', v); b.setAttribute('aria-hidden', !v)
    if (main) main.inert = v
    if (S.lenis) v ? S.lenis.stop() : S.lenis.start()
    if (v) setTimeout(() => { const f = $('a', menu); f && f.focus({ preventScroll: true }) }, 80); else if (focus) btn.focus({ preventScroll: true })
  }
  if (btn) btn.addEventListener('click', () => setMenu(!open, true))
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setMenu(false, true) })
  root.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return
    const id = a.getAttribute('href').slice(1), t = id === 'top' ? { top: 0 } : S.items.find(x => x.el.id === id)
    if (!t) return
    e.preventDefault(); setMenu(false); goTo(t.api && t.api.anchor ? t.top + t.api.anchor() : t.top, { duration: 1.9 })
    if (!e.detail) here(t.el ? t : S.items.find(x => x.live && !x.fixed && !x.off)) // chosen with the keyboard: go on from there
  })
  // every word of the phone menu is set as wide as the screen
  const size = () => {
    if (!menu) return; if (S.side) { $$('.menu-nav a', menu).forEach(a => { a.style.fontSize = '' }); return } if (S.vw > 820) return // on a phone on its side they stand in two columns
    const as = $$('.menu-nav a', menu), box = menu.clientWidth - 40; let sum = 0
    const fs = as.map(a => { a.style.fontSize = '100px'; const f = box / $('span', a).offsetWidth * 99; sum += f; return f }), k = Math.min(1, (S.vh - 220) / (sum * 1.05))
    as.forEach((a, i) => { a.style.fontSize = (fs[i] * k).toFixed(1) + 'px' })
  }
  // is something with words on it right under the name or the links? looked up a few times a second, only while the page moves
  const list = it => it.__run || (it.__run = $$(RUN, it.el).filter(n => !n.closest('.vh') && [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim())).concat($$(SOLID, it.el)))
  const seen = n => { let q = n, o = 1; while (q && q !== el.parentNode) { const c = getComputedStyle(q); if (c.visibility !== 'visible' || c.display === 'none') return false; o *= +c.opacity; q = q.parentElement } return o > 0.12 }
  const look = () => {
    const bar = mine.map(n => n.getBoundingClientRect()).filter(r => r.width > 1); if (!bar.length) return false; const off = 0
    for (const it of S.items) { if (!it.vis || it.fixed || it.off || it.api.flow && +it.api.flow(it) === 2) continue
      for (const n of list(it)) { const r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > 140 * S.z) continue
        // the box of a big number is much taller than its digits: only the ink counts
        let t = r.top, u = r.bottom, m = 1; if (!n.matches(SOLID)) { m = 4; const fs = parseFloat(getComputedStyle(n).fontSize) * S.z, k = Math.max(1, Math.round(r.height / (fs * 1.35))), q = Math.max(0, (r.height / k - fs * 0.76) / 2); t += q; u -= q }
        for (const b of bar) if (r.left < b.right + 10 && r.right > b.left - 10 && t < b.bottom + off + m && u > b.top + off - m && seen(n)) return true } }
    return false
  }
  return {
    size() { size(); nb.size(); mine = [nb.full] },
    tick() {
      if (S.loading !== el.__ld) { el.__ld = S.loading; el.style.opacity = S.loading ? 0 : 1 }
      if (open && S.vw > 820 && !S.side) setMenu(false)
      const y = S.y + 40; let cur = null, end = false
      for (const it of S.items) if (it.live && !it.fixed && !it.off) { if (it.top <= y && it.top + it.h > y) cur = it; if (it.enter > 0.45 && it.api.flow && +it.api.flow(it) === 2) end = true }
      if (!cur) { nb.tick({ up: S.y < S.vh * 0.06, small: false, light: el.dataset.tone === 'light', id: '', open }); return }
      if (!/^hero/.test(cur.kind) && S.started && !S.loading) band(paper(cur) || CREAM) // the paper over the page has the colour of what is right under it. the opening takes care of its own
      const n = open ? 'light' : (cur.api.tone && cur.api.tone(cur)) || cur.el.dataset.nav || 'dark'
      if (n !== tone) { tone = n; el.dataset.tone = n }
      // step aside where something passes underneath, shrink to one word, open again when it is through. on the way up the whole pill is always there
      const d = S.y - ly; ly = S.y; if (Math.abs(d) > 0.6) { dir = d > 0 ? 1 : -1; moved = S.t }
      // (2: the footer has its own name and links, there the bar stays away, from the moment it fills half of the window)
      const f = cur.api.flow ? +cur.api.flow(cur) : 0; if (S.t - looked > 0.11 && S.t - moved < 0.5) { looked = S.t; under = look() } if (under || f > 0) met = S.t
      const clear = !under && !f && (S.t - met > 1.1 || (S.t - moved > 0.3 && S.t - met > 0.3)), h = !open && end && !el.querySelector(':focus-visible')
      if (h !== hid) { hid = h; el.classList.toggle('away', h) }
      const id = cur.el.dataset.part || cur.el.id || (cur.el.parentNode.closest('[data-ic]') || {}).id
      if (id !== el.__id) { el.__id = id; links.forEach(a => { a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') }) }
      nb.tick({ up: S.y < S.vh * 0.06, small: dir > 0 && !clear, light: n === 'light', id, open })
    },
  }
})
