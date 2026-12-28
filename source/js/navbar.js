import { S, $, $$, clamp, lerp, damp, seg, E } from './core.js'

// The bar at the top. At the very top the words stand free in the middle of the page, with a line of stitches under them and the needle still in it.
// As soon as you scroll the cloth opens and the needle sews it into one pill. When something passes under the pill it shrinks to the name of the
// section you are in, and with the mouse on it, it opens again
const NS = 'http://www.w3.org/2000/svg', hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), rgb = a => `rgb(${a.map(Math.round).join()})`, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
const NAVY = hex('#0B1437'), CREAM = hex('#F4EBDC'), BURG = hex('#6E1028')
const DRESS = [[BURG, CREAM, CREAM], [CREAM, NAVY, BURG]] // cloth, words, yarn. on light paper, on dark paper
const H = 48, GAP = 27, EDGE = 26, TIME = 1.15

export function navbar(el) {
  const links = $$('.nav-links a', el), btn = $('[data-menu-btn]', el), svg = document.createElementNS(NS, 'svg'), pad = document.createElement('i'), full = document.createElement('i')
  svg.setAttribute('class', 'nv'); svg.setAttribute('aria-hidden', 'true'); pad.className = 'nv-pad'; full.className = 'nv-full'; el.prepend(svg, full, pad)
  links.forEach(a => { const t = a.textContent; a.setAttribute('aria-label', t); a.innerHTML = `<span class="nv-w" aria-hidden="true">${[...t].map(c => `<i>${c}</i>`).join('')}</span>` })
  const node = (k, o = {}, p = svg) => { const n = document.createElementNS(NS, k); for (const a in o) n.setAttribute(a, o[a]); p.append(n); return n }, yarn = (w, o = {}) => node('path', { fill: 'none', 'stroke-width': w, 'stroke-linecap': 'round', ...o })
  const pill = node('rect', { class: 'nv-pill' }), shade = yarn(2.6, { stroke: 'rgba(11,20,55,.28)', transform: 'translate(.8 1.3)' }), stitch = yarn(2.4), mark = yarn(2.6), tail = yarn(1.7), needle = node('g')
  node('path', { d: 'M46 0C28 1 12 2.3 4 2.5C0 2.6-2 1.4-2 0C-2-1.4 0-2.6 4-2.5C12-2.3 28-1 46 0Z', fill: '#8B96BC' }, needle); node('path', { d: 'M46 0C28-.4 12-1.2 4-1.4', fill: 'none', stroke: '#fff', 'stroke-width': 1 }, needle); node('path', { d: 'M2 0H9', stroke: '#22050D', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, needle)
  let W = 0, items = [], m = 0, c = 0, tone = 0, cur = -1, over = false, last = '', L = 0, R = 0, shown = 0
  el.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') over = true }); el.addEventListener('pointerleave', () => { over = false }); el.addEventListener('pointerout', e => { if (!el.contains(e.relatedTarget)) over = false })
  return {
    full,
    size() {
      W = el.offsetWidth; svg.setAttribute('width', W); svg.setAttribute('height', 140); const phone = !links[0].getClientRects().length
      items = (phone ? [btn] : links).map(n => ({ n, w: n.offsetWidth })); items.phone = phone
      const sum = items.reduce((a, q) => a + q.w, 0), k = items.length - 1, wide = k ? Math.min(58, (W * 0.80 - sum) / k) : 0; let a = W / 2 - (sum + k * wide) / 2, b = W / 2 - (sum + k * GAP) / 2
      items.forEach(q => { q.x0 = a + q.w / 2; a += q.w + wide; q.x1 = b + q.w / 2; b += q.w + GAP }); items.tw = sum + k * wide; items.pw = sum + k * GAP + EDGE * 2
      full.style.cssText = `left:${W / 2 - items.pw / 2}px;top:16px;width:${items.pw}px;height:${H}px`; last = ''
    },
    // up: at the top of the page. small: something is passing underneath. light: the bar has to be light, because the paper behind is dark
    tick({ up, small, light, id, open }) {
      if (!items.length || W < 2) return; const dt = S.dt, still = S.reduced, go = up ? 0 : 1, step = dt / (TIME * (up ? 0.72 : 1)); m = still ? go : m + clamp(go - m, -step, step)
      cur = items.findIndex(q => q.n.getAttribute('href') === '#' + id)
      const mini = small && !over && cur >= 0 && m > 0.98 && !el.querySelector(':focus-visible') ? 1 : 0; c = still ? mini : Math.abs(mini - c) < 0.002 ? mini : damp(c, mini, 9, dt); tone = still ? +light : Math.abs(+light - tone) < 0.004 ? +light : damp(tone, +light, 8, dt)
      const [cloth, word, thread] = [0, 1, 2].map(i => mix(DRESS[0][i], DRESS[1][i], tone)), e = E.io3(seg(m, 0.04, 0.44)), cc = E.io2(c), Y = lerp(38, 40, e), hw = lerp(items.pw / 2, cur >= 0 ? items[cur].w / 2 + 24 : items.pw / 2, cc), X = items.map((q, i) => lerp(lerp(q.x0, q.x1, e), W / 2, i === cur ? cc : cc * 0.55))
      // the stitches under the word of this section: their front runs ahead, their back follows
      if (cur >= 0) { const q = items[cur], a = X[cur] - q.w / 2, b = X[cur] + q.w / 2, jump = still || !L || (c > 0.01 && c < 1); L = jump ? a : damp(L, a, a > L ? 7 : 17, dt); R = jump ? b : damp(R, b, b > R ? 17 : 7, dt) }
      shown = damp(shown, cur >= 0 && m > 0.9 ? 1 : 0, 9, dt)
      const key = [m, c.toFixed(3), tone.toFixed(3), cur, shown.toFixed(2), L.toFixed(1), R.toFixed(1), m < 0.5 ? S.t : 0, open].join(); if (key === last) return; last = key
      // the cloth opens upwards from the line. then the needle, which waited to the right of the last word, goes once around the edge
      const h = H * e, yb = lerp(Y + 17, Y + H / 2, e), yt = yb - h, hx = lerp(items.tw / 2 + 14, hw, e), px0 = W / 2 - hx, px1 = W / 2 + hx; for (const [k, v] of [['x', px0], ['y', yt], ['width', hx * 2], ['height', h], ['rx', h / 2]]) pill.setAttribute(k, v.toFixed(2)); pill.setAttribute('fill', rgb(cloth)); pill.setAttribute('opacity', seg(e, 0.02, 0.18))
      const I = 5 * e, a = px0 + I, b = px1 - I, t = yt + I, u = yb - I, r = Math.max(0, (u - t) / 2), s = b - a - 2 * r, arc = Math.PI * r, P = 2 * s + 2 * arc, cy = (t + u) / 2
      const at = d => { if (d < s || r < 0.1) return [a + r + Math.min(d, s), u, 0]; d -= s; if (d < arc) { const q = Math.PI / 2 - d / r; return [b - r + Math.cos(q) * r, cy + Math.sin(q) * r, q - Math.PI / 2] } d -= arc; if (d < s) return [b - r - d, t, -Math.PI]; d -= s; const q = -Math.PI / 2 - d / r; return [a + r + Math.cos(q) * r, cy + Math.sin(q) * r, q - Math.PI / 2] }
      const n = Math.max(8, Math.round(P / 15)), st = P / n, walk = E.io2(seg(m, 0.42, 0.98)), dr = lerp(s, P, walk); let d = ''; for (let i = 0; i < n; i++) { const f = i * st + st * 0.2, g = Math.min(f + st * 0.58, dr); if (f >= dr) break; const A = at(f), M = at((f + g) / 2), B = at(g); d += `M${A[0].toFixed(1)} ${A[1].toFixed(1)}Q${(2 * M[0] - (A[0] + B[0]) / 2).toFixed(1)} ${(2 * M[1] - (A[1] + B[1]) / 2).toFixed(1)} ${B[0].toFixed(1)} ${B[1].toFixed(1)}` }
      const col = rgb(mix(tone > 0.5 ? CREAM : BURG, thread, seg(m, 0.12, 0.4))); stitch.setAttribute('d', d); shade.setAttribute('d', d); shade.setAttribute('opacity', e); stitch.setAttribute('stroke', col); tail.setAttribute('stroke', col)
      // at rest it hangs down to the right of the line, away from the words. on its way it leans outwards from the edge
      const hd = at(Math.max(0, dr - 0.01)), rest = 1 - seg(m, 0.40, 0.48), an = hd[2] + lerp(-0.16 + Math.sin(m * 60) * 0.08, 0.36 + Math.sin(S.t * 1.6) * 0.05, rest), nx = hd[0] + Math.cos(an) * 16, ny = hd[1] + Math.sin(an) * 16, out = 1 - seg(m, 0.92, 1)
      needle.setAttribute('transform', `translate(${nx.toFixed(1)} ${ny.toFixed(1)}) rotate(${(an * 180 / Math.PI).toFixed(1)}) scale(.86)`); needle.setAttribute('opacity', out); tail.setAttribute('d', `M${hd[0].toFixed(1)} ${hd[1].toFixed(1)}Q${((hd[0] + nx) / 2).toFixed(1)} ${((hd[1] + ny) / 2 + 5 * rest).toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`); tail.setAttribute('opacity', out)
      const k = Math.max(1, Math.round((R - L) / 9)), w = (R - L) / k; let q = ''; for (let i = 0; i < k; i++) q += `M${(L + i * w + 1.5).toFixed(1)} ${Y + 12.5}h${(w * 0.5).toFixed(1)}`; mark.setAttribute('d', q); mark.setAttribute('stroke', rgb(thread)); mark.setAttribute('opacity', shown * (1 - c))
      const free = mix(NAVY, CREAM, tone), ink = seg(m, 0.10, 0.30); items.forEach((q, i) => { const on = i === cur, o = on || items.phone ? 1 : 1 - seg(c, 0, 0.45); q.n.style.transform = `translate3d(${(X[i] - q.w / 2).toFixed(1)}px,${(Y - (on ? 2.5 * shown * (1 - c) : 0)).toFixed(1)}px,0) translateY(-50%)`; q.n.style.opacity = o.toFixed(3); q.n.style.visibility = o < 0.02 ? 'hidden' : 'visible'; q.n.style.color = open ? '#F4EBDC' : rgb(mix(free, on && m > 0.9 ? thread : word, ink)) })
      svg.style.opacity = open ? 0 : 1; pad.style.cssText = m > 0.9 ? `left:${px0.toFixed(0)}px;top:16px;width:${(hx * 2).toFixed(0)}px;height:${H}px` : 'display:none'
    },
  }
}
