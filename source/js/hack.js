import { S, define, clock, flag, $, $$, clamp, lerp, damp, inv, seg, E, TAU, fontsReady, vhs } from './core.js'
import { field, PID } from './field.js'
import { capRatio, edges } from './word.js'

// Hackathons as a chapter of their own, right before the projects they turned into. Paper dots grow over whatever
// was there, real hackathon code types itself on it, the O is the world, and four things came home.
const HOLD = 46, LEAVE = 118 // screen heights / 100: how long it lies over the section before it, when it scrolls on
define('hack', (el, it) => {
  const stage = $('[data-stage]', el), p = $('[data-ch]', el), cvf = $('[data-field]', el), word = $('[data-word]', el), live = it.live, over = live && !S.reduced && flag(el, 'over')
  if (live && !S.reduced) { el.style.height = vhs(LEAVE + 100); if (over) { el.style.marginTop = vhs(-100 - HOLD); el.style.zIndex = 3 } }
  const F = field(cvf, stage), T = $$('[data-in]', p), L = $$('[data-l]', p).map((n, j) => ({ el: n, j, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, hx: 0, hy: 0, w: 1, h: 1 })), oe = $('[data-o]', p), O = { x: 0, y: 0, r: 10 }, orbB = $('[data-orbit="b"]', el), orbF = $('[data-orbit="f"]', el), sat = $('[data-satellite]', el)
  let W = 1440, H = 900, tau = 0, small = false, hot = false, open = null, bare = 0, f0 = 0; const run = clock([over ? [-4, 70, 1.1] : [-50, 24, 1.1]]) // (it lies on the wall of Studies: both tip over at the same place)
  const fit = () => { const pad = small ? 20 : 32, cap = capRatio(); word.style.fontSize = '100px'; word.style.setProperty('--cap', cap); const l = $('[data-line]', word), e = edges(l), ww = l.scrollWidth - (e[0] + e[1]) * 100, free = parseFloat(word.dataset.cap || 40) / 100 * H * (small ? 0.74 : S.side ? 0.86 : W / H > 2.15 ? +word.dataset.wide || 1 : 1), fs = Math.min((W - pad * 2) / ww * 100, free / cap); word.style.fontSize = fs.toFixed(2) + 'px'; l.style.marginLeft = (-e[0] * fs).toFixed(2) + 'px' }
  const size = () => {
    const r0 = stage.getBoundingClientRect(), z = r0.width / stage.offsetWidth || 1; W = stage.offsetWidth; H = S.reduced && live ? S.vh : stage.offsetHeight; small = W < 821; p.style.visibility = 'visible'; L.forEach(l => { l.el.style.transform = 'none' }); fit()
    const b = p.getBoundingClientRect(), rel = r => [(r.left - b.left) / z, (r.top - b.top) / z, (r.right - b.left) / z, (r.bottom - b.top) / z]; L.forEach(l => { const a = rel(l.el.getBoundingClientRect()); l.hx = (a[0] + a[2]) / 2; l.hy = (a[1] + a[3]) / 2; l.w = a[2] - a[0]; l.h = a[3] - a[1] }); { const a = rel(oe.getBoundingClientRect()); O.x = (a[0] + a[2]) / 2; O.y = (a[1] + a[3]) / 2; O.r = (a[3] - a[1]) / 2 }
    F.size(W, H, { letters: [], fs: 100, cap: capRatio(), boxes: [null, null, rel($('.tx', p).getBoundingClientRect())], dots: null, dotR: 1, yc: Math.min(O.y - O.r * 1.05 - 26, H * 0.60) }); sv.size()
  }
  // things brought home. pick them up, they stay where you leave them
  const sv = {
    a: $$('[data-sv]', el).map((n, i) => ({ el: n, i, body: $('.sv-b', n), x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, tx: 0, ty: 0, rx: 0, ry: 0, lift: 0, in: 0, vin: 0, id: n.dataset.sv, at: n.dataset.at.split(',').map(Number) })), on: null, held: null, hot: 0, last: 0,
    size() { this.a.forEach(q => { q.x = q.y = q.tx = q.ty = 0; const b = q.el, t = $('.sv-t', b); q.w = b.offsetWidth; q.h = b.offsetHeight; q.bx = b.offsetLeft; q.by = b.offsetTop; q.cap = [t.offsetLeft, t.offsetTop + 6, Math.max(...[...t.children].map(c => c.offsetLeft + c.offsetWidth)), t.offsetTop + t.offsetHeight]; F.boxes[3 + q.i] = [0, 0, 0, 0] }) },
    tick(dt) {
      const act = this.held || this.on; if (act) this.last = act.i; this.hot = damp(this.hot, act ? 1 : 0, 6, dt)
      this.a.forEach((q, k) => {
        const want = !live || S.reduced || tau > 24 + k * 6 ? 1 : 0; if (!live || S.reduced) q.in = want; else { q.vin += ((want - q.in) * 190 - q.vin * (want ? 15 : 24)) * dt; q.in += q.vin * dt }
        const held = this.held === q; q.lift = damp(q.lift, held ? 1 : this.on === q ? 0.45 : 0, 10, dt); const px = q.x, py = q.y
        if (held) { q.x = damp(q.x, q.tx, 22, dt); q.y = damp(q.y, q.ty, 22, dt); q.vx = (q.x - px) / Math.max(dt, 0.004); q.vy = (q.y - py) / Math.max(dt, 0.004) } else { q.x += q.vx * dt; q.y += q.vy * dt; const f = Math.exp(-5.5 * dt); q.vx *= f; q.vy *= f; const X = clamp(q.x, -q.bx - q.w * 0.35, W - q.bx - q.w * 0.65), Y = clamp(q.y, -q.by - q.h * 0.2, H - q.by - q.h * 0.6); if (X !== q.x) { q.x = X; q.vx *= -0.4 } if (Y !== q.y) { q.y = Y; q.vy *= -0.4 } }
        q.vr += ((held ? clamp(q.vx * 0.012, -16, 16) : 0) - q.r) * 90 * dt - q.vr * 9 * dt; q.r += q.vr * dt; const ov = this.on === q || held; q.rx = damp(q.rx, ov ? (q.my || 0) * -15 : 0, 8, dt); q.ry = damp(q.ry, ov ? (q.mx || 0) * 17 : 0, 8, dt); const a = clamp(q.in, 0, 1.3), dir = k < 2 ? -1 : 1, away = 1 - a
        q.el.style.visibility = a > 0.01 ? 'inherit' : 'hidden'; q.el.style.opacity = clamp(a * 3); q.el.style.transform = `translate3d(${(q.x + away * dir * W * 0.05).toFixed(1)}px,${(q.y - away * H * 0.16).toFixed(1)}px,0)`; q.el.style.zIndex = held ? 9 : this.on === q ? 8 : 3 + k
        q.body.style.transform = `perspective(900px) rotateX(${q.rx.toFixed(2)}deg) rotateY(${q.ry.toFixed(2)}deg) rotate(calc(var(--r) + ${(q.r + away * dir * 26).toFixed(2)}deg)) scale(${(1 + q.lift * 0.07 + away * 0.5).toFixed(3)})`; q.body.style.setProperty('--l', q.lift.toFixed(3))
        const bx = q.bx + q.x, by = q.by + q.y, bo = F.boxes[3 + k]; if (bo) { bo[0] = bx + q.cap[0]; bo[1] = by + q.cap[1]; bo[2] = bx + q.cap[2]; bo[3] = by + q.cap[3] }
      })
    },
  }
  sv.a.forEach(q => {
    const aim = e => { const r = q.body.getBoundingClientRect(); q.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); q.my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) }
    q.el.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; sv.on = q; F.jump(PID[q.id]); aim(e) }); q.el.addEventListener('pointermove', e => { aim(e); if (sv.held === q) { q.tx = q.sx + (e.clientX - q.dx) / S.z; q.ty = q.sy + (e.clientY - q.dy) / S.z } }); q.el.addEventListener('pointerleave', () => { if (sv.on === q) sv.on = null })
    q.el.addEventListener('pointerdown', e => { if (e.button) return; sv.held = q; sv.on = q; hot = true; F.jump(PID[q.id]); q.sx = q.tx = q.x; q.sy = q.ty = q.y; q.dx = e.clientX; q.dy = e.clientY; q.el.setPointerCapture(e.pointerId); aim(e) })
    const drop = e => { if (sv.held === q) { sv.held = null; q.vx = clamp(q.vx, -1600, 1600); q.vy = clamp(q.vy, -1600, 1600); if (e.pointerType === 'touch') setTimeout(() => { if (sv.on === q) sv.on = null }, 2600) } }; q.el.addEventListener('pointerup', drop); q.el.addEventListener('pointercancel', drop); q.el.addEventListener('dragstart', e => e.preventDefault())
  })
  const G = { lon: 0.5, lat: 0.5, v: 0, held: null }, swipe = $('[data-globe]', el)
  if (swipe) { swipe.addEventListener('pointerdown', e => { G.held = [e.clientX, e.clientY]; swipe.setPointerCapture(e.pointerId) }); swipe.addEventListener('pointermove', e => { if (!G.held) return; const r = O.r || 100, dx = (e.clientX - G.held[0]) / S.z, dy = (e.clientY - G.held[1]) / S.z; G.lon -= dx / r; G.v = -dx / r / Math.max(S.dt, 0.008); G.lat = clamp(G.lat + dy / r, -1.2, 1.2); G.held = [e.clientX, e.clientY]; hot = true }); const up = () => { G.held = null }; swipe.addEventListener('pointerup', up); swipe.addEventListener('pointercancel', up) }
  L.forEach(l => l.el.addEventListener('pointerenter', () => { hot = true; l.vy -= 420; l.vr += (Math.random() - 0.5) * 260 }))
  const orbit = (x, y, r, pop) => { if (!orbB) return; const a = clamp(pop), vis = a > 0 ? 'inherit' : 'hidden'; if (orbB.style.visibility !== vis) for (const n of [orbB, orbF, sat]) n.style.visibility = vis; if (a <= 0) return; const R = r * 1.46, t = S.reduced ? 0.9 : S.t * 0.42 + 0.9, tilt = -0.36, sq = 0.27; for (const n of [orbB, orbF]) { n.style.transform = `translate3d(${(x - 200).toFixed(1)}px,${(y - 200).toFixed(1)}px,0) scale(${(R / 200).toFixed(4)})`; n.style.opacity = a }
    const cx = Math.cos(t) * R, cy = Math.sin(t) * R * sq, sx = cx * Math.cos(tilt) - cy * Math.sin(tilt), sy = cx * Math.sin(tilt) + cy * Math.cos(tilt), front = Math.sin(t) > 0, in1 = Math.hypot(sx, sy) / r, sc = (0.80 + 0.20 * Math.sin(t)) * r / 130; sat.style.zIndex = front ? 3 : 0; sat.style.opacity = a * (front ? 1 : seg(in1, 0.97, 1.10)); sat.style.transform = `translate3d(${(x + sx - 45).toFixed(1)}px,${(y + sy - 45).toFixed(1)}px,0) rotate(${(tilt * 57 + Math.cos(t) * 8).toFixed(1)}deg) scale(${sc.toFixed(3)})` }
  fontsReady.then(() => { it.ready = true })
  return {
    size, board: 0, flow: () => live && !S.reduced && tau > LEAVE + 1, tone: () => (over && tau < 24 ? el.dataset.under || 'light' : 'dark'), near: n => { if (n) F.warm(); else F.sleep() }, anchor: () => (over ? S.vh * 0.60 : 0),
    tick(q) {
      const plain = b => { if (b !== bare) { bare = b; stage.style.background = b ? `rgba(244,235,220,${b})` : '' } } // paper without the print, only until the print is there
      if (!q.vis) { el.__full = false; return plain(0) } const dt = S.dt, rest = !live || S.reduced; tau = rest ? 90 : run(clamp(q.rel / S.vh * 100, -100, LEAVE + 100)); const r = stage.getBoundingClientRect(); S.ox = r.left; S.oy = r.top
      const wait = over ? 0 : -46, on = tau > wait - 2; const v = on ? 'visible' : 'hidden'; if (p.style.visibility !== v) { p.style.visibility = v; cvf.style.visibility = v } const pe = !over || tau > 26; if (pe !== open) { open = pe; el.style.pointerEvents = pe ? '' : 'none' } if (!on) { plain(0); F.poll(); return }
      const pop = E.back(seg(tau, wait + 26, wait + 50), 1.9), gr = Math.max(0, O.r * pop)
      L.forEach((l, j) => { l.vx += (-l.x * 230 - l.vx * 17) * dt; l.vy += (-l.y * 230 - l.vy * 17) * dt; l.vr += (-l.r * 230 - l.vr * 13) * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt; const a = rest ? 1 : seg(tau, wait + 14 + j * 1.5, wait + 38 + j * 1.5, t => E.back(t, 1.1)), y = l.y + (1 - a) * (H - l.hy + l.h * 0.75); l.el.style.transform = `translate3d(${l.x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(l.r + (1 - a) * (j % 2 ? 14 : -11)).toFixed(2)}deg)` })
      T.forEach((n, k) => { const a = rest ? 1 : seg(tau, wait + 26 + k * 1.3, wait + 48 + k * 1.3, E.out4); n.style.transform = `translate3d(0,${((1 - a) * 110).toFixed(1)}%,0)`; n.style.opacity = clamp(a * 3) }); sv.tick(dt)
      const act = sv.held || sv.on, tgt = act ? [act.at[1] * Math.PI / 180, act.at[0] * Math.PI / 180] : null
      if (!G.held) { if (tgt) { let d = (tgt[0] - G.lon) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; G.lon = damp(G.lon, G.lon + d, 5, dt); G.lat = damp(G.lat, tgt[1], 5, dt); G.v = 0 } else if (!S.reduced) { G.v = damp(G.v, 0.16, 1.6, dt); G.lon += G.v * dt; G.lat = damp(G.lat, 0.52, 0.8, dt) } else { G.lon = 0.25; G.lat = 0.7 } }
      for (let i = 0; i < 3; i++) F.hit[i] = damp(F.hit[i], act && ({ gdg: 0, famnit: 0, dragon: 1, nasa: 2 })[act.id] === i ? 1 : 0, 8, dt); orbit(O.x, O.y, gr, pop)
      const come = rest ? 1 : seg(tau, wait, wait + 40); el.__full = false
      f0 = F.ok ? f0 || S.t : 0; plain(F.dead || rest || (f0 && S.t - f0 > 0.25) ? 0 : Math.round(seg(tau, wait + 6, wait + 30) * 50) / 50)
      if (F.dead) { el.classList.add('nogl'); p.style.background = '#F4EBDC'; p.style.opacity = rest ? 1 : seg(tau, wait + 4, wait + 30); return } if (!F.poll()) return
      const cm = seg(tau, wait + 26, wait + 46)
      el.__full = come >= 1; F.draw({ come, feet: 1, dusk: 1, day: 1, dolly: 0, code: 1, word: 0, px: S.cx === undefined || S.coarse ? -999 : (S.cx - S.ox) / S.z, py: S.cy === undefined || S.coarse ? -999 : (S.cy - S.oy) / S.z, near: S.t - S.moved < 6 ? 1 : 0.25, hot: [act ? PID[act.id] : sv.a[sv.last] ? PID[sv.a[sv.last].id] : 0, sv.hot], calm: [0, 0, rest ? 1 : cm, ...sv.a.map(q => clamp(q.in))], globe: gr > 1 ? { x: O.x, y: O.y, r: gr, lon: G.lon, lat: G.lat, night: 0 } : null })
    },
  }
})
