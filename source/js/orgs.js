import { S, define, clock, $, $$, clamp, lerp, damp, seg, E, vhs, canGL } from './core.js'
import { bigword, capRatio } from './word.js'

// Six conference lanyards on a rail. Every strap is a little rope simulation,
// so scrolling, throwing and bumping all come out of the same physics.
const N = 8, G = 2900, STEP = 1 / 120, HOLD = 135 // extra scroll while the rail is on screen, screen heights / 100
const FONT = 'Tanker, Impact, sans-serif'

define('orgs', (el, it) => {
  const stage = $('[data-stage]', el), cv = $('[data-ropes]', el), intro = $$('[data-in]', el), live = it.live, more = live && !S.reduced && canGL() && el.dataset.next ? 100 : 0 // more: it stays in place one screen longer, for the section that begins on top of it
  const T = bigword(stage, { max: 0.25, mid: true })
  let c = null, W = 1, H = 1, k = 1, d = 1, rail = 88, sw = 20, over = 0, small = false, acc = 0, top = 5, lx = 0, ly = 0, lv = 0, first = true, gust = 0
  const B = $$('[data-badge]', el).map((li, i) => ({
    li, i, d: li.dataset, flip: $('[data-flip]', li), sh: $('[data-sh]', li), front: $('[data-front]', li), back: $('[data-back]', li), band: $('[data-band]', li),
    X: new Float64Array(N + 1), Y: new Float64Array(N + 1), P: new Float64Array(N + 1), Q: new Float64Array(N + 1),
    peg: 0, w: 1, h: 1, rope: 1, seg: 1, arm: 1, tw: 0, tv: 0, rot: 0, turn: false, grab: null, dragged: false, hov: 0, tilt: 0, tex: null, ax: 0,
  }))
  const M = [0, 1, 1, 1, 1, 1, 1, 0.45, 0.14] // how easily each knot moves, the card is the heavy one

  const settle = b => { const a = live ? 0 : (b.i % 2 ? 1 : -1) * 0.10; for (let j = 0; j <= N; j++) { const l = j < N ? b.seg * j : b.rope + b.arm; b.X[j] = b.P[j] = b.ax + Math.sin(a) * l; b.Y[j] = b.Q[j] = rail + Math.cos(a) * l } }

  // ---- layout --------------------------------------------------------------------
  const strap = b => { // the printed ribbon, front and back
    const len = Math.ceil(b.rope * d), h = Math.ceil(sw * d), mk = dark => {
      const q = document.createElement('canvas'); q.width = len; q.height = h; const g = q.getContext('2d'); g.fillStyle = b.d.strap; g.fillRect(0, 0, len, h)
      const fs = h * 0.62; g.font = fs + 'px ' + FONT; g.textBaseline = 'alphabetic'; g.fillStyle = b.d.ink; const cap = fs * capRatio(), s = b.d.say, gap = h * 0.95, tw = g.measureText(s).width + gap
      for (let x = h * 0.7; x < len; x += tw) g.fillText(s, x, (h + cap) / 2)
      g.fillStyle = dark ? 'rgba(11,6,20,.34)' : 'rgba(11,6,20,.16)'; if (dark) g.fillRect(0, 0, len, h); else { g.fillRect(0, 0, len, h * 0.07); g.fillRect(0, h * 0.93, len, h * 0.07) }
      return q
    }
    b.tex = [mk(true), mk(false)]
  }
  const fitBand = b => { // the role is set as wide as the card
    const pad = b.w * 0.075, box = b.w - pad * 2; $$('span', b.band).forEach(s => { s.style.fontSize = '100px'; const f = Math.min(box / s.offsetWidth * 100, b.w * 0.36); s.style.fontSize = f.toFixed(2) + 'px'; s.style.lineHeight = '1'; s.style.height = (f * capRatio() + b.w * 0.028).toFixed(1) + 'px' })
  }
  const size = () => {
    W = stage.offsetWidth; H = stage.offsetHeight || S.vh; small = W < 1180 // narrow screens get full size cards and a rail that keeps moving
    if (live) el.style.height = vhs(100 + (small ? 250 : HOLD) + more)
    T.size()
    k = small ? clamp(H / 860, 0.70, 1.12) : clamp(Math.min(W / 1440, H / 760), 0.62, 1.7); const air = clamp((H - (small ? 150 : 330)) / (small ? 700 : 570), 0.45, 1)
    d = S.cap(2) * (S.quality < 0.8 ? 0.7 : 1); rail = el.__rail = W < 821 ? 86 : Math.max(74, 86 * k); sw = Math.round(20 * k)
    const pw = Math.round(W * d), ph = Math.round(H * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph } c = cv.getContext('2d')
    const mg = W < 821 ? 22 : 32, sum = B.reduce((a, b) => a + +b.d.w, 0) * 214 * k; let gap = (W - mg * 2 - sum) / (B.length - 1), x = mg
    if (gap < 8) gap = 18 * k; over = Math.max(0, mg * 2 + sum + gap * (B.length - 1) - W)
    B.forEach(b => {
      b.w = +b.d.w * 214 * k; b.h = b.w * 1.40; b.peg = x + b.w / 2; x += b.w + gap
      b.rope = lerp(54, 200, +b.d.len) * k * air; b.seg = b.rope / (N - 1); b.clip = 34 * k; b.arm = b.clip + b.h * 0.54
      b.li.style.width = b.w.toFixed(1) + 'px'; b.li.style.height = b.h.toFixed(1) + 'px'; b.li.style.setProperty('--w', b.w.toFixed(1) + 'px')
      fitBand(b); strap(b); b.ax = b.peg + pan(it.rel || 0); settle(b)
    })
    first = true
  }
  // where the rail is for a given scroll position: it runs in from the right and coasts to a stop
  const pan = y => {
    if (!live) return small ? 0 : 0
    const vh = S.vh; if (small) { const e = it.h - vh * (1 + more / 100); return lerp(W * 0.92, -over, clamp((y + vh * 0.30) / (e + vh * 0.12))) }
    const q = clamp((y + vh * 0.30) / (vh * 1.12)), e = q < 0.7 ? q * 1.18 : 0.826 + (1 - (1 - (q - 0.7) / 0.3) ** 2) * 0.174
    return (1 - e) * (W + 60) - (over ? over * seg(y, vh * 0.5, vh * HOLD / 100) : 0)
  }

  // ---- hands ---------------------------------------------------------------------
  const local = (b, x, y) => { const L = b.arm, ux = (b.X[N] - b.X[N - 1]) / L, uy = (b.Y[N] - b.Y[N - 1]) / L, px = x - b.X[N - 1], py = y - b.Y[N - 1]; return { t: (px * ux + py * uy) / L, o: px * uy - py * ux } }
  const at = e => { const r = stage.getBoundingClientRect(), z = r.width / W || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z] }
  B.forEach(b => {
    const { li } = b
    li.addEventListener('pointerdown', e => {
      if (e.button || (e.target.closest && e.target.closest('[data-link]'))) return
      const [x, y] = at(e); b.grab = { id: e.pointerId, x, y, sx: x, sy: y, ...local(b, x, y) }; b.dragged = false; li.style.zIndex = ++top; li.classList.add('held')
      try { li.setPointerCapture(e.pointerId) } catch (_) {}
    })
    li.addEventListener('pointermove', e => { const [x, y] = at(e); b.hov = 1; b.tilt = clamp(local(b, x, y).o / b.w * 2, -1, 1); const g = b.grab; if (!g || g.id !== e.pointerId) return; g.x = x; g.y = y; if (Math.hypot(x - g.sx, y - g.sy) > 7) b.dragged = true })
    const drop = () => { b.grab = null; li.classList.remove('held') }
    li.addEventListener('pointerup', drop); li.addEventListener('pointercancel', drop); li.addEventListener('lostpointercapture', drop)
    li.addEventListener('pointerleave', () => { b.hov = 0; b.tilt = 0 })
    li.addEventListener('dragstart', e => e.preventDefault())
    li.addEventListener('click', e => {
      if (e.target.closest && e.target.closest('[data-link]')) return
      if (b.dragged) { b.dragged = false; return }
      b.turn = !b.turn; b.front.inert = b.turn; b.back.inert = !b.turn; b.tv += b.turn ? 5 : -5; $('[data-turn]', li).setAttribute('aria-pressed', b.turn); li.style.zIndex = ++top
    })
    b.back.inert = true
  })

  // ---- physics -------------------------------------------------------------------
  const cap = 34 // longest move of a knot in one step, keeps wild throws stable
  const step = h => {
    for (const b of B) {
      const { X, Y, P, Q } = b, wind = Math.sin(S.t * 0.9 + b.i * 1.7) * 46 + gust
      for (let j = 1; j <= N; j++) {
        const f = j === N ? 0.9942 : 0.989; let vx = (X[j] - P[j]) * f, vy = (Y[j] - Q[j]) * f; const m = Math.hypot(vx, vy); if (m > cap) { vx *= cap / m; vy *= cap / m }
        P[j] = X[j]; Q[j] = Y[j]; X[j] += vx + wind * h * h; Y[j] += vy + G * h * h
      }
      const g = b.grab, give = g ? 1.22 : 1.012
      for (let n = 0; n < 12; n++) {
        X[0] = b.ax; Y[0] = rail
        if (g) { // the point you hold follows the finger, the strap stretches a little
          const ux = (X[N] - X[N - 1]) / b.arm, uy = (Y[N] - Y[N - 1]) / b.arm, w1 = g.t, w0 = 1 - g.t, ex = g.x - g.o * uy - (X[N - 1] * w0 + X[N] * w1), ey = g.y + g.o * ux - (Y[N - 1] * w0 + Y[N] * w1), q = 0.32 / (w0 * w0 * M[N - 1] + w1 * w1 * M[N] + 1e-6)
          X[N - 1] += ex * w0 * M[N - 1] * q; Y[N - 1] += ey * w0 * M[N - 1] * q; X[N] += ex * w1 * M[N] * q; Y[N] += ey * w1 * M[N] * q
        }
        for (let a = N - 1; a >= 0; a--) {
          const z = a + 1, L = a === N - 1 ? b.arm : b.seg, dx = X[z] - X[a], dy = Y[z] - Y[a], r = Math.hypot(dx, dy) || 1e-6, ma = M[a], mz = M[z], f = (r - L) / r / (ma + mz)
          X[a] += dx * f * ma; Y[a] += dy * f * ma; X[z] -= dx * f * mz; Y[z] -= dy * f * mz
        }
      }
      // no knot may be further from the rail than its strap allows
      for (let j = 1; j < N; j++) { const dx = X[j] - b.ax, dy = Y[j] - rail, r = Math.hypot(dx, dy), m = b.seg * j * give; if (r > m) { const f = m / r; X[j] = b.ax + dx * f; Y[j] = rail + dy * f } }
      { const dx = X[N] - X[N - 1], dy = Y[N] - Y[N - 1], r = Math.hypot(dx, dy) || 1e-6; X[N] = X[N - 1] + dx / r * b.arm; Y[N] = Y[N - 1] + dy / r * b.arm }
    }
    // cards knock into each other
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (Math.abs(a.X[N] - b.X[N]) > a.h) continue
      for (const s of [0.26, 0.74]) for (const t of [0.26, 0.74]) {
        const ta = (a.clip + a.h * s) / a.arm, tb = (b.clip + b.h * t) / b.arm, ax = lerp(a.X[N - 1], a.X[N], ta), ay = lerp(a.Y[N - 1], a.Y[N], ta), bx = lerp(b.X[N - 1], b.X[N], tb), by = lerp(b.Y[N - 1], b.Y[N], tb)
        // sideways only, so a card can knock a neighbour but never come to rest on top of it
        const dx = bx - ax, dy = by - ay, r = Math.hypot(dx, dy) || 1, m = (a.w + b.w) * 0.455; if (r >= m) continue
        const p = Math.min(5, (m - r) * 0.16) * (dx < 0 ? -1 : 1) * Math.abs(dx) / r, wa = a.grab ? 0.1 : b.grab ? 0.9 : 0.5, pa = p * wa, pb = p * (1 - wa), soft = 0.80 // most of the push is lost, like two real cards
        a.X[N] -= pa; a.P[N] -= pa * soft; b.X[N] += pb; b.P[N] += pb * soft
      }
    }
  }
  // cards that swing past knock against the letters behind them
  const brush = () => {
    for (const b of B) {
      const sp = b.X[N] - (b.px === undefined ? b.X[N] : b.px); b.px = b.X[N]; if (Math.abs(sp) < 3) continue
      const foot = lerp(b.Y[N - 1], b.Y[N], (b.clip + b.h) / b.arm), f = clamp(sp * 1.2, -24, 24)
      T.L.forEach(l => { if (Math.abs(l.hx - b.X[N]) < (l.w + b.w) * 0.42 && foot > l.hy - l.h * 0.42) { l.vx += f; l.vr += f * 0.8; l.vy -= Math.abs(f) * 0.6 } })
    }
  }

  // ---- drawing -------------------------------------------------------------------
  const pt = (b, t) => { // smooth curve through the knots
    const f = clamp(t, 0, 1) * (N - 1), i = Math.min(N - 2, f | 0), u = f - i, { X, Y } = b, a = Math.max(0, i - 1), e = Math.min(N - 1, i + 2), u2 = u * u, u3 = u2 * u
    const m = (p, q, r, s) => 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u2 + (3 * q - p - 3 * r + s) * u3); return [m(X[a], X[i], X[i + 1], X[e]), m(Y[a], Y[i], Y[i + 1], Y[e])]
  }
  const ribbon = (b, side) => {
    const tex = b.tex[side > 0 ? 1 : 0], K = Math.abs(b.tw) > 0.45 ? 72 : 24, spread = sw * 0.62, lift = side > 0 ? sw * 0.34 : 0; let [x0, y0] = pt(b, 0); x0 += side * spread; y0 -= lift
    for (let s = 0; s < K; s++) {
      const t1 = (s + 1) / K, tm = (s + 0.5) / K, co = Math.cos(b.tw * tm), c1 = Math.cos(b.tw * t1); let [x, y] = pt(b, t1), nx = pt(b, Math.max(0, t1 - 0.04)), ax = x - nx[0], ay = y - nx[1], al = Math.hypot(ax, ay) || 1
      const o = side * spread * (1 - t1) * c1; x += ay / al * o; y -= ax / al * o; const dx = x - x0, dy = y - y0, l = Math.hypot(dx, dy); if (l < 0.01) continue
      const ca = dx / l, sa = dy / l, hh = sw * Math.max(0.14, Math.abs(co)), sx = s / K * tex.width, sl = tex.width / K
      c.setTransform(ca * d, sa * d, -sa * d, ca * d, x0 * d, y0 * d); c.drawImage(co < 0 ? b.tex[0] : tex, sx, 0, Math.min(sl + 1, tex.width - sx), tex.height, -0.4, -hh / 2, l + 1, hh); x0 = x; y0 = y
    }
  }
  const draw = () => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(d, 0, 0, d, 0, 0)
    const on = B.filter(b => b.ax > -b.w && b.ax < W + b.w), th = 10 * k, sx = 13 * k, sy = 18 * k
    c.fillStyle = c.strokeStyle = 'rgba(34,5,13,.34)'; c.fillRect(0, rail - th / 2 + sy, W, th); c.lineWidth = sw * 1.5; c.lineJoin = 'round'
    on.forEach(b => { c.beginPath(); for (let j = 0; j <= 10; j++) { const [x, y] = pt(b, j / 10); j ? c.lineTo(x + sx, y + sy) : c.moveTo(x + sx, y + sy) } c.stroke() })
    on.forEach(b => ribbon(b, -1)); c.setTransform(d, 0, 0, d, 0, 0)
    c.fillStyle = '#F4EBDC'; c.fillRect(0, rail - th / 2, W, th); c.fillStyle = 'rgba(34,5,13,.22)'; c.fillRect(0, rail + th / 2 - 3 * k, W, 3 * k)
    on.forEach(b => {
      ribbon(b, 1)
      // crimp, ring and hook
      c.setTransform(d, 0, 0, d, 0, 0); c.translate(b.X[N - 1], b.Y[N - 1]); c.rotate(b.rot); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#0B1437'; c.fillStyle = '#FFFFFF'; const f = Math.max(0.35, Math.abs(Math.cos(b.tw)))
      c.lineWidth = 6.4; c.beginPath(); c.ellipse(0, 15, 6.5 * f, 7.5, 0, 0, 7); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.8; c.stroke()
      c.strokeStyle = '#0B1437'; c.lineWidth = 2.2; c.beginPath(); c.roundRect(-5.5 * f, 19, 11 * f, 19, 5 * f); c.fill(); c.stroke()
      c.beginPath(); c.roundRect(-13.5 * f, -5, 27 * f, 15, 3); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-7 * f, 2.5); c.lineTo(7 * f, 2.5); c.stroke()
    })
  }

  const up = clock([[0, 1, 0.7, 0.45]])
  return {
    size, anchor: () => (small ? S.vh * 0.12 : S.vh * 1.02), focus: t => { if (!small) return S.vh * 1.02; const b = B.find(x => x.li.contains(t)), e = it.h - S.vh * (1 + more / 100); return b ? clamp((W * 0.92 - (W / 2 - b.peg)) / (W * 0.92 + over), 0, 1) * (e + S.vh * 0.12) - S.vh * 0.30 : null }, board: 0,
    tick(q) {
      if (!q.vis || !c) return
      const y = live ? q.rel : 0, vh = S.vh, dt = S.dt
      const p = live ? clamp((y + vh * 0.72) / (vh * 0.88)) : 1
      const pp = up(p); T.tick(pp)
      intro.forEach((n, i) => { const a = seg(pp, 0.5 + i * 0.07, 0.93 + i * 0.05, E.out4); n.style.transform = `translate3d(0,${((1 - a) * 110).toFixed(1)}%,0)` })
      // the page itself shakes the rail a little
      const v = live ? S.v : 0, jolt = clamp((v - lv) * 0.0016, -3, 3); lv = v; gust = damp(gust, clamp(v * 0.10, -260, 260), 6, dt)
      const off = pan(y), pvx = (S.cx || 0) - lx, pvy = (S.cy || 0) - ly; lx = S.cx || 0; ly = S.cy || 0
      B.forEach(b => {
        // the rail carries the cards along, only part of its speed turns into swing
        const nx = b.peg + off, go = nx - b.ax, swing = clamp(go * 0.20, -13, 13), car = go - swing; b.ax = nx
        if (first) settle(b); else if (go) for (let j = 1; j <= N; j++) { b.X[j] += car; b.P[j] += car }
        if (Math.abs(jolt) > 0.2) for (let j = 2; j <= N; j++) b.Q[j] += jolt * j / N
        if (b.hov && !b.grab && !S.coarse) { b.X[N] += clamp(pvx * 0.05, -2.4, 2.4); b.Y[N] += clamp(pvy * 0.02, -1, 1) }
      })
      first = false
      if (S.reduced) B.forEach(settle); else { acc = Math.min(acc + dt, 0.05); while (acc >= STEP) { step(STEP); acc -= STEP } brush() }
      B.forEach(b => {
        const r = -Math.atan2(b.X[N] - b.X[N - 1], b.Y[N] - b.Y[N - 1]); let dr = r - b.rot; if (dr > 3) dr -= 6.283; if (dr < -3) dr += 6.283; b.rot = r
        const goal = (b.turn ? Math.PI : 0) + (b.grab ? 0 : b.tilt * 0.30) + (S.reduced ? 0 : Math.sin(S.t * 0.7 + b.i * 2.1) * 0.10)
        if (S.reduced) b.tw = goal; else { b.tv += (-(b.tw - goal) * 64 - b.tv * 7.5) * dt + clamp(dr, -0.2, 0.2) * 9; b.tw += b.tv * dt }
        const vis = b.ax > -b.w * 1.6 && b.ax < W + b.w * 1.6; if (vis !== b.vis) { b.vis = vis; b.li.style.visibility = vis ? 'visible' : 'hidden' } if (!vis) return
        const s = Math.sin(-r), co = Math.cos(r), a = b.clip - 13 * k, x = b.X[N - 1] + s * a - co * b.w / 2, yy = b.Y[N - 1] + co * a - Math.sin(r) * b.w / 2
        b.li.style.transform = `translate3d(${x.toFixed(2)}px,${yy.toFixed(2)}px,0) rotate(${r.toFixed(4)}rad)`
        b.flip.style.transform = `rotateY(${b.tw.toFixed(4)}rad)`
        const ox = 13 * k, oy = 18 * k; b.sh.style.transform = `translate3d(${(ox * co + oy * Math.sin(r)).toFixed(1)}px,${(oy * co - ox * Math.sin(r)).toFixed(1)}px,0) scaleX(${Math.max(0.05, Math.abs(Math.cos(b.tw))).toFixed(3)})`
      })
      draw()
    },
  }
})
