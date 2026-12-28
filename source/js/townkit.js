import { S, clock, goTo, $, $$, clamp, lerp, seg, E, caps, remeasure } from './core.js'
import { bigword, capRatio, ink } from './word.js'
import { TOTAL, DAYS, DATES, dayName } from './year.js'
import { radarToy } from './toys.js'
import { roomToy } from './room.js'
import { chatToy } from './chat.js'
import { EXTRA } from './onecard.js'
import { wallToy } from './bricks.js'

// What the second and the third town have in common: the title over the calendar, the month we are in, the plan of the way, the windows at the end,
// the pages of the projects and the toys on them
export const TOY = { radar: radarToy, chat: chatToy, room: roomToy, cave: EXTRA.cave, wall: wallToy }
export const DR0 = 2.05, XA = -32.6
export const dayAt = x => (x < -3 ? 0 : x < 6 ? lerp(0, 0.30, (x + 3) / 9) : x < 12 ? lerp(0.30, 0.52, (x - 6) / 6) : x < 17.5 ? lerp(0.52, 0.76, (x - 12) / 5.5) : lerp(0.76, 0.93, clamp((x - 17.5) / 3.1)))
// a way through the air: points close together, asked by length
export const track3 = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(...P[i].map((v, k) => v - P[i - 1][k]))); const n = P.length, T = L[n - 1]; return { len: T, at(s) { s = clamp(s, 0, T); let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= s ? a = m : b = m } const f = (s - L[a]) / (L[b] - L[a] || 1); return P[a].map((v, k) => lerp(v, P[b][k], f)) } } }
export const hermite = (K, v) => { let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1] || a, n = K[i + 2] || b, h = b[0] - a[0], t = clamp((v - a[0]) / h), t2 = t * t, t3 = t2 * t; return a[1].map((q, k) => { const m0 = (b[1][k] - p[1][k]) / Math.max(1e-6, b[0] - p[0]) * h, m1 = (n[1][k] - a[1][k]) / Math.max(1e-6, n[0] - a[0]) * h; return (2 * t3 - 3 * t2 + 1) * q + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[1][k] + (t3 - t2) * m1 }) }
// a flat page laid into the town exactly: corners top left, top right, bottom left as [x, y, depth] from the camera
export const lay = (w, h, [A, B, D]) => { const H = ([x, y, d]) => [x * d, y * d, d], a = H(A), b = H(B), c = H(D), m = [0, 1, 2].map(i => [(b[i] - a[i]) / w, (c[i] - a[i]) / h, a[i]]), k = 1 / Math.max(a[2], b[2], c[2], 1e-3), f = v => +(v * k).toFixed(9); return `matrix3d(${f(m[0][0])},${f(m[1][0])},0,${f(m[2][0])},${f(m[0][1])},${f(m[1][1])},0,${f(m[2][1])},0,0,1,0,${f(m[0][2])},${f(m[1][2])},0,${f(m[2][2])})` }

