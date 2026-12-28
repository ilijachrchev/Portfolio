import { after, S, fontsReady, job, clamp, lerp, seg, E, vhs, goTo } from './core.js'
import { cityYear } from './city.js'
import { ZAV } from './cityplan.js'
import { M4 } from './kit.js'
import { pole } from './places.js'
import { mono, BOARDS, post, line } from './way.js'
import { shell, DR0, XA, dayAt, track3, hermite, lay } from './townkit.js'
import * as BB from './boards.js'
import { CREAM as PAPER } from './band.js'

// The second town: nobody turns off the avenue. The projects stand on big boards beside the road, each one built differently, and each one opens
// when we come close. One stops in front of it, looks at it and uses it while the traffic goes by, and drives on. The last board hangs from an airship.
const HOLD = 0.92, N = 5, NEAR = 3.3, SEC = [1.15, 1.45, 1.7, 1.75, 0.4] // how long each one takes to open
const PH = 2560, TH = 1536 + PH // the painted sheet
const WORDS = [{ c: '#1D3BFF', ink: '#F4EBDC', wide: ['SendWise AI'], tall: ['Send', 'Wise', 'AI'], s: '', low: true }, { c: '#7E1431', ink: '#F4EBDC', wide: ['Who did it?'], tall: ['Who', 'did', 'it?'], s: 'AI Detective' }, { c: '#D9E1FF', ink: '#1D3BFF', wide: ['Can you see me?'], tall: ['Can', 'you see', 'me?'], s: 'Underwater visibility' }, { c: '#F2E6CF', ink: '#0B1437', wide: ['Help wanted'], tall: ['Help', 'wanted'], s: 'Open source' }, { c: '#0B1437', ink: '#F4EBDC', wide: ['Through the clouds'], tall: ['Through', 'the', 'clouds'], s: 'NASA Space Apps' }]
const sheets = wide => WORDS.map((_, i) => { const [x, y, w, h] = wide ? [0, i * 350, 1024, 350] : [(i % 2) * 512, Math.floor(i / 2) * 640, 512, 640], U = (a, b) => [a / 1024, (1536 + b) / TH]; return { x, y, w, h, asp: (w - 4) / (h - 4), u: [...U(x + 2, y + 2), ...U(x + w - 2, y + h - 2)], plain: [...U(x + 5, y + 5), ...U(x + 13, y + 13)] } })
const SM = wide => (wide ? 1750 : 1920), smallAt = (i, wide) => [(i % 2) * 512, SM(wide) + Math.floor(i / 2) * 300, 512, 300]

