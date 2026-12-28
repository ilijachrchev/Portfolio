import { S, define, $, $$, clamp, lerp, damp, seg, E, goTo } from './core.js'
import { press, sky, sunTimes } from './press.js'
import { PLACES as Q } from './bayplaces.js'
import { standin } from './standin.js'

// Footer A. An engraved bay that is lit by the real time in Valencia. You can push the sun around.
const NAMES = ['mount', 'cloud2', 'cloud1', 'town', 'ship', 'pier', 'him', 'ball', 'branch', 'cloud3'], HZ = 620, TW = [1267.6, 335.6] // horizon and the clock on the tower, in drawing units
export const localHour = zone => { try { const p = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23', timeZone: zone }).formatToParts(new Date()), g = k => +p.find(q => q.type === k).value; return g('hour') + g('minute') / 60 + g('second') / 3600 } catch (e) { const d = new Date(); return d.getHours() + d.getMinutes() / 60 } }
export const hhmm = h => { const m = Math.floor(((h % 24) + 24) % 24 * 60 + 0.001); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }
export function copyMail(b, live) {
  const mail = b.dataset.copy, say = $('[data-said]', b) || b, was = say.textContent; let t = 0
  b.addEventListener('click', async () => { let ok = false; try { await navigator.clipboard.writeText(mail); ok = true } catch (e) { try { const a = document.createElement('textarea'); a.value = mail; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove() } catch (_) {} } say.textContent = ok ? 'Copied. Talk soon!' : mail; if (live) live.textContent = say.textContent; clearTimeout(t); t = setTimeout(() => { say.textContent = was }, 2400) })
}
// how far the clock there is from world time, and whether the sun is down
export const offset = zone => { const d = new Date(); let o = localHour(zone) - (d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600); return Math.round(((o + 36) % 24 - 12) * 4) / 4 }
export const isNight = zone => { const h = S.hour ?? localHour(zone), r = sunTimes(new Date(), offset(zone)); return h < r[0] - 0.1 || h > r[1] + 0.25 }
// the town and the pier hang on the right side, the mountains too: their left end shows only in a very wide window
const lay = (w, h, s) => { const u = s ? Math.min(w / 590, h / 1150) : h / 1000 * Math.min(1, w / h / 1.5), mw = 2200 * u * (s ? Math.max(1, w * 1.04 / (2200 * u)) : Math.max(1.15, (w / u + 130) / 2200)); return { u, ox: w - (s ? 1398 : 1600) * u, oy: h - 1000 * u, mw, mx: s ? w * 0.5 - mw * 0.60 : w + 130 * u - mw, mh: s ? mw / 2200 : u * 0.92 } }
define('footbay', (el, it) => {
  const cv = $('[data-gl]', el), clock = $('[data-clock]', el), sunB = $('[data-sun]', el), hands = $$('[data-hand]', el), birds = $$('[data-gull]', el), ballB = $('[data-ball]', el), move = $('[data-move]', el), live = it.live, zone = el.dataset.zone || 'Europe/Madrid'
  const R = press(cv, NAMES, el.dataset.pack, Q), Z = standin(lay, { u: 'l', ox: 'x', oy: 'y', mw: 'l', mx: 'x', mh: 'l' }, 1)
  let W = 1, H = 1, w = 1, h = 1, u = 1, ox = 0, oy = 0, mw = 1, mx = 0, mh = 1, small = false, t0 = 0, T = 12, qs = 1, lapse = -9, held = null, till = -9, hour = S.gate ? 16.5 : localHour(zone), begun = !S.gate, shown = '', dark = null, drag = false, rr = 0, rs = [8, 18], day0 = 0, kick = -99, kicks = 0, calmed = [0, 0, 0, 0]
  const off = () => offset(zone)
  const X = x => ox + x * u, Y = y => oy + y * u
  const take = () => { ({ u, ox, oy, mw, mx, mh } = Z.L) }
  const size = () => { w = el.offsetWidth; h = el.offsetHeight || S.vh; small = w < 821; const d = S.cap(small ? 2 : 1.75) * S.quality; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } Z.size(w, h, small); take(); const n = $('.fb-top', el); calmed = [n.offsetLeft - 60, n.offsetTop - 20, n.offsetLeft + n.offsetWidth, n.offsetTop + n.offsetHeight, 0, 0, 0, 0]
    // the sun goes down next to the words, never behind them. its rays reach almost three times as far as the sun itself
    if (!small) { const b = Math.max(0.5125, (n.offsetLeft + n.offsetWidth + 25 * clamp(h / 900, 0.8, 1.2) * 2.8 + 10) / w), a = Math.max(0.595, b + 0.012), c = Math.max(0.655, a + 0.012); WAY = [[0, 0.97], [0.35, Math.max(0.755, c + 0.012)], [0.6, c], [0.8, a], [0.9, b], [1, 0.43]] }
    // on a phone the sky next to the words belongs to the tower: only what is really written stays free
    if (small) { const b0 = n.getBoundingClientRect(), z = b0.width / n.offsetWidth || 1, box = q => { const r = document.createRange(); r.selectNodeContents(q); const b = r.getBoundingClientRect(); return [n.offsetLeft + (b.left - b0.left) / z, n.offsetTop + (b.top - b0.top) / z, n.offsetLeft + (b.right - b0.left) / z, n.offsetTop + (b.bottom - b0.top) / z] }, C = [...n.children].map(box), A = C[0], B = C.slice(1).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]); calmed = [A[0] - 90, A[1] - 400, A[2] - 4, A[3], B[0] - 90, B[1] - 40, B[2] - 12, B[3] - 14] } }
  const day = () => { const o = off(); rs = sunTimes(new Date(), o); day0 = S.t }
  day()
  // the sun is a handle: drag it, or use the arrow keys
  const setH = v => { held = ((v % 24) + 24) % 24; till = S.t + 14 }
  // its way over the sky: up on the right, over the town, then down between the words and the pines, behind the end of the mountains
  let WAY = [[0, 0.97], [0.35, 0.755], [0.6, 0.655], [0.8, 0.595], [0.9, 0.5125], [1, 0.43]]; const pr = () => (small ? [0.93, 0.80] : [0.97, 0.43]), pathX = f => { if (small) return lerp(Math.min(w * 0.93, w - 40), Math.max(w * 0.80, 316), f); // on a phone: right of the words, and its tip stays on the screen
    let i = 0; while (i < WAY.length - 2 && f > WAY[i + 1][0]) i++; const [a, b] = [WAY[i], WAY[i + 1]]; return w * lerp(a[1], b[1], clamp((f - a[0]) / (b[0] - a[0]))) }
  const along = x => { if (small) return clamp((w * 0.93 - x) / (w * 0.13)); let i = 0; while (i < WAY.length - 2 && x < w * WAY[i + 1][1]) i++; const [a, b] = [WAY[i], WAY[i + 1]]; return lerp(a[0], b[0], clamp((a[1] - x / w) / (a[1] - b[1]))) }, toHour = (x) => { const f = along(x), s = sky(hour, rs[0], rs[1]); return s.day ? lerp(rs[0] + 0.02, rs[1] + 0.18, f) : rs[1] + 0.22 + f * (24 - rs[1] + rs[0] - 0.44) }
  let grab = [0, 0] // on a phone its way is short, so the finger turns the clock: once across the screen is a day and a bit
  const inX = e => { const r = el.getBoundingClientRect(); return (e.clientX - r.left) / (r.width / w || 1) }
  sunB.addEventListener('pointerdown', e => { drag = true; grab = [inX(e), hour]; sunB.classList.remove('new'); sunB.setPointerCapture(e.pointerId); sunB.classList.add('on'); e.preventDefault() })
  sunB.addEventListener('pointermove', e => { if (!drag) return; if (small) return setH(grab[1] - (inX(e) - grab[0]) / w * 26); const x = inX(e), s = sky(hour, rs[0], rs[1]); let v = toHour(x); if (x < w * (pr()[1] - 0.012)) v = s.day ? rs[1] + 1.1 : rs[0] + 0.5; if (x > w * (pr()[0] + 0.02)) v = s.day ? rs[0] - 1.1 : rs[1] - 0.5; setH(v) })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) sunB.addEventListener(n, () => { drag = false; sunB.classList.remove('on'); till = S.t + 14 })
  sunB.addEventListener('keydown', e => { const k = { ArrowLeft: 0.5, ArrowDown: 0.5, ArrowRight: -0.5, ArrowUp: -0.5, Home: -24, End: 24 }[e.key]; if (!k) return; e.preventDefault(); Math.abs(k) > 1 ? (held = null, till = -9) : setH((held ?? hour) + k) })
  ballB && ballB.addEventListener('click', () => { if (S.t - kick > 1.5) { kick = S.t; kicks++ } })
  $$('[data-copy]', el).forEach(b => copyMail(b, $('[data-live]', el)))
  $$('[data-top]', el).forEach(b => b.addEventListener('click', () => { if (live) goTo(0, { duration: S.reduced ? 0 : 2.6 }) }))
  return {
    size, set: setH, stand(day) { T = 12; qs = 0; hour = !day && isNight(zone) ? 21.6 : 16.5; Z.stand(); take() }, free(now) { if (now) { qs = 1; if (Z.held) hour = S.hour ?? localHour(zone) } else if (Z.held) lapse = S.t + 0.3; Z.free(now); take() }, prep: () => R.ready(), board: 0, flow: () => 2, tone: () => (dark ? 'light' : 'dark'),
    near(on) { if (on) { R.warm(); if (R.dead) { el.classList.add('flat'); cv.style.background = `url(${el.dataset.still}) 100% 100% / cover no-repeat` } } else R.sleep() },
    tick(q) {
      if (!q.vis || w < 2) return; const dt = S.dt, st = Z.held || S.bare ? 0 : dt; if (Z.tick(st)) take(); T = S.reduced ? 12 : T + st; qs = S.reduced ? 1 : clamp(qs + st / 0.7); const e = live ? clamp((q.rel + S.vh) / S.vh) : 1
      if (move) move.style.transform = S.reduced || !live ? 'none' : `translate3d(0,${((1 - e) * -30).toFixed(2)}%,0)`
      if (S.t - day0 > 1800) day()
      const real = S.hour ?? (S.gate ? 16.5 : localHour(zone)); if (!begun && !S.gate) { begun = true; if (!S.still) hour = real } if (S.t > till && held !== null && !drag) { let d = ((real - held + 36) % 24) - 12; held += d * (1 - Math.exp(-dt * 1.6)); if (Math.abs(d) < 0.02) held = null } const want = held ?? real; { let d = ((want - hour + 36) % 24) - 12; if (S.reduced) hour = want; else if (!Z.held && S.t > lapse) hour = ((hour + d * (1 - Math.exp(-dt * (drag ? 14 : S.t < lapse + 2.4 ? 2.4 : 5)))) % 24 + 24) % 24 }
      const A = sky(hour, rs[0], rs[1]), s = hhmm(hour); if (s !== shown) { shown = s; clock.textContent = s; sunB.setAttribute('aria-valuenow', hour.toFixed(1)); sunB.setAttribute('aria-valuetext', s); hands[0].style.transform = `rotate(${(hour % 12) * 30}deg)`; hands[1].style.transform = `rotate(${(hour % 1) * 360}deg)` }
      sunB.classList.toggle('low', A.dusk > 0.25); const nd = A.night > 0.5; if (nd !== dark) { dark = nd; el.classList.toggle('night', nd) }
      const sunR = (small ? 14 : 25) * Math.max(0.8, Math.min(1.2, h / 900)), sx = pathX(A.f), top = h * 0.105, sy = small ? lerp(h * 0.30, 46, Math.sin(Math.PI * clamp(A.f)) ** 0.8) : A.day ? lerp(Y(HZ - 40), top, Math.sin(Math.PI * clamp(A.f, 0.02, 0.98)) ** 0.62) : lerp(Y(HZ - 90), top, Math.sin(Math.PI * clamp(A.f, 0.02, 0.98)) ** 0.62)
      if (rr !== sunR) { rr = sunR; sunB.style.setProperty('--tip', (sunR * 2.95 + 44).toFixed(0) + 'px') } sunB.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`
      hands[0].parentElement.style.transform = `translate3d(${X(TW[0]).toFixed(1)}px,${Y(TW[1]).toFixed(1)}px,0) scale(${(u * 1.6).toFixed(3)})`
      // the ball next to him: it hops when you press it
      const kt = S.t - kick, hop = kt < 1.5 && !S.reduced ? (kt < 0.62 ? Math.sin(kt / 0.62 * Math.PI) * 78 : kt < 1.02 ? Math.sin((kt - 0.62) / 0.40 * Math.PI) * 30 : kt < 1.28 ? Math.sin((kt - 1.02) / 0.26 * Math.PI) * 10 : 0) : 0, bq = Q.ball; if (ballB) ballB.style.transform = `translate3d(${X(bq[0] + bq[2] / 2).toFixed(1)}px,${Y(bq[1] + bq[3] / 2 - hop).toFixed(1)}px,0)`
      // gulls
      birds.forEach((b, i) => { const T = S.reduced ? 20 + i * 9 : S.t * (0.9 + i * 0.13) + i * 41, L = w * 1.3, x = ((T * (13 + i * 3)) % L) - w * 0.15, y = Y(330 - i * 46) + Math.sin(T * 0.31 + i) * 16 - (small ? 0 : 0), glide = Math.max(0, Math.sin(T * 0.23 + i * 2)), f = Math.sin(T * (6.4 + i)) * glide, k = (0.62 + 0.16 * i) * (small ? 0.8 : 1), a = -5 - f * 6, c = 3 + f * 5; const by = n => (calmed[n + 2] > calmed[n] ? Math.max(x - calmed[n + 2], y - calmed[n + 3], calmed[n] + 50 - x, calmed[n + 1] - y) : 99), say = Math.min(by(0), by(4)); b.style.opacity = ((1 - A.night) * clamp(say / 26)).toFixed(2); // they fly around the words, not over them
         b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(Math.cos(T * 0.31 + i) * 5).toFixed(1)}deg) scale(${k})`; b.firstElementChild.setAttribute('d', `M-15 ${c.toFixed(1)}Q-8 ${(a - 2).toFixed(1)} 0 0Q8 ${(a - 2).toFixed(1)} 15 ${c.toFixed(1)}`) })
      if (!R.ready()) return
      t0 = t0 || S.t; const T0 = T, ink = S.reduced || el.__inked ? 1 : live ? seg(e, 0.22, 0.98) : S.still ? 1 : E.io2(clamp((S.t - t0) / 2.6)), k = W / w, px = v => v * k, seaH = h - Y(HZ), lampP = [px(X(1535)), px(Y(413)), px(u * 190), A.night * 0.95]
      R.begin(W, H, { quiet: S.bare ? null : calmed.map(px), quietF: small ? 46 : 58, quietS: E.ioS(qs) * (1 - seg(A.night, 0.38, 0.52, E.ioS)), u: u * k, t: T0, ink, night: A.night, dusk: A.dusk, w: A.w, amb: A.amb, dir: A.dir, pal: A.pal, hz: px(Y(HZ)), glow: [...lampP, px(X(872)), px(Y(768)), px(u * 46), A.night * 0.9], words: S.bare ? null : [0, px(h * 0.09), px(w * 0.54), px(small ? h * 0.36 : h * 0.30)], sunP: [px(sx), px(sy), px(sunR), A.day && !S.bare ? 1 - A.night * 0.9 : 0], moonP: [px(sx), px(sy), px(sunR * 0.92), A.day || S.bare ? 0 : clamp(A.night * 1.2)] })
      const put = (n, x, y, o) => { const p = Q[n]; R.layer(n, px(X(x)), px(Y(y)), px(p[2] * u * (o.k || 1)), px(p[3] * u * (o.k || 1)), o) }
      const mount = o => { const p = Q.mount; R.layer('mount', px(mx), px(Y(HZ) - (HZ - p[1]) * mh), px(mw), px(p[3] * mh), { far: lerp(0.80, 0.94, A.night), wash: 0.6, ...o }) }
      // the ship needs about four minutes for the bay
      const sl = small ? 1.55 : 2.15, span = X(800) + 160 * u, run = ((T0 / 230 + 0.40) % 1), shx = lerp(-150 * sl * u, X(840), run), ship = o => { if (S.bare) return; const p = Q.ship, bob = Math.sin(T0 * 0.6) * 0.5 * u; R.layer('ship', px(shx + p[0] * sl * u), px(Y(HZ + 9) - (52.5 - 4 - p[1]) * sl * u + bob), px(p[2] * sl * u), px(p[3] * sl * u), { win: 1, ...o }) }
      const town = o => put('town', Q.town[0], Q.town[1], { win: 1, ...o })
      R.mirror(px(Y(HZ)), px(Y(HZ) + 330 * u), lerp(0.02, 0.5, A.night), V => { mount({ ...V, flip: px(Y(HZ)) }); ship({ ...V, flip: px(Y(HZ + 9)), long: 1.1 }); town({ ...V, flip: px(Y(655)), long: 1.05 }) })
      R.sky(px(Y(HZ) + 2)); const low = small ? 0 : calmed[3] + 10, cl = (n, sp, y0, kk, i) => { if (S.bare) return; const y = Math.max(y0, low), p = Q[n], ww = p[2] * u * kk, L = w + ww + 200, x = ((T0 * sp + i) % 1) * L - ww - 60; R.layer(n, px(x), px(y), px(ww), px(p[3] * u * kk), { far: lerp(0.9, 1, A.night), wash: 0.5, amb: 1.12 }) }
      cl('cloud2', 0.0016, Y(small ? 372 : 330), small ? 1.1 : 1.7, 0.36); cl('cloud1', 0.0022, Y(small ? 415 : 400), small ? 0.9 : 1.35, 0.84); cl('cloud3', 0.0027, Y(250), 1.1, 0.66)
      mount({}); R.water(px(Y(HZ)), H, seaH / u > 330 ? 330 : seaH / u); ship({}); town({}); put('pier', Q.pier[0], Q.pier[1], { win: 1 }); const fr = S.reduced ? 2 : Math.floor(T0 * 7.5) % 12; put('him', Q.him[0], Q.him[1], { frame: fr }); put('ball', bq[0], bq[1] - hop, {})
      if (!small) { const p = Q.branch, kk = 1.12; R.layer('branch', px(w - p[2] * u * kk + 6 * u), px(-34 * u), px(p[2] * u * kk), px(p[3] * u * kk), { sway: S.reduced ? 0 : 1, wash: 0.9 }) }
      R.end()
    },
  }
})