export function shell(el, it, live) {
  const open = $('[data-open]', el), cv = $('[data-year]', open), intro = $$('[data-in]', open), months = $$('[data-col]', open), sum = $('[data-sum]', open), nb = $('.open-n', open), tip = $('[data-tip]', open), tn = $('b', tip), td = $('span', tip), hud = $('[data-hud]', open), hudM = $('b', hud), hudN = $('span', hud), last = $('[data-last]', open), lastN = $('[data-lit]', last), stops = $$('[data-stop]', open), maps = $('[data-map]', open)
  const pages = $$('[data-page]', el).map((s, i) => ({ s, i, kind: s.dataset.kind, card: $('[data-card]', s), panel: $('[data-panel]', s), area: $('[data-area]', s), title: $('[data-fit]', s), toy: null, ptr: { x: 0.5, y: 0.5, on: false, t: -9 }, show: null, tf: '' }))
  const T = bigword(open, { max: 0.36 }); T.L.forEach(l => { l.el.dataset.c = l.el.textContent })
  const PER = (() => { const a = Array(12).fill(0); DAYS.forEach((c, i) => { if (DATES[i]) a[DATES[i].getUTCMonth()] += c }); return a })()
  const yp = { on: false, x: 0, y: 0, hit: -1, t: -9 }, up = clock([[0, 1, 0.7, 0.45]]), city = clock([[0.03, 0.82, 1.4, 0.3]]); let gone = false, mon = -2, litN = -1, shownSum = -1, keep = [0, 0], W = 1, H = 1
  pages.forEach(q => { const a = q.area; if (!a) return; const mv = e => { const r = a.getBoundingClientRect(); q.ptr.x = clamp((e.clientX - r.left) / r.width); q.ptr.y = clamp((e.clientY - r.top) / r.height); q.ptr.on = true; q.ptr.t = S.t }; a.addEventListener('pointermove', mv); a.addEventListener('pointerdown', mv); a.addEventListener('pointerleave', () => { q.ptr.on = false }) })
  const aim = e => { const r = open.getBoundingClientRect(); yp.x = (e.clientX - r.left) / r.width; yp.y = (e.clientY - r.top) / r.height; yp.on = !(e.target.closest && e.target.closest('[data-l]')); yp.t = S.t }
  open.addEventListener('pointermove', aim); open.addEventListener('pointerdown', aim); open.addEventListener('pointerleave', () => { yp.on = false })
  const awake = {}
  const K = {
    open, cv, pages, stops, maps, hud, last, yp, aim, city, live,
    // a title as wide as its page, but never too high
    fit(q, ph) { const t = q.title; if (!t) return; const cap = capRatio(), box = q.panel.clientWidth - parseFloat(getComputedStyle(q.panel).paddingLeft) * 2; t.style.fontSize = '100px'; const txt = caps(t.textContent.trim()), lb = ink(txt[0])[0], w = t.firstElementChild.offsetWidth / 100 - lb - ink(txt[txt.length - 1])[1], fs = Math.min(box / w, ph * (S.vw < 821 ? 0.118 : 0.205) / cap); t.style.fontSize = fs.toFixed(1) + 'px'; t.style.height = fs * cap + 'px'; t.style.lineHeight = '1'; const m = document.createElement('canvas').getContext('2d'); m.font = '200px Tanker, Impact, sans-serif'; const f = m.measureText('H'), asc = (f.fontBoundingBoxAscent || 235) / 200, desc = (f.fontBoundingBoxDescent || 66) / 200; t.firstElementChild.style.transform = `translate(${(-lb * fs).toFixed(1)}px,${(-(asc - cap - (asc + desc - 1) / 2) * fs).toFixed(1)}px)` },
    size() {
      W = open.offsetWidth; H = open.offsetHeight; if (W < 2) return false; T.size(); nb.style.bottom = S.vw < 821 ? '' : (H - T.top() + T.fs * 0.034 + 14).toFixed(0) + 'px'
      const ol = $('.open-l', open), so = open.getBoundingClientRect(), kk = so.width / W || 1; keep = [Math.max(...$$('p', ol).map(q => { const r = document.createRange(); r.selectNodeContents(q); return (r.getBoundingClientRect().right - so.left) / kk })) + 18, ol.offsetTop + ol.offsetHeight + 14]; K.W = W; K.H = H; return true
    },
    toys(ph) { pages.forEach(q => { K.fit(q, ph); q.area.style.bottom = q.panel && getComputedStyle(q.panel).position === 'absolute' ? q.panel.offsetHeight + 'px' : ''; if (!q.toy) q.toy = TOY[q.kind](q.card); q.toy.size(q.area.offsetWidth, q.area.offsetHeight) }) },
    vis(q, on) { if (q.show !== on) { q.show = on; q.s.style.visibility = on ? 'visible' : 'hidden' } },
    move(q, tf, fly) { if (q.tf !== tf) { q.tf = tf; q.s.style.transform = tf } if (q.fly !== fly) { q.fly = fly; q.s.style.pointerEvents = fly ? 'none' : 'auto' } },
    wake(k, g, on) { if (!g || !g.warm) return; if (on) { if (!awake[k]) { awake[k] = g; g.warm() } g.poll && g.poll() } else if (awake[k]) { awake[k] = null; g.sleep && g.sleep() } },
    is: k => !!awake[k],
    early(q, far) { if (!far || !q.toy || !/room|cave|radar/.test(q.kind) || (q.e_ = (q.e_ || 0) + 1) > 240 || q.e_ % 30) return; q.toy.tick(0.016, q.ptr, 0.05, 0) }, // a few pictures nobody sees, so the first one that counts comes at once
    rest() { for (const k in awake) if (awake[k]) { const g = awake[k]; awake[k] = null; g.sleep && g.sleep() } },
    // less motion, or no 3D here: the town from above, and the pages one below the other
    still(v, A) { K.wake('town', A, v > -1.5 && v < 1.6); pages.forEach((q, i) => { const r = v - (i + 1), on = r > -1.3 && r < 1.3; K.wake('p' + i, q.toy, on); if (!on || !q.toy) return; if (S.coarse && S.t - q.ptr.t > 2.5) q.ptr.on = false; if ('near' in q.toy) q.toy.near = 1; q.toy.tick(S.dt, q.ptr, 0.5, 0.4) }) },
    flat() { el.classList.add('calm', 'flat'); el.style.height = ''; cv.style.backgroundImage = `url(${open.dataset.still})`; K.stops.forEach(b => { b.tabIndex = -1 }); remeasure() },
    // the title over the calendar and everything that belongs to it. returns how far the calendar has turned into a town
    front(v, y, Y, draw, A) {
      const vh = S.vh, p = (live && !S.reduced ? up(clamp((y + vh * 0.72) / (vh * 0.88))) : 1) * (Y ? 1 - seg(v, 1.0, 1.26) : 1), yq = Y ? city(v) * vh : y; T.tick(p); { const g = !!Y && v > 1.3; if (g !== gone) { gone = g; open.classList.toggle('past', g) } } // the title is not in the way any more
      intro.forEach((n, k) => { const a = seg(p, 0.40 + k * 0.05, 0.86 + k * 0.03, E.out4); n.style.transform = `translate3d(0,${((1 - a) * 110).toFixed(1)}%,0)`; n.style.opacity = clamp(a * 3) })
      const q = Y ? seg(yq, vh * 0.04, vh * 0.72) : 1, gr = Y ? seg(yq, vh * 0.10, vh * 0.80) : 1
      if (S.coarse && S.t - yp.t > 3) yp.on = false; yp.hit = yp.on && v < 1.2 ? A.pick(yp.x, yp.y) : -1; if (yp.hit >= 0 && !DATES[yp.hit]) yp.hit = -1
      if (!draw({ q, grow: gr, sweep: -99, hover: yp.hit, drop: S.vw < 821 ? (S.vh < 720 ? 3.4 : 0) : 4.2 })) return
      const m = 1 - seg(q, 0.02, 0.22), ma = m * seg(p, 0.6, 1); months.forEach(n => { if (ma <= 0) { n.style.opacity = 0; return } const [mx, my] = A.month(+n.dataset.col); n.style.opacity = mx < keep[0] && my - 16 < keep[1] ? 0 : ma; n.style.transform = `translate3d(${mx.toFixed(1)}px,${(my - 16).toFixed(1)}px,0)` })
      const h = yp.hit; tip.classList.toggle('in', h >= 0); if (h >= 0) { if (tip.__h !== h) { tip.__h = h; tn.textContent = DAYS[h].toLocaleString('en-US'); td.textContent = (DAYS[h] === 1 ? 'contribution, ' : 'contributions, ') + dayName(h) } const [tx, ty] = A.at(h), tw = tip.offsetWidth; tip.style.left = clamp(tx - tw / 2, 12, W - tw - 12).toFixed(1) + 'px'; tip.style.top = Math.max(74, ty - tip.offsetHeight - 16).toFixed(1) + 'px' }
      const na = seg(q, 0.60, 0.90, E.out3) * (Y ? 1 - seg(v, 0.96, 1.10) : 1); nb.style.opacity = na; nb.style.transform = `translate3d(0,${((1 - na) * 40).toFixed(1)}px,0)`; const n = Math.round(TOTAL * E.out3(clamp(gr * 1.3))); if (n !== shownSum) { shownSum = n; sum.textContent = n.toLocaleString('en-US') }
    },
    // the month, the plan of the way, and all the windows at the end
    signs(on, m, cur, k, u) {
      hud.classList.toggle('in', !!on && m >= 0); if (m !== mon && m >= 0) { mon = m; hudM.textContent = new Date(Date.UTC(2026, m, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }); hudN.textContent = PER[m] ? PER[m].toLocaleString('en-US') + ' contributions' : 'no contributions' }
      maps.classList.toggle('in', !!on); if (maps.__c !== cur) { maps.__c = cur; stops.forEach((b, i) => { b.classList.toggle('on', i === cur); b.classList.toggle('done', i < cur) }) }
      last.style.opacity = k; last.style.transform = `translate3d(0,${((1 - k) * 46).toFixed(1)}px,0)`; last.style.visibility = k > 0 ? 'visible' : 'hidden'; const nn = Math.round(TOTAL * u); if (nn !== litN) { litN = nn; lastN.textContent = nn.toLocaleString('en-US') }
    },
    go: (y, o = {}) => goTo(y, { duration: 2.6, ...o }),
  }
  return K
}
