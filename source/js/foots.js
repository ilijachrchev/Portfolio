import { S, define, $, $$, clamp, lerp, seg, E, goTo } from './core.js'
import { isNight } from './bay.js'
import { crop, kind as shape } from './standin.js'
import { NAVY } from './band.js'

// One footer, three pictures. They lie on the table as stamps. Press one and it grows out of its stamp until it is the
// footer, then the picture comes alive. Only the footer that is seen is running, the other two are put away.
const KEY = 'ilija-footer-pick-2', GROW = 1.05
// the piece of each finished picture that is on its stamp: middle x, middle y and width, as parts of that picture. tall and short are for phones
const CUT = { walk: { wide: [0.6625, 0.757, 0.258], tall: [0.70, 0.775, 0.60], short: [0.70, 0.750, 0.60] }, pier: { wide: [0.7033, 0.775, 0.2067], tall: [0.30, 0.845, 0.60], short: [0.34, 0.822, 0.60], wideNight: [0.8767, 0.385, 0.2267], tallNight: [0.68, 0.52, 0.64], shortNight: [0.68, 0.46, 0.64] }, planet: { wide: [0.55, 0.690, 0.24], tall: [0.42, 0.715, 0.78], short: [0.42, 0.700, 0.72] } }
const SIDE = { walk: 0.5, pier: 1, planet: 0.5 } // where a picture is pinned when the window is not as wide as it is
define('foots', (el, it) => {
  const wins = $$('[data-win]', el), sheet = wins.map(n => $('[data-ic]', n)), name = wins.map(n => n.dataset.win), bar = $('[data-bar]', el), stamps = name.map(n => $(`[data-pick="${n}"]`, bar)), pics = stamps.map(b => $('img', b)), edge = $('[data-edge]', el), told = $('[data-told]', el), zone = el.dataset.zone || 'Europe/Madrid'
  let now = Math.max(0, name.indexOf('pier')), w = 1 /* the pier comes first */, h = 1, run = null, next = -1, night = null, seen = 0, used = false, hintT = 0, over = -1, warmT = 0, lateT = 0
  try { const k = name.indexOf(localStorage.getItem(KEY)); if (k >= 0) { now = k; used = true } } catch (e) {}
  const child = i => sheet[i].__ic
  const put = (i, on) => { // on the table, or away
    const c = sheet[i], k = child(i); c.__off = !on; wins[i].style.display = on ? 'block' : 'none'; if (!k) return
    k.off = !on; k.hold = false; k.pre = false; if (on) { k.top = it.top; k.h = it.h; k.known = it.known; k.api.size && k.api.size() }
  }
  const mark = i => { stamps.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); const t = stamps[i].dataset.name, n = stamps[(i + 1) % 3].dataset.name; $('[data-next]', bar).setAttribute('aria-label', `Change footer. Now: ${t}. Next: ${n}`) }
  wins.forEach((_, i) => put(i, i === now)); mark(now)
  const kind = () => shape(w, h, w < 821)
  const picture = i => { const d = wins[i].dataset, t = kind(); return (isNight(zone) && d[t + 'Night']) || d[t] }
  const stock = {}, fetchPic = i => { const u = picture(i); if (u && !stock[u]) { const m = stock[u] = new Image(); m.decoding = 'async'; m.src = u } } // so it can grow the moment somebody presses
  const cover = i => { // the finished picture lies over the canvas until the canvas has printed its own
    const n = $('.fs-pic', wins[i]) || document.createElement('img'); n.className = 'fs-pic'; n.alt = ''; n.decoding = 'async'; n.draggable = false; n.style.opacity = 1; const src = picture(i); if (n.getAttribute('src') !== src) n.src = src; const cv = $('canvas', sheet[i]); if (n.parentNode !== cv.parentNode) cv.after(n); return n
  }
  const scene = i => S.scenes.find(q => sheet[i].contains(q.cv))
  // ---- the way from the stamp to the full window -------------------------------
  const start = (i, quick) => {
    if (i === now && !run) return; if (run) { next = i; return } if (i === now) return
    const r = pics[i].getBoundingClientRect(), b = el.getBoundingClientRect(), z = b.width / w || 1, old = now; used = true
    now = i; mark(i); try { localStorage.setItem(KEY, name[i]) } catch (e) {} if (told) told.textContent = 'Footer changed: ' + stamps[i].dataset.name
    const k = child(i); sheet[i].__inked = true; put(i, true); k.api.stand(); k.pre = true; k.near = true; k.api.near && k.api.near(true); k.hold = true; const img = cover(i); wins[i].classList.remove('come'); wins[i].classList.add('grow'); wins[i].style.zIndex = 3; wins[old].style.zIndex = 1
    const t = kind(), c = (isNight(zone) && CUT[name[i]][t + 'Night']) || CUT[name[i]][t], g = crop(w, h, w < 821, SIDE[name[i]]), cw = Math.min(w, c[2] * g.a * g.c), ch = cw * r.height / r.width
    run = { i, old, img, t: 0, quick: quick || S.reduced, R: [(r.left - b.left) / z, (r.top - b.top) / z, r.width / z, r.height / z], C: [clamp(g.x + c[0] * g.a * g.c - cw / 2, 0, w - cw), clamp(g.y + c[1] * g.b * g.c - ch / 2, 0, Math.max(0, h - ch)), cw] }
    if (run.quick) { wins[i].style.opacity = 0 } else { edge.style.visibility = 'visible'; stamps[i].classList.add('gone'); if (child(old)) child(old).hold = true; draw(0) }
    const go = () => { if (run && run.i === i) run.ok = true }; img.complete && img.naturalWidth ? go() : (img.decode ? img.decode().then(go, go) : (img.onload = go)); setTimeout(go, 700)
  }
  const draw = k => { // everything only moves and scales, nothing is painted again on the way
    const { i, R, C } = run, e = E.io3(k), q = E.ioS(seg(k, 0.10, 1)), V = [lerp(R[0], 0, e), lerp(R[1], 0, e), lerp(R[2], w, e), lerp(R[3], h, e)], qw = lerp(C[2], w, q), s = Math.max(V[2] / qw, V[3] / h), vw = V[2] / s, vh = V[3] / s, qx = clamp(lerp(C[0], 0, q) + (qw - vw) / 2, 0, w - vw), qy = clamp(lerp(C[1], 0, q), 0, h - vh), a = V[2] / w, b = V[3] / h, m = 4 + 20 * Math.sin(Math.PI * e)
    wins[i].style.transform = `translate(${V[0].toFixed(2)}px,${V[1].toFixed(2)}px) scale(${a.toFixed(5)},${b.toFixed(5)})`
    sheet[i].style.transform = `translate(${(-qx * s / a).toFixed(2)}px,${(-qy * s / b).toFixed(2)}px) scale(${(s / a).toFixed(5)},${(s / b).toFixed(5)})`
    edge.style.transform = `translate(${(V[0] - m).toFixed(2)}px,${(V[1] - m).toFixed(2)}px) scale(${((V[2] + m * 2) / w).toFixed(5)},${((V[3] + m * 2) / h).toFixed(5)})`
  }
  const end = () => {
    const { i, old } = run; wins[i].style.transform = sheet[i].style.transform = wins[i].style.opacity = ''; edge.style.visibility = 'hidden'; put(old, false); child(old) && child(old).api.free(true); wins[old].style.zIndex = ''; const p = $('.fs-pic', wins[old]); p && p.remove(); wins[old].classList.remove('come', 'grow'); wins[i].classList.remove('grow'); wins[i].classList.add('come'); stamps[i].classList.remove('gone'); const k = child(i); k.hold = false; k.pre = false; k.top = it.top; k.h = it.h; run = null
    if (next >= 0) { const n = next; next = -1; if (n !== now) start(n) }
  }
  stamps.forEach((b, i) => {
    b.addEventListener('click', () => start(i)); const near = () => { over = i; warmT = S.t }
    b.addEventListener('pointerenter', near); b.addEventListener('focus', near); b.addEventListener('pointerleave', () => { if (over === i) over = -1 })
  })
  $('[data-next]', bar).addEventListener('click', () => start(((next >= 0 ? next : now) + 1) % 3))
  $$('[data-up]', bar).forEach(b => b.addEventListener('click', () => { if (it.live) goTo(0, { duration: S.reduced ? 0 : 2.6 }) }))
  return {
    paper: () => ({ walk: '#1B39E4', planet: NAVY }[name[now]] || (isNight(zone) ? '#0C1857' : '#CFCFDB')),
    near(n) { if (n && !S.gate) fetchPic(now) },
    size() { const w0 = w, h0 = h; w = el.offsetWidth || 1; h = el.offsetHeight || S.vh; if (run && (w !== w0 || h !== h0)) run.t = 9; { const p = $('.fs-pic', wins[now]), u = picture(now); if (p && p.getAttribute('src') !== u) p.src = u } sheet.forEach((_, i) => { const k = child(i); if (k && !k.off) { k.top = it.top; k.h = it.h } }) },
    tick(q) {
      if (!q.vis) return; { const k = child(now); if (k) { k.top = q.top; k.h = q.h } }
      if (night === null || S.t - seen > 60) { seen = S.t; const n = isNight(zone); if (n !== night) { night = n; pics.forEach(p => { const u = (n && p.dataset.night) || p.dataset.day; if (u && p.getAttribute('src') !== u) p.src = u }) } }
      if (!it.live || q.enter > 0.60) { if (!bar.__in) { bar.__in = true; bar.classList.add('in'); hintT = S.t; if (!S.gate) setTimeout(() => name.forEach((_, i) => fetchPic(i)), 900) } } else if (bar.__in && q.enter < 0.05) { bar.__in = false; bar.classList.remove('in', 'hint') }
      if (bar.__in && !used && !S.reduced && !S.still && S.t - hintT > 3.2 && S.t - hintT < 1e6) { hintT = 1e9; stamps[(now + 1) % 3].classList.add('hint'); setTimeout(() => stamps.forEach(b => b.classList.remove('hint')), 1400) }
      // a pointer that rests on a stamp is a good reason to get its picture ready
      stamps.forEach((_, i) => { const k = child(i); if (k && k.off) k.pre = !S.gate && !S.reduced && (over === i ? S.t - warmT > 0.12 : k.pre && S.t - warmT < 6) })
      if (run) {
        if (run.quick) { run.t += S.dt; const a = clamp(run.t / 0.3); wins[run.i].style.opacity = a; if (a >= 1) end() } else if (run.ok || run.t > 0) { run.t += S.dt / GROW; if (run.t >= 1) { draw(1); end() } else { draw(run.t); if (run.t > 0.86 && child(run.i).hold) child(run.i).hold = false } }
      }
      // somebody was here faster than the picture: the finished still stands in for it
      if (!run && !S.gate && !$('.fs-pic', wins[now]) && (!it.live || q.enter > 0.04)) { const g = scene(now); if (g && !g.dead && !(g.ok && g.drawn)) { lateT += S.dt; if (lateT > 0.08) { lateT = -1e9; sheet[now].__inked = true; child(now).api.stand(); const n = cover(now); n.style.opacity = 0; n.__n = 0; requestAnimationFrame(() => { n.style.opacity = 1 }) } } else if (g && g.drawn) lateT = 0 }
      const p = $('.fs-pic', wins[now]); if (p && !run) { const g = scene(now); if (g && ((g.ok && g.drawn) || g.dead)) { p.__n = (p.__n || 0) + 1; if (p.__n === 4) { p.style.opacity = 0; child(now).api.free(); setTimeout(() => { if (p.style.opacity === '0') p.remove() }, 500) } } }
    },
  }
})
