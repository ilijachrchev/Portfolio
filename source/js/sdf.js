import { capRatio } from './word.js'

// distance field sheet for chunky extruded letters, made from whatever display font is loaded
const INF = 1e20
const edt1 = (f, d, v, z, n) => { v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1, k = 0, s = 0; q < n; q++) { do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2 } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF } for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = f[r] + (q - r) * (q - r) } }
const edt = function* (g, w, h) { const m = Math.max(w, h), f = new Float64Array(m), d = new Float64Array(m), v = new Uint16Array(m), z = new Float64Array(m + 1); for (let x = 0; x < w; x++) { if (!(x & 31)) yield; for (let y = 0; y < h; y++) f[y] = g[y * w + x]; edt1(f, d, v, z, h); for (let y = 0; y < h; y++) g[y * w + x] = d[y] } for (let y = 0; y < h; y++) { if (!(y & 15)) yield; for (let x = 0; x < w; x++) f[x] = g[y * w + x]; edt1(f, d, v, z, w); for (let x = 0; x < w; x++) g[y * w + x] = d[x] } }

export function* glyphSheet(text, font = 'Tanker, Impact, sans-serif') {
  const set = [...new Set(text.replace(/\s/g, ''))], F = 118, pad = 14, spread = 13, cols = 8, cap = capRatio() * F
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); g.font = F + 'px ' + font
  const adv = {}, cw = Math.ceil(Math.max(...set.map(s => { const m = g.measureText(s); adv[s] = m.width / F; return m.width }))) + pad * 2, ch = Math.ceil(cap * 1.24) + pad * 2
  adv[' '] = 0.24
  c.width = cw * cols; c.height = ch * Math.ceil(set.length / cols); g.font = F + 'px ' + font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'
  const uv = {}; set.forEach((s, i) => { const x = (i % cols) * cw, y = ((i / cols) | 0) * ch; g.fillText(s, x + cw / 2, y + ch / 2 + cap / 2); uv[s] = [x / c.width, y / c.height, cw / c.width, ch / c.height] })
  yield
  const w = c.width, h = c.height, px = g.getImageData(0, 0, w, h).data; yield; const a = new Float64Array(w * h), b = new Float64Array(w * h), out = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) { if (!(i & 131071)) yield; const t = px[i * 4 + 3] / 255; a[i] = t >= 1 ? 0 : t <= 0 ? INF : Math.max(0, 0.5 - t) ** 2; b[i] = t <= 0 ? 0 : t >= 1 ? INF : Math.max(0, t - 0.5) ** 2 }
  yield; yield* edt(a, w, h); yield* edt(b, w, h); for (let i = 0; i < w * h; i++) { if (!(i & 131071)) yield; out[i] = Math.max(0, Math.min(255, 127.5 - (Math.sqrt(a[i]) - Math.sqrt(b[i])) / spread * 127.5)) }
  return { data: out, w, h, uv, adv, cw: cw / F, ch: ch / F, cap: cap / F }
}
