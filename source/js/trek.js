import { S, define, $, $$, clamp, lerp, damp, seg, E, goTo } from './core.js'
import { press, hex } from './press.js'
import { PLACES as Q } from './bayplaces.js'
import { localHour, hhmm, copyMail } from './bay.js'
import { standin } from './standin.js'

// Footer B. Blue paper, and four versions of the same person walking through an engraved landscape:
// the kid with a ball, the handball player, the student, the engineer. Signs of places pass by.
const WHO = ['kid', 'hand', 'stud', 'eng'], STEP = [0.94, 1.503, 1.253, 1.073], NAMES = ['land1', 'land2', ...WHO, 'ball', 'sign0', 'sign1', 'sign2', 'sign3', 'land3'], M = 190 // picture pixels in a metre
const PAL = { p: hex('#F4EBDC'), w: hex('#A9BEEC'), i: hex('#17329E'), l: hex('#FFFFFF'), h: hex('#F4EBDC') }, BLUE = hex('#1C3AE8')
// everything sits around the middle of the window. signs come by every few metres, and the walk begins with VALENCIA between the student and the engineer, on phones over the kid
const LX = 0.32, WAY = { wide: [10.5, 21 - 0.39 * 900 / (M * 0.615)], tall: [5.4, 10.8 + 0.345 * 390 / (M * 0.46)] }
const lay = (w, h, s) => { const u = s ? clamp(w / 390 * 0.46, 0.4, w > 599 ? clamp((h * 0.865 - 505) / 493, 0.4, 0.8) : 0.8) : h / 900 * 0.615, gap = s ? w * 0.232 : Math.min(w * 0.165, 500 * u), mid = s ? w * 0.49 : w * 0.52; return { u, y0: h * (s ? 0.865 : 0.835), c: w * 0.5, b: h, P: WHO.map((_, i) => mid + (i - 1.5) * gap) } }
define('footrek', (el, it) => {
  const cv = $('[data-gl]', el), clock = $('[data-clock]', el), men = $$('[data-man]', el), caps = $$('[data-say]', el), move = $('[data-move]', el), live = it.live, zone = el.dataset.zone || 'Europe/Madrid', R = press(cv, NAMES, el.dataset.pack, Q)
  const Z = standin(lay, { u: 'l', y0: 'y', c: 'x', b: 'y', P: 'x' }, 0.5)
  let W = 1, H = 1, w = 1, h = 1, u = 1, y0 = 1, mx = 1, bot = 1, small = false, t0 = 0, T = 6, gx = null, v = 0, shown = '', lx = 0.35, pt = { x: 0.3, on: false }, who = -1, next = 2.4, pick = -1, jump = [-9, -9, -9, -9], P = [], dm = 10.5
  const take = () => { ({ u, y0, c: mx, b: bot, P } = Z.L) }, home = () => { gx = WAY[small ? 'tall' : 'wide'][1]; v = 0; T = 6 }
  const size = () => { const s0 = small; w = el.offsetWidth; h = el.offsetHeight || S.vh; small = w < 821; const d = S.cap(small ? 2 : 1.75) * S.quality; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } dm = WAY[small ? 'tall' : 'wide'][0]; if (gx === null || s0 !== small) home(); Z.size(w, h, small); take() }
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); pt.x = (e.clientX - r.left) / r.width; pt.on = true }); el.addEventListener('pointerleave', () => { pt.on = false })
  men.forEach((b, i) => { b.addEventListener('pointerenter', () => { pick = i }); b.addEventListener('pointerleave', () => { pick = -1; next = S.t + 1.6 }); b.addEventListener('focus', () => { pick = i }); b.addEventListener('blur', () => { pick = -1 }); b.addEventListener('click', () => { if (S.t - jump[i] > 0.8) jump[i] = S.t }) })
  $$('[data-copy]', el).forEach(b => copyMail(b, $('[data-live]', el))); $$('[data-top]', el).forEach(b => b.addEventListener('click', () => { if (live) goTo(0, { duration: S.reduced ? 0 : 2.6 }) }))
  return {
    size, stand() { home(); who = -1; Z.stand(); take() }, free(now) { if (Z.held) next = S.t + 1.1; Z.free(now); take() }, prep: () => R.ready(), board: 0, flow: () => 2, tone: () => 'light',
    near(on) { if (on) { R.warm(); if (R.dead) { el.classList.add('flat'); cv.style.background = `url(${el.dataset.still}) 100% 100% / cover no-repeat` } } else R.sleep() },
    tick(q) {
      if (!q.vis || !P.length) return; const dt = Z.held || S.bare ? 0 : S.dt, going = Z.tick(dt); if (going) take(); T = S.reduced ? 6 : T + dt; const e = live ? clamp((q.rel + S.vh) / S.vh) : 1; if (move) move.style.transform = S.reduced || !live ? 'none' : `translate3d(0,${((1 - e) * -30).toFixed(2)}%,0)`
      const c = hhmm(localHour(zone)); if (c !== shown) { shown = c; clock.textContent = c }
      // scrolling makes them hurry
      v = damp(v, S.reduced ? 0 : 1.18 + Math.min(1.5, Math.abs(S.v) / S.vh * 0.9), 3, dt); gx += v * dt; if (Z.held || S.bare) v = 0
      const k0 = M * u, hop = i => { const a = (S.t - jump[i]) / 0.56; return a < 1 && !S.reduced ? Math.sin(Math.PI * a) * 74 * u : 0 }
      if (Z.held) who = -1; else if (pick >= 0) who = pick; else if (S.t > next) { who = who < 0 ? 0 : (who + 1) % 4; next = S.t + 3.2 }
      caps.forEach((n, i) => { const on = i === who; if (n.__on !== on) { n.__on = on; n.classList.toggle('in', on) } n.style.transform = `translate3d(${P[i].toFixed(1)}px,${(y0 + Q[WHO[i]][1] * u - 14 - hop(i)).toFixed(1)}px,0)` })
      if (!going) men.forEach((b, i) => { const r = Q[WHO[i]], k = `${P[i].toFixed(0)},${y0.toFixed(0)},${u.toFixed(3)}`; if (b.__k !== k) { b.__k = k; b.style.left = (P[i] + r[0] * u).toFixed(0) + 'px'; b.style.top = (y0 + r[1] * u).toFixed(0) + 'px'; b.style.width = (r[2] * u).toFixed(0) + 'px'; b.style.height = (r[3] * u).toFixed(0) + 'px' } })
      if (!R.ready()) return; t0 = t0 || S.t
      const ink = S.reduced || el.__inked ? 1 : live ? seg(e, 0.2, 0.96) : S.still ? 1 : E.io2(clamp((S.t - t0) / 2.2)), k = W / w, px = a => a * k
      // the light comes from where the pointer is
      lx = Z.held || S.bare ? LX : damp(lx, pt.on ? pt.x : LX + 0.22 * Math.sin((T - 6) * 0.13), 2.2, dt); const a = clamp(1 - lx) * 3, w4 = [0, 0, 0, 0], i0 = Math.min(2, Math.floor(a)); w4[i0] = 1 - (a - i0); w4[i0 + 1] = a - i0
      R.begin(W, H, { u: px(u) * 1.6, t: T, ink, night: 0, dusk: 0, w: w4, amb: 0.42, dir: 0.84, pal: PAL, hz: H, glow: [0, 0, 1, 0, 0, 0, 1, 0], sunP: [0, 0, 1, 0], moonP: [0, 0, 1, 0] }); R.paper(BLUE)
      const strip = (n, x, y, s, o) => { const r = Q[n], wd = r[2] * s; let a = -((((x - mx) % wd) + wd) % wd); for (; a < w; a += wd) R.layer(n, px(a), px(y + r[1] * s), px(wd) + 1, px(r[3] * s), o) }
      const y1 = y0 - 232 * u, s1 = u * (small ? 0.86 : 1.18); strip('land1', gx * k0 * 0.10, y1 - 352 * s1, s1, { far: 0.86, wash: 0.5 }); strip('land2', gx * k0, y0, u, { wash: 0.6 })
      const ys = y0 - 30 * u; for (let n = Math.floor(gx / dm) - 2; n < gx / dm + 4; n++) { const x = mx + (n * dm - gx) * k0; if (x < -300 * u || x > w + 300 * u) continue; const nm = 'sign' + (((n % 4) + 4) % 4), r = Q[nm], z = small ? 0.95 : 0.92; R.layer(nm, px(x + r[0] * u * z), px(ys + r[1] * u * z), px(r[2] * u * z), px(r[3] * u * z), {}) }
      WHO.forEach((n, i) => { const f = ((gx / STEP[i]) % 1 + 1) % 1, r = Q[n], up = hop(i), fr = Math.floor(f * 16) % 16; R.layer(n, px(P[i] + r[0] * u), px(y0 + r[1] * u - up), px(r[2] * u), px(r[3] * u), { frame: fr, dir: 1.05 })
        if (i === 1) { // the ball: pushed down by the hand, comes back by itself
          const s = f < 0.5 ? f * 2 : f * 2 - 1, zh = 0.90, rr = 0.10, z = f < 0.5 ? zh - (zh - rr) * (0.55 * s + 0.45 * s * s) : rr + (zh - rr) * (1 - (1 - s) ** 2), b = Q.ball, bs = 0.86; R.layer('ball', px(P[i] + 0.40 * M * u - b[4] / 2 * u * bs), px(y0 - z * M * u - b[5] / 2 * u * bs - up), px(b[4] * u * bs), px(b[5] * u * bs), {}) } })
      strip('land3', gx * k0 * 1.9, bot - 360 * u * 1.3 + (small ? 40 : 62) * u, u * 1.3, { wash: 0.7 }); R.end()
    },
  }
})
