import { S, define, $, $$, clamp, lerp, damp, seg, E, goTo } from './core.js'
import { press, hex } from './press.js'
import { PLACES as Q } from './bayplaces.js'
import { localHour, hhmm, copyMail } from './bay.js'
import { standin } from './standin.js'

// Footer C. A small planet with the places of a life on it. He walks from one to the next, sits down
// with his laptop, and walks on. A handball goes around it as the moon. Turn the planet by hand.
const ST = ['p_turb', 'p_goal', 'p_koper', 'p_desk', 'p_vale'], NAMES = ['p_globe', ...ST, 'p_blades', 'p_bench', 'p_sat', 'him', 'eng'], M = 190, RM = 5, STEP = 1.073, N = ST.length, GAP = Math.PI * 2 / N, LEAD = 0.30 // the stop is a little to the right of him
const PAL = { p: hex('#F4EBDC'), w: hex('#A9BEEC'), i: hex('#17329E'), l: hex('#FFF6E2'), h: hex('#F4EBDC') }, SPACE = { p: hex('#3459F0'), w: hex('#1B33AE'), i: hex('#0B1437'), l: hex('#F4EBDC'), h: hex('#F4EBDC') }
const LIGHT = Math.PI * 0.76, basis = a => [0, 1, 2, 3].map(k => Math.max(0, Math.cos(a - k * Math.PI / 2)) ** 2) // light from the upper left, seen by something that is turned
const rot = (ax, ay, az) => { const m = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r }, c = Math.cos, s = Math.sin; return m([1, 0, 0, 0, c(ax), -s(ax), 0, s(ax), c(ax)], m([c(ay), 0, s(ay), 0, 1, 0, -s(ay), 0, c(ay)], [c(az), -s(az), 0, s(az), c(az), 0, 0, 0, 1])) }
const lay = (w, h, s) => ({ u: s ? clamp(w / 390 * 0.40, 0.36, 0.72) * Math.min(1, h / 740) : h / 900 * 0.50, top: h * (s ? 0.735 : 0.715), cx: w * 0.5 })
define('footplanet', (el, it) => {
  const cv = $('[data-gl]', el), clock = $('[data-clock]', el), caps = $$('[data-stop]', el), dots = $$('[data-go]', el), ground = $('[data-ground]', el), moonB = $('[data-moon]', el), move = $('[data-move]', el), live = it.live, zone = el.dataset.zone || 'Europe/Madrid', R = press(cv, NAMES, el.dataset.pack, Q)
  const Z = standin(lay, { u: 'l', top: 'y', cx: 'x' }, 0.5)
  let W = 1, H = 1, w = 1, h = 1, u = 1, small = false, cx = 1, cy = 1, rad = 1, t0 = 0, T = 8, shown = '', psi = -LEAD, vel = 0, stop = 0, sit = 1, wait = 0, drag = null, dir = 1, orb = 0.98, om = 0.10, spin = [0, 0, 0], sorb = 4.0, at = -1, seated = 0
  const target = i => i * GAP - LEAD, wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
  const take = () => { u = Z.L.u; rad = RM * M * u; cx = Z.L.cx; cy = Z.L.top + rad; el.style.setProperty('--px', cx.toFixed(0) + 'px'); el.style.setProperty('--py', (cy - rad).toFixed(0) + 'px'); el.style.setProperty('--pu', u.toFixed(4)) }
  const size = () => { w = el.offsetWidth; h = el.offsetHeight || S.vh; small = w < 821; const d = S.cap(small ? 2 : 1.75) * S.quality; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } Z.size(w, h, small); take() }
  const go = i => { stop = ((i % N) + N) % N; wait = 0; drag = null; const d = wrap(target(stop) - psi); if (Math.abs(d) > 0.02) sit = 0; dir = d >= 0 ? 1 : -1 }
  dots.forEach((b, i) => b.addEventListener('click', () => go(i))); $$('[data-next]', el).forEach(b => b.addEventListener('click', () => go(stop + 1)))
  const ang = e => { const r = el.getBoundingClientRect(), z = r.width / w || 1; return Math.atan2((e.clientX - r.left) / z - cx, cy - (e.clientY - r.top) / z) }
  ground.addEventListener('pointerdown', e => { drag = { a: ang(e), t: S.t, v: 0 }; ground.setPointerCapture(e.pointerId); ground.classList.add('on') })
  ground.addEventListener('pointermove', e => { if (!drag) return; const a = ang(e), d = wrap(a - drag.a), dt = Math.max(0.008, S.t - drag.t); psi -= d; drag.v = lerp(drag.v, -d / dt, 0.35); drag.a = a; drag.t = S.t; if (Math.abs(d) > 0.0004) { sit = 0; dir = d < 0 ? 1 : -1 } })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ground.addEventListener(n, () => { if (!drag) return; vel = clamp(S.t - drag.t < 0.12 ? drag.v : 0, -2.4, 2.4); drag = null; ground.classList.remove('on'); const q = psi + vel * 0.7; stop = ((Math.round((q + LEAD) / GAP) % N) + N) % N })
  moonB.addEventListener('click', () => { om = 1.5 })
  $$('[data-copy]', el).forEach(b => copyMail(b, $('[data-live]', el))); $$('[data-top]', el).forEach(b => b.addEventListener('click', () => { if (live) goTo(0, { duration: S.reduced ? 0 : 2.6 }) }))
  return {
    size, stand() { psi = -LEAD; vel = 0; stop = 0; sit = seated = 1; wait = 0; orb = 0.98; om = 0.10; sorb = 4; spin = [0, 0, 0]; at = -2; T = 8; Z.stand(); take() }, free(now) { Z.free(now); take() }, prep: () => R.ready(), board: 0, flow: () => 2, tone: () => 'light',
    near(on) { if (on) { R.warm(); if (R.dead) { el.classList.add('flat'); cv.style.background = `url(${el.dataset.still}) 50% 100% / cover no-repeat` } } else R.sleep() },
    tick(q) {
      if (!q.vis || w < 2) return; const dt = Z.held || S.bare ? 0 : S.dt; const going = Z.tick(dt); if (going) take(); T = S.reduced ? 8 : T + dt; const e = live ? clamp((q.rel + S.vh) / S.vh) : 1; if (move) move.style.transform = S.reduced || !live ? 'none' : `translate3d(0,${((1 - e) * -30).toFixed(2)}%,0)`
      const c = hhmm(localHour(zone)); if (c !== shown) { shown = c; clock.textContent = c }
      // walk to the next stop, sit for a while, get up again
      if (S.reduced) { if (!drag) { psi = target(stop); sit = 1; seated = 1 } } else if (!drag) {
        const d = wrap(target(stop) - psi), v0 = 1.22 / RM, want = Math.abs(d) < 0.0015 ? 0 : Math.sign(d) * Math.min(Math.abs(d) > GAP * 1.3 ? 1.9 : v0, Math.abs(d) * 2.6 + 0.02); vel = damp(vel, want, Math.abs(vel) > v0 * 1.4 ? 2.2 : 7, dt); psi += vel * dt
        if (Math.abs(d) < 0.004 && Math.abs(vel) < 0.03) { if (!sit) { sit = 1; wait = 0 } wait += dt; if (wait > 6.2) go(stop + 1) } else { if (Math.abs(vel) > 0.02) dir = vel > 0 ? 1 : -1; if (Math.abs(d) > 0.02) sit = 0 }
      }
      seated = S.reduced ? 1 : clamp(seated + (sit ? 1 : -1) * dt / 0.34)
      const now = drag || !sit || (small && going) ? -1 : stop; if (at !== now) { at = now; caps.forEach((n, i) => n.classList.toggle('in', i === now)); dots.forEach((n, i) => n.setAttribute('aria-current', i === stop ? 'true' : 'false')) } else if (!sit) dots.forEach((n, i) => { const v = i === stop ? 'true' : 'false'; if (n.getAttribute('aria-current') !== v) n.setAttribute('aria-current', v) })
      // the ball goes around: slowly over the sky, quickly where nobody sees it
      om = damp(om, 0.075, 0.7, dt); const oa = ((orb % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), hid = oa > 1.35 && oa < Math.PI * 2 - 1.35; if (!S.reduced) { orb -= om * dt * (hid ? 9 : 1); sorb += dt * (hid ? 0.10 : 0.16) } else if (!Z.held) { orb = 0.62; sorb = 5.6 }
      const mr = small ? Math.max(24, 77.5 * u) : 104 * u, or = rad * (small ? 1.40 : 1.52), mx = cx + Math.sin(orb) * or * (small ? 0.62 : 1.02), my = cy - Math.cos(orb) * or * (small ? 1.02 : 1); moonB.style.transform = `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0)`; spin[1] += dt * (0.10 + om * 1.6); spin[0] += dt * 0.05
      if (!R.ready()) return; t0 = t0 || S.t
      const ink = S.reduced || el.__inked ? 1 : live ? seg(e, 0.18, 0.95) : S.still ? 1 : E.io2(clamp((S.t - t0) / 2.2)), k = W / w, px = a => a * k, T0 = T, words = [0, 0, px(w), px(h * (small ? 0.44 : 0.30))]
      const st = { u: px(u) * 1.9, t: T0, ink, night: 0, dusk: 0, w: [0, 0.35, 0.65, 0], amb: 0.34, dir: 0.92, pal: SPACE, hz: H, glow: [0, 0, 1, 0, 0, 0, 1, 0], sunP: [0, 0, 1, 0], moonP: [0, 0, 1, 0], words }; R.begin(W, H, st); R.space([px(cx), px(cy), px(rad)]); st.pal = PAL
      // things on the ground, each turned with it
      const put = (n, th, lift = 0, s = 1, o = {}) => { const r = Q[n], g = rad - lift * u; R.layer(n, px(cx + r[0] * u * s), px(cy - g + r[1] * u * s), px(r[2] * u * s), px(r[3] * u * s), { turn: [px(cx), px(cy), th], w: basis(LIGHT + th), halo: px(2.6 * u), ...o }) }
      const mli = [-0.62, 0.50, 0.60]; R.moon(px(mx), px(my), px(mr), rot(spin[0], spin[1], 0.4), mli)
      const sth = wrap(sorb), sr = Q.p_sat, ss = small ? 0.62 : 0.78; if (Math.abs(sth) < 1.6) R.layer('p_sat', px(cx + sr[0] * u * ss), px(cy - rad * (small ? 1.62 : 1.74) + sr[1] * u * ss), px(sr[2] * u * ss), px(sr[3] * u * ss), { turn: [px(cx), px(cy), sth], w: basis(LIGHT + sth), halo: px(2.4 * u) })
      const near = i => wrap(i * GAP - psi); ST.forEach((n, i) => { const th = near(i); if (Math.abs(th) > 1.25) return; put(n, th, 7); if (i === 0) { const r = Q.p_blades, hx = 57, hy = 2.62 * M - 7, a = T0 * 1.7, ca = Math.cos(th), sa = Math.sin(th), bx = cx + (hx * ca + (rad / u + hy) * sa) * u, by = cy - ((rad / u + hy) * ca - hx * sa) * u; R.layer('p_blades', px(bx + r[0] * u), px(by + r[1] * u), px(r[2] * u), px(r[3] * u), { turn: [px(bx), px(by), th + a], w: basis(LIGHT + th + a), halo: px(2 * u) }) } })
      for (let i = 0; i < N; i++) { const th = wrap(target(i) - psi); if (Math.abs(th) < 1.25) put('p_bench', th, 5, 1.2) }
      { const g = Q.p_globe, gs = RM * M / (RM * 144) * u; R.layer('p_globe', px(cx + g[0] * gs), px(cy + g[1] * gs), px(g[2] * gs), px(g[3] * gs), { turn: [px(cx), px(cy), -psi], w: basis(LIGHT - psi), wash: 0.7 }) }
      // him
      const m = E.io2(seated), hop = Math.sin(Math.PI * m) * 9 * u, top = cy - rad; if (m < 0.5) { const r = Q.eng, f = ((psi * RM / STEP * dir) % 1 + 1) % 1; R.layer('eng', px(cx + (dir > 0 ? r[0] : -r[0] - r[2]) * u), px(top + r[1] * u - hop + 4 * u), px(r[2] * u), px(r[3] * u), { frame: Math.floor(f * 16) % 16, mirror: dir < 0, halo: px(2.6 * u), w: dir > 0 ? [0, 0.35, 0.65, 0] : [0.65, 0.35, 0, 0] }) } else { const r = Q.him, s = 1.067, fw = r[4] / 12 * s, fh = r[5] * s, x0 = 0.60; R.layer('him', px(cx - (1 - x0) * fw * u), px(top - (0.558 * M + fh * 0.623) * u - hop + 3 * u), px(fw * u), px(fh * u), { frame: S.reduced ? 2 : Math.floor(T0 * 7.5) % 12, mirror: true, halo: px(2.6 * u), w: [0.6, 0.4, 0, 0] }) }
      R.end()
    },
  }
})
