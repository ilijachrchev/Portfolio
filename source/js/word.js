import { S, $, $$, clamp, seg, E } from './core.js'

// Everything the big titles share: real letter sizes, optical edges, and letters that are springs.
let capR = 0
export const capRatio = () => { if (capR && S.fonts) return capR; const g = document.createElement('canvas').getContext('2d'); g.font = '200px Tanker, Impact, sans-serif'; capR = (g.measureText('H').actualBoundingBoxAscent || 172) / 200; return capR }

// Big letters carry their own side margins. At this size those show, so titles are fitted by their ink.
const inks = {}
export const ink = ch => { // read from the drawn letter, text metrics round too much for this
  const k = ch + (S.fonts ? 1 : 0); if (inks[k]) return inks[k]
  const F = 240, X = 24, N = 288, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.font = F + 'px Tanker, Impact, sans-serif'; g.fillText(ch, X, F)
  const w = g.measureText(ch).width, d = g.getImageData(0, 0, N, N).data; let a = N, b = -1; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) { const x = (i >> 2) % N; if (x < a) a = x; if (x > b) b = x }
  return inks[k] = b < 0 ? [0, 0] : [(a - X) / F, (X + w - b - 1) / F]
}
export const edges = line => { const c = line.children, one = (e, k) => e.classList.contains('o8') ? 0 : e.hasAttribute('data-o') ? 0.035 : e.hasAttribute('data-gap') ? 0 : ink(e.textContent)[k]; return c.length ? [one(c[0], 0), one(c[c.length - 1], 1)] : [0, 0] }

// A giant section title. Letters climb in one after the other and hop when you touch them.
export function bigword(box, o = {}) {
  const word = $('[data-word]', box), line = $('[data-line]', word), L = $$('[data-l]', word).map((el, j) => ({ el, j, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, hx: 0, hy: 0, w: 1, h: 1 }))
  L.forEach(l => l.el.addEventListener('pointerenter', () => { l.vy -= 420; l.vr += (Math.random() - 0.5) * 260 }))
  const api = {
    word, L, fs: 100,
    size() {
      const W = box.offsetWidth, pad = S.vw < 821 ? 20 : 32, cap = capRatio()
      L.forEach(l => { l.el.style.transform = 'none' }); word.style.fontSize = '100px'; const [lb, rb] = edges(line)
      const wide = line.scrollWidth / 100 - lb - rb; let fs = (W - pad * 2) / wide; if (o.max) fs = Math.min(fs, S.vh * o.max / cap)
      api.fs = fs; word.style.fontSize = fs.toFixed(2) + 'px'; word.style.marginLeft = '0px'; const over = o.mid ? (W - fs * wide) / 2 - word.offsetLeft : 0 // a low window makes the word smaller than the page is wide: what is left over goes to both sides
      word.style.marginLeft = (over - lb * fs).toFixed(2) + 'px'
      const b = box.getBoundingClientRect(), z = b.width / W || 1
      L.forEach(l => { const r = l.el.getBoundingClientRect(); l.hx = (r.left + r.width / 2 - b.left) / z; l.hy = (r.top + r.height / 2 - b.top) / z; l.w = r.width / z; l.h = r.height / z })
    },
    // where the capitals stand and how high they reach, inside the box
    base() { const m = document.createElement('canvas').getContext('2d'); m.font = '200px Tanker, Impact, sans-serif'; const q = m.measureText('H'); return L[0].hy + api.fs * ((q.fontBoundingBoxAscent || 235) - (q.fontBoundingBoxDescent || 66)) / 400 },
    top() { return api.base() - capRatio() * api.fs },
    // something heavy lands or brushes past at x
    shock(x, a) { L.forEach(l => { const d = Math.abs(l.hx - x) / (l.w + 1), k = a * Math.exp(-d * 0.6), s = l.hx < x ? -1 : 1; l.vy -= k * 420; l.vr += s * k * 150; l.vx += s * k * 80 }) },
    tick(p) {
      if (S.reduced) p = 1; const dt = S.dt
      L.forEach(l => {
        l.vx += (-l.x * 230 - l.vx * 17) * dt; l.vy += (-l.y * 230 - l.vy * 17) * dt; l.vr += (-l.r * 230 - l.vr * 13) * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt
        const a = seg(p, l.j * 0.035, 0.5 + l.j * 0.035, t => E.back(t, 1.1)), y = l.y + (1 - a) * (o.rise || S.vh * 0.62)
        l.el.style.transform = `translate3d(${l.x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(l.r + (1 - a) * (l.j % 2 ? 13 : -10)).toFixed(2)}deg)`
      })
    },
  }
  return api
}
