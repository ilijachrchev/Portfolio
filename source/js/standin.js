import { S, E, lerp } from './core.js'

// A finished picture stands in for a scene until the scene can draw itself. It was made for one window and is cropped
// like a photo in every other one: pinned to the bottom, and to the side that matters (side: 0.5 middle, 1 right).
// So that nobody sees the change, the scene starts out exactly as it is in that crop and then takes its own places.
export const SIZE = { wide: [2160, 900], tall: [390, 844], short: [390, 664] }
export const kind = (w, h, small) => (!small ? 'wide' : h / w > 1.93 ? 'tall' : 'short')
export const crop = (w, h, small, side) => { const [a, b] = SIZE[kind(w, h, small)], c = Math.max(w / a, h / b); return { a, b, c, x: (w - a * c) * side, y: h - b * c } }
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t))
const move = (v, k, g) => (Array.isArray(v) ? v.map(q => move(q, k, g)) : k === 'n' ? v : v * g.c + (k === 'x' ? g.x : k === 'y' ? g.y : 0))

// lay: the places in a window. K: what each of them is, l a length, x and y a place, n a plain number
export function standin(lay, K, side) {
  let W = 1, H = 1, sm = false, A = null, B = null, m = 1
  const put = () => {
    B = lay(W, H, sm); if (m >= 1) { q.L = B; return }
    const g = crop(W, H, sm, side), a = lay(g.a, g.b, sm); A = {}; for (const k in K) A[k] = move(a[k], K[k], g); go()
  }
  const go = () => { if (m >= 1) { q.L = B; return } const t = E.ioS(m); q.L = {}; for (const k in K) q.L[k] = mix(A[k], B[k], t) }
  const q = {
    L: null, held: false,
    size(w, h, small) { W = w; H = h; sm = small; put() },
    stand() { m = 0; q.held = true; put() },
    free(now) { q.held = false; if (now || S.reduced) m = 1; put() },
    // true while something is still on its way
    tick(dt) { if (m >= 1) return false; if (!q.held) { m = Math.min(1, m + dt / 1.7); go() } return true },
  }
  return q
}