export function boardsTown(el, it) {
  const live = it.live, calm = S.reduced || !live, K = shell(el, it, live), { open, cv, pages, yp } = K; let W = 1, H = 1, asp = 1.6, fov = 0.86, wide = true, B = [], M = [], legs = [], hold = [], END = 14, now = null, built = 0, shape = 0, hit = -1, frame = 0, posts = [], painted = false, pics = null, font = false
  const op = [0, 0, 0, 0, 0], o_ = { op, fly: 0 }, PX = []

  // ---- the way: straight on, and in front of every board one stands still and looks at it
  const plan = () => {
    legs = []; hold = []; let v = DR0
    for (let i = 0; i < N; i++) {
      const b = B[i], a = i ? B[i - 1] : null, x0 = a ? a.eye[0] : XA, x1 = b.eye[0], lift = 13.2, P = [], n = Math.ceil((x1 - x0) / 0.06)
      for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), out = a ? 1 - E.ioS(clamp((x - x0) / 1.35)) : 0, outY = a ? 1 - E.ioS(clamp((x - x0) / 2.4)) : 0, inn = b.sky ? 0 : E.ioS(clamp((x - x1 + 2.8) / 2.8)), innY = b.sky ? E.ioS(clamp((x - lift) / (x1 - lift))) : E.ioS(clamp((x - x1 + 3.6) / 3.6)); P.push([x, ZAV + (a ? (a.eye[2] - ZAV) * out : 0) + (b.eye[2] - ZAV) * inn, 0.70 + (a ? (a.eye[1] - 0.70) * outY : 0) + (b.eye[1] - 0.70) * innY]) }
      const tr = track3(P), len = tr.len, L = [], add = (s, sp) => L.push([s, sp]); if (a) add(1.5, 5.6); let end = b.sky ? [[2.2, 11], [1.2, 5]] : [[2.4, 9.2], [1.25, 4.3]], mid = len - (a ? 1.5 : 0) - end[0][0] - end[1][0]; if (b.sky) { const c = P.findIndex(p => p[0] > lift), g = track3(P.slice(0, c)).len - 1.5; add(g * 0.5, 16.5); add(g * 0.5, 16.5); add(mid - g, 12.5) } else if (mid > 0.2) { add(mid * 0.5, 17); add(mid * 0.5, 17) } L.push(...end)
      if (!wide && a) L.forEach((q, j) => { if (j && j < L.length - (b.sky ? 3 : 2)) q[1] *= i > 2 ? 0.42 : 0.62 }) // slower on a phone, there is something to read on the way
      const Q = [[0, 0]]; for (const [s, sp] of L) { const p = Q[Q.length - 1]; Q.push([p[0] + s / sp, p[1] + s]) } const k = len / Q[Q.length - 1][1]; Q.forEach(p => { p[1] *= k }); const T = Q[Q.length - 1][0]
      legs.push({ i, v0: v, T, tr, s: mono(Q, a ? 2.4 : 17.7, 0), a, b, lift }); v += T; hold.push([v, v + HOLD]); v += HOLD
    }
    legs.push({ i: N, fin: true, a: B[N - 1], v0: v, T: 1.55 }); v += 1.55; END = v
  }
  const where = v => { for (let k = 0; k < N; k++) if (v >= hold[k][0] && v < hold[k][1]) return { hold: k, u: (v - hold[k][0]) / HOLD }; let L = legs[0]; for (const q of legs) if (v >= q.v0) L = q; const t = clamp(v - L.v0, 0, L.T); return L.fin ? { L, u: t / L.T } : { L, u: t / L.T, t, s: L.s(t) } }
  // A phone sees only a thin slice of the road, so whatever has words on it leaves the picture long before it can be read. There the camera turns to the next
  // board while it is still far, and zooms until the board fills most of the width. On a wide screen it only glances at the small ones. The nearest one wins
  const pillar = (p, add) => { const x = 0, z = ZAV - 1.36, D = x - p[0], l = Math.hypot(D, z - p[1]) || 1; if (D > 0.6 && D < 5) add(x, 0.56, z, 0.62, [D / l, 0, (z - p[1]) / l], E.ioS(clamp((4 - D) / 0.9)) * E.ioS(clamp((D - 0.9) / 0.7))) } // the round one at the corner
  const glance = (L, p, s) => {
    const { a, b } = L, T = [], go = a ? E.ioS(clamp((s - 1.0) / 1.5)) : E.ioS(clamp(s / 1.6)), add = (x, y, z, w, n, k) => { const dx = x - p[0], dz = z - p[1], l = Math.hypot(dx, dz) || 1, f = Math.abs(n[0] * dx + n[2] * dz) / l; T.push({ yaw: Math.atan2(dz, dx), up: (y - p[2]) / l, fov: clamp(2 * Math.atan(w * f / 2 / l / 0.80 / asp), 0.40, fov), k: k * go }) }
    if (!b.sky && !wide) add(b.x, b.cy, b.z, b.w, b.n, E.ioS(clamp((11 - b.x + p[0]) / 3)))
    for (let i = posts.length - 1; i >= 0; i--) { const q = posts[i], D = q.x - p[0], n0 = i === 1 ? 4.4 : 9.4, n1 = i === 1 ? 1.5 : 3; if (!i && !wide) pillar(p, add); if (D > 0.5 && D < 10 && (b.sky || q.x < b.x)) add(q.x, q.y + q.h / 2, q.z, q.w, q.n, E.ioS(clamp((n0 - D) / n1)) * E.ioS(clamp((D - (i ? 1.3 : 0.75)) / (i ? 1.5 : 0.9))) * (wide ? 0.42 : 1)) }
    return T
  }
  const day_ = x => (x < 13.2 ? dayAt(x) : lerp(dayAt(13.2), 0.985, clamp((x - 13.2) / 7.5)))
  const route = (v, small, asp_, look) => {
    const q = now || where(v), h = q.hold, L = q.L, O = { fov, op, time: S.t, fly: 0, sunz: 1 }; O.holes = holes(q)
    const world = (x, z, yaw, day) => { const fx = Math.cos(yaw), fz = Math.sin(yaw); return { day, windows: seg(day, 0.56, 0.95) * 0.8, from: x - 2.6, to: x + 17, shadow: [x + fx * 5.2, 0, z + fz * 5.2, 10.5, 9.5], x } }, sky = x => ({ from: x - 5, to: 40, shadow: [x + 7, 0, 0, 16, 11], fog: 0.020 })
    if (h !== undefined) { const b = B[h], f = [-b.n[0], 0, -b.n[2]], x = b.eye[0]; return { ...O, eye: b.eye, aim: b.eye.map((k, j) => k + f[j] * 9), ...world(x, b.eye[2], b.yaw, day_(x)), ...(b.sky ? sky(x) : {}) } }
    if (L.fin) { const u = q.u, a = L.a.eye, OV = Y.over(asp_, small), e = E.ioS(u), A9 = [a[0] + 9, a[1], a[2]], N_ = [OV.eye[0] + 1, OV.eye[1] - 1.2, OV.eye[2] - 0.5, ...OV.aim, OV.fov, small ? 0 : 0.10, small ? -0.16 : 0.02], k = hermite([[0, [...a, ...A9, fov, 0, 0]], [0.14, [a[0] + 0.5, a[1] + 0.20, a[2], a[0] + 9.4, a[1] - 0.9, a[2] - 0.7, fov, 0, 0]], [0.32, [a[0] + 3.6, a[1] + 0.7, 0.5, a[0] + 9.6, 2.6, -3.6, fov, 0, 0]], [0.52, [a[0] + 10.0, a[1] + 1.9, 3.4, a[0] + 5.6, 1.8, -4.6, 0.82, 0.01, 0]], [0.75, [a[0] + 19.5, a[1] + 5.0, 9.0, 19.2, 2.4, -2.4, 0.64, small ? 0 : 0.05, small ? -0.08 : 0.01]], [1, N_]], u); void e
      const w = seg(u, 0.85, 1), dx = k[3] - k[0], dz = k[5] - k[2], an = Math.atan2(dz, dx) + look[0] * 0.10 * w, R = Math.hypot(dx, dz); return { ...O, fly: seg(u, 0.02, 0.70), eye: k.slice(0, 3), aim: [k[0] + Math.cos(an) * R, k[4] - look[1] * 1.0 * w, k[2] + Math.sin(an) * R], fov: k[6], pan: [k[7], k[8]], near: lerp(0.05, 1, seg(u, 0.5, 0.9)), day: lerp(0.985, 1, u), windows: lerp(0.78, 1, seg(u, 0.30, 0.86)), fog: lerp(0.020, 0.0095, seg(u, 0.1, 0.7)), air: 0, wild: 1 - seg(u, 0.55, 0.9), south: 1 - seg(u, 0.25, 0.60), shadow: [lerp(a[0] + 7, 0, u), 0, 0, lerp(16, 38, u), lerp(11, 17, u)], from: lerp(a[0] - 5, -40, seg(u, 0.05, 0.4)), to: 40, x: 30 } }
    const { tr, a, b } = L, s = q.s, p = tr.at(s), rest = tr.len - s, C = [b.x, b.cy, b.z], dx = C[0] - p[0], G = glance(L, p, s), dz = C[2] - p[1], flat = Math.hypot(dx, dz), wi = b.sky ? E.ioS(clamp((p[0] - L.lift + 1.2) / 4.6)) : E.ioS(clamp((5.6 - rest) / 4.9)), wo = a ? 1 - E.ioS(clamp(s / 2.0)) : 0, lk = (1 - wi) * (1 - wo), yaw = G.reduce((q, t) => lerp(q, t.yaw, t.k), (a ? a.yaw : 0) * wo + Math.atan2(dz, dx) * wi + look[0] * 0.40 * lk), up = G.reduce((q, t) => lerp(q, t.up, t.k), (0.018 + 0.017 * seg(p[0], 0, 14)) * lk + (C[1] - p[2]) / flat * wi - look[1] * 0.20 * lk), day = day_(p[0]), r = { ...O, fov: wide ? fov : G.reduce((q, t) => lerp(q, t.fov, t.k), fov), eye: [p[0], p[2], p[1]], aim: [p[0] + Math.cos(yaw) * 9, p[2] + up * 9, p[1] + Math.sin(yaw) * 9], ...world(p[0], p[1], yaw, day) }
    if (b.sky) { const c = clamp((p[0] - L.lift) / (b.eye[0] - L.lift)); if (c > 0) { const e = seg(c, 0, 0.6), k = sky(p[0]); r.from = lerp(p[0] - 2.6, k.from, e); r.to = lerp(p[0] + 17, 40, e); r.fog = lerp(0.026, 0.020, e); r.shadow = r.shadow.map((n, j) => lerp(n, k.shadow[j], e)); r.air = 1 - seg(c, 0.1, 0.4); r.mist = [0.92 * seg(c, 0.28, 0.52, E.ioS) * (1 - seg(c, 0.55, 0.84, E.ioS)), 0.2 + c * 1.7, seg(day, 0.6, 0.85), 0] } }
    return r
  }
  const holes = q => { const L = []; for (let i = 0; i < N; i++) if (PX[i] && M[i]) L.push(...M[i].hole(op[i], S.t, { op, fly: q.L && q.L.fin ? seg(q.u, 0.02, 0.70) : 0 })); return L }

  // ---- what is painted
  const paint = ({ g, y0, put }) => {
    const R = sheets(wide); R.forEach((r, i) => { const w = WORDS[i], y = y0 + r.y, L = (wide ? w.wide : w.tall).map(t => t.toUpperCase()), cx = r.x + r.w / 2; g.fillStyle = w.c; g.fillRect(r.x, y, r.w, r.h); g.fillStyle = w.ink; g.textAlign = 'center'; let fs = 400; g.font = `${fs}px Tanker, Impact, sans-serif`; const mw = Math.max(...L.map(t => g.measureText(t).width)); const sm = w.s ? (wide ? 58 : 60) : 0, room = r.h - (wide ? 36 : 56) - sm - (w.low ? (wide ? 118 : 120) : 0); fs = Math.min(fs * (r.w - (wide ? 40 : 44)) / mw, room / (0.86 + (L.length - 1) * 0.94)); g.font = `${fs}px Tanker, Impact, sans-serif`; const cap = g.measureText('H').actualBoundingBoxAscent / fs, hh = fs * (cap + (L.length - 1) * (cap + 0.09)), top = y + (wide ? 18 : 28) + (room - hh) / 2 + sm; L.forEach((t, k) => g.fillText(t, cx, top + fs * cap + k * fs * (cap + 0.09))); if (sm) { g.font = `600 ${wide ? 40 : 38}px Geist, system-ui, sans-serif`; g.fillText(w.s, cx, top - (wide ? 22 : 24)) } g.textAlign = 'left' })
    BOARDS.forEach((b, i) => { const [x, yy, w0, h0] = smallAt(i, wide), y = y0 + yy, c = b.ink || '#F4EBDC'; g.fillStyle = b.c; g.fillRect(x, y, w0, h0); g.fillStyle = c; g.textAlign = 'left'; g.globalAlpha = 0.85; g.font = '500 22px Geist, system-ui, sans-serif'; g.fillText(b.k, x + 26, y + 44); g.globalAlpha = 1; const big = b.pic < 0; let fs = big ? 132 : 74; g.font = `${fs}px Tanker, Impact, sans-serif`; const m = Math.max(...b.t.map(q => g.measureText(q.toUpperCase()).width)), bw = big ? 460 : 236; fs = Math.min(fs, fs * bw / m); g.font = `${fs}px Tanker, Impact, sans-serif`; b.t.forEach((q, j) => g.fillText(q.toUpperCase(), x + 26, y + 60 + fs * 0.80 + j * fs * 0.90)); g.font = '600 22px Geist, system-ui, sans-serif'; b.l.forEach((q, j) => line(g, q, x + 26, y + h0 - 26 - (b.l.length - 1 - j) * 28)); if (b.pic >= 0 && pics) { const s = 270 / 480; g.drawImage(pics, (b.pic % 2) * 480, Math.floor(b.pic / 2) * 276, 480, 276, x + 236, y + 40, 480 * s, 276 * s) } })
    void put
  }
  let Y = calm ? null : cityYear(cv, { parts: [], clear: (x, z, r) => BB.free(x, z, r), signs: [], route, sunz: 1, paintH: PH, paint }), Yc = calm ? cityYear(cv, {}) : null, draw = o => (Y || Yc).draw({ ...o, v: Y ? Math.min(vNow, END) : 0 }); let vNow = 0
  const letter = () => { if (!font || !built || painted === (wide ? 'wide' : 'tall')) return; const again = !!painted; painted = wide ? 'wide' : 'tall'; (Y || Yc).letter(again) } // the boards have another shape in a narrow window, and so has the sheet with their pictures
  if (Y) { const m = new Image(); Promise.all([fontsReady, after().then(() => { m.src = open.dataset.pics; return m.decode() }).then(() => { pics = m }).catch(() => {})]).then(() => { font = true; letter() }) } else fontsReady.then(() => Yc.letter())

  const build = () => {
    const id = ++shape; wide = asp >= 1; B = [...Array(N)].map((_, i) => BB.boardAt(i, asp, fov)); posts = [post(0, -1.9, 1), post(2, 3.2, 1), post(3, 12.85, 1)]; plan(); if (live) el.style.height = vhs((END + 1) * 100); const R = sheets(wide), L = [], U = i => { const [x, y, w, h] = smallAt(i, wide); return { u: [(x + 2) / 1024, (1536 + y + 2) / TH, (x + w - 2) / 1024, (1536 + y + h - 2) / TH] } }, made = []
    job((function* () { for (let i = 0; i < N; i++) { if (id !== shape) return; made[i] = BB.bigBoard(i, B[i], R[i]); L.push(...made[i].parts); yield } for (const p of posts) { L.push({ mesh: pole(p.w, p.h, p.y), m: p.m, at: [p.x, p.z], far: 24 }, { mesh: BB.sign(p, U(p.b)), m: p.m, at: [p.x, p.z], far: 24 }) } yield; const c = [0.0, ZAV - 1.36]; L.push(...BB.column(M4.of({ x: c[0], z: c[1] }), U(1), c[0], c[1])) })(), 'boards').then(() => { if (id === shape && Y) { M = made; Y.town.parts = L; letter() } })
  }
  // the messenger gets smaller letters when there is little room for it
  const chatSize = () => { const g = pages.find(q => q.kind === 'chat'), w = g && g.s.querySelector('.win'); if (!w) return; w.style.fontSize = ''; if (calm || !Y) return; K.fit(g, S.vh * BB.COVER); const h = g.s.offsetHeight - (getComputedStyle(g.panel).position === 'absolute' ? g.panel.offsetHeight : 0) - 34; if (S.vw > 820) w.style.fontSize = clamp((h - 36) / 14.2, 11.5, Math.min(20, Math.max(15, S.vw * 0.0113))).toFixed(1) + 'px' }
  const size = () => { if (!K.size()) return; W = K.W; H = K.H = calm && live || !Y ? Math.min(K.H, S.vh) : K.H; const a = W / H; fov = S.vw < 821 ? 1.0 : 0.86; (Y || Yc).size(W, H); if (Y && (Math.abs(a - asp) > 0.012 || !built)) { asp = a; built = 1; build(); if (!painted) letter() } asp = a; chatSize(); K.toys(calm || !Y ? S.vh : S.vh * BB.COVER); if (!Y && !live) Yc.warm() }

  // What costs a moment (a new 3D picture) happens while the page stands still, one after the other, a few screens before anybody comes by. Whoever
  // scrolls without a stop gets it at the last moment. With a mouse everything is awake once the drive begins: a new one on the way would stop the picture.
  let woke = -9; const want = (k, g, near, must) => { if (K.is(k)) { K.wake(k, g, near || must); return } if (must || (near && S.calm > 0.3 && S.t - woke > 0.5)) { woke = S.t; K.wake(k, g, true) } }
  const rouse = v => { if (!Y) return; want('town', Y, v > -5.5 && v < END + 1.6, v > -2.4 && v < END + 1.4); const all = !S.coarse && v < END + 1; pages.forEach((q, i) => { const [a, b] = hold[i] || [99, 99]; if (all) want('p' + i, q.toy, v > -3, v > -0.7 + i * 0.25); else { const on = v > a - 1.3 && v < b + 0.5; want('p' + i, q.toy, on, on) } if (all && K.is('p' + i)) K.early(q, v < a - 0.6) }) }

  // ---- press a board to go there
  const goHold = (i, o = {}) => K.go(it.top + (hold[i][0] + 0.10) * S.vh, o); K.stops.forEach((b, i) => b.addEventListener('click', () => goHold(i)))
  const point = (x, y) => { const r = Y && Y.town.ray(x, y); if (!r || !now || !now.L || now.L.fin) return -1; let best = 1e9, k = -1; const test = (id, A, Bq, D, n, far) => { const dn = r.d[0] * n[0] + r.d[1] * (n[1] || 0) + r.d[2] * n[2]; if (dn > -0.05) return; const t = ((D[0] - r.e[0]) * n[0] + (D[1] - r.e[1]) * (n[1] || 0) + (D[2] - r.e[2]) * n[2]) / dn; if (t < 0.2 || t > far || t > best) return; const q = [0, 1, 2].map(j => r.e[j] + r.d[j] * t), ux = [Bq[0] - A[0], Bq[2] - A[2]], u = ((q[0] - D[0]) * ux[0] + (q[2] - D[2]) * ux[1]) / (ux[0] ** 2 + ux[1] ** 2); if (u > 0 && u < 1 && q[1] > D[1] && q[1] < A[1]) { best = t; k = id } }
    posts.forEach((p, i) => { const [A, Bq, , D] = p.quad; test(10 + i, A, Bq, D, p.n, 12) }); B.forEach((b, i) => { if (i < now.L.i || !M[i]) return; const [A, Bq, D] = BB.pageAt(b, M[i], S.t, { op, fly: 0 }); test(i, A, Bq, D, b.n, b.sky ? 40 : 22) }); return k }
  if (Y) open.addEventListener('click', e => { if (e.target.closest('a,button,[data-page]')) return; K.aim(e); const k = point(yp.x, yp.y); if (k < 0) return; if (k < 10) return goHold(k); const u = BOARDS[posts[k - 10].b].url; if (u[0] === '#') { const w = document.querySelector('[data-ic="work"]'); w && w.__ic && goTo(w.__ic.top, { duration: 2.2 }) } else window.open(u, '_blank', 'noopener') })

  let snap = false // for tests: everything is where it is going to, or as far as somebody says
  const tick = () => {
    const y = live ? it.rel : 0, v = y / S.vh; vNow = v; if (live && it.known) rouse(v); if (!it.vis) return
    if (Y && Y.dead) { K.rest(); Yc = Y; Y = null; K.flat(); return }
    now = Y && v >= DR0 && legs.length ? where(Math.min(v, END)) : null; const H_ = now && now.hold !== undefined ? now.hold : -1, L = now && now.L, cur = H_ >= 0 ? H_ : L ? L.i : 0, rest = H_ >= 0 ? 0 : L && !L.fin ? L.tr.len - now.s : 99
    // open and shut, at the speed of the thing itself
    if (Y) for (let i = 0; i < N; i++) { const to = !now ? 0 : i < cur ? 1 : i === cur && rest < (i === 4 ? 6 : NEAR) ? 1 : 0; if (snap) op[i] = Array.isArray(snap) ? snap[i] : to; else op[i] = to ? Math.min(1, op[i] + S.dt / SEC[i]) : Math.max(0, op[i] - S.dt / (SEC[i] * 0.55)); PX[i] = !!now && op[i] > 0.004 && (i === cur || (L && i === cur - 1 && (L.fin ? now.u < 0.62 : now.s < 3.2))) }
    const still = H_ >= 0 && op[H_] >= 1 && /room|cave|radar/.test(pages[H_].kind); frame++; // the pages with a 3D toy get more of the graphics card. the others keep the full pace, a change of pace stops the screen for a moment
    if (!(still && frame & 1) || !Y) K.front(v, y, Y, o => draw({ ...o, dt: still ? S.dt * 2 : undefined }), Y || Yc); if (!Y) { if (live) K.still(v, Yc); return }
    if (cv.__h !== (H_ >= 0)) { cv.__h = H_ >= 0; cv.style.pointerEvents = H_ >= 0 ? 'none' : 'auto' }
    const k = yp.on && H_ < 0 && L ? point(yp.x, yp.y) : -1; if (k !== hit) { hit = k; open.style.cursor = k >= 0 ? 'pointer' : '' }
    // the pages lie on their boards
    pages.forEach((g, i) => {
      const on = !!(PX[i] && M[i] && Y.town.cam), w = g.s.offsetWidth_ || (g.s.offsetWidth_ = g.s.offsetWidth), h = g.s.offsetHeight_ || (g.s.offsetHeight_ = g.s.offsetHeight); if (!on) { K.vis(g, false); return }
      const Q = BB.pageAt(B[i], M[i], S.t, { op, fly: L && L.fin ? seg(now.u, 0.02, 0.70) : 0 }).map(p => Y.town.scr(p)); if (Q.every(q => q[2] < 0.03)) { K.vis(g, false); return }
      if (H_ === i) K.move(g, `translate3d(${Math.round(Q[0][0])}px,${Math.round(Q[0][1])}px,0)`, false); else K.move(g, lay(w, h, Q), true); K.vis(g, true)
      if (S.coarse && S.t - g.ptr.t > 2.5) g.ptr.on = false; const near = H_ === i ? 1 : L.i === i ? seg(rest, 2.6, 0.2) : 1, hd = H_ === i ? now.u : L.i === i ? 0 : 1; if ('near' in g.toy) g.toy.near = Math.max(near, op[i] >= 1 && rest < 1 ? 1 : 0); g.toy.tick(S.dt, g.ptr, 0.05 + hd * 0.50 + Math.sin(S.t * 0.5) * 0.012, hd)
    })
    const drive = L && !L.fin, on = drive && rest > 3.0 && (!L.a || now.s > 1.5) && !(L.b.sky && Y.x > 15.5), m = Y.at_(Y.x), fin = L && L.fin ? now.u : 0; open.classList.toggle('dark', Y.day > 0.50); K.signs(on, m, Math.min(cur, 4), seg(fin, 0.66, 0.86, E.out3), seg(fin, 0.66, 0.97, E.out3))
  }
  if (live && calm) el.classList.add('calm')
  return {
    size() { pages.forEach(q => { q.s.offsetWidth_ = q.s.offsetHeight_ = 0 }); size() }, tick, snap: v => { snap = v }, plan: () => ({ end: +END.toFixed(2), legs: legs.map(q => [q.v0, q.T].map(k => +k.toFixed(2))), hold: hold.map(q => +q[0].toFixed(2)) }), point: q => { const m = String(q).match(/^([a-z])(\d)?:(.+)$/); if (!m) return +q; const k = +m[2], u = +m[3]; return m[1] === 'h' ? hold[k][0] + u * HOLD : legs[k].v0 + u * legs[k].T },
    board: 0, near: n => { if (!n && live) K.rest() }, prep() { if (live && it.known) rouse(it.rel / S.vh) },
    tone: () => { if (!Y) return 'dark'; return Y.day > 0.50 ? 'light' : 'dark' },
    paper: () => (!Y || !(Y.go > 1.76) ? PAPER : Y.day > 0.80 ? '#171C46' : Y.day > 0.50 ? '#2B2F62' : Y.day > 0.26 ? '#BFBDE6' : '#D0D9F5'), // the sky over the town, from day to night
    reach: 4.6, flow: () => !!(Y && now && !(now.L && now.L.fin)), // the bar with the links stays away on the road and in front of a board focus: t => { const q = pages.find(c => c.s.contains(t)), b = t.closest('[data-side]'); if (!Y) return null; return q ? (hold[q.i][0] + 0.12) * S.vh : b ? (legs[3].v0 + legs[3].T * 0.5) * S.vh : null },
  }
}
