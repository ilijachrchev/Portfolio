import { rng, TAU, clamp, lerp } from './core.js'
import { DAYS } from './year.js'

// The plan of the city: one lot for every day of the year on GitHub. Nothing on that day is a park, a few contributions are a house,
// a lot of them are a tower. The windows are counted: as many of them are lit at night as there were contributions on that day.
export const N = DAYS.length, COLS = Math.ceil(N / 7)
export const MONTHS = [['January', 1], ['February', 6], ['March', 10], ['April', 14], ['May', 18], ['June', 23], ['July', 27], ['August', 31], ['September', 36], ['October', 40], ['November', 45], ['December', 49]]
export const SW = 0.95, AV = 1.90, LA = 0.42, OW = 0.95, RIM = 0.9 // widths of the cross streets, the avenue, the lanes, the outer streets, and what is left around it
const cuts = c => MONTHS.reduce((a, m) => a + (m[1] <= c ? 1 : 0), 0)
export const WX = COLS + MONTHS.length * SW, RZ = [0, 1, 2 + LA, 3 + LA, 4 + LA + AV, 5 + LA + AV, 6 + 2 * LA + AV], DZ = 7 + 2 * LA + AV
export const colX = c => c + cuts(c) * SW + 0.5 - WX / 2, rowZ = r => RZ[r] + 0.5 - DZ / 2, ZAV = 4 + LA + AV / 2 - DZ / 2
export const CROSS = MONTHS.map(m => colX(m[1]) - 0.5 - SW / 2) // where the cross streets run
export const HX = WX / 2 + OW, HZ = DZ / 2 + OW // half of the city, with its outer streets
const MAX = Math.max(...DAYS), rank = [...DAYS].sort((a, b) => b - a)[6]
export const tone = c => (!c ? 0 : c >= rank ? 5 : c < 12 ? 1 : c < 60 ? 2 : c < 130 ? 3 : 4)
// winter 0, spring 1, summer 2, autumn 3, and how far into it, by the place in the year
export const seasonAt = x => { const c = clamp((x + WX / 2) / WX) * 12.05 - 0.35; return c }

// ---- a list of corners. 16 numbers each: place, normal and stuff, window grid, lot and more
export const STRIDE = 16
export const MAT = { ground: 0, wall: 1, roof: 2, tile: 3, trim: 4, metal: 5, awning: 6, shop: 7, water: 8, door: 9, beacon: 10, wood: 11, plain: 12, sign: 13, glow: 14 }
export class Mesh {
  constructor() { this.v = []; this.lot = 0; this.pal = 0; this.cw = 0 }
  tri(a, b, c, n, m, ua = [0, 0], ub = [0, 0], uc = [0, 0], w = [0, 0, 1, 0]) { for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], m, u[0], u[1], w[0], w[1], this.lot, w[2], w[3], this.pal, this.cw) }
  quad(a, b, c, d, n, m, u = [0, 0, 1, 1], w) { const A = [u[0], u[1]], B = [u[2], u[1]], C = [u[2], u[3]], D = [u[0], u[3]]; this.tri(a, b, c, n, m, A, B, C, w); this.tri(a, c, d, n, m, A, C, D, w) }
  // a box from its middle. sides: windows along x and along z, floors, number of the first window
  box(x, z, w, d, y0, y1, side, top, o = {}) {
    const a = w / 2, b = d / 2, r = o.turn || 0, c = Math.cos(r), s = Math.sin(r), P = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v], nn = (u, v) => [c * u + s * v, 0, -s * u + c * v], n = o.n || 1, m = o.m || 1, f = o.f || 1, per = 2 * n + 2 * m, g = o.base || 0; this.cw = w / n
    this.quad(P(-a, y0, b), P(a, y0, b), P(a, y1, b), P(-a, y1, b), nn(0, 1), side, [0, 0, n, f], [g, per, n, 0]); this.quad(P(a, y0, -b), P(-a, y0, -b), P(-a, y1, -b), P(a, y1, -b), nn(0, -1), side, [0, 0, n, f], [g + n, per, n, 1]); this.cw = d / m
    this.quad(P(a, y0, b), P(a, y0, -b), P(a, y1, -b), P(a, y1, b), nn(1, 0), side, [0, 0, m, f], [g + 2 * n, per, m, 2]); this.quad(P(-a, y0, -b), P(-a, y0, b), P(-a, y1, b), P(-a, y1, -b), nn(-1, 0), side, [0, 0, m, f], [g + 2 * n + m, per, m, 3]); this.cw = 0
    if (top !== null) this.quad(P(-a, y1, b), P(a, y1, b), P(a, y1, -b), P(-a, y1, -b), [0, 1, 0], top, [-1, -1, 1, 1], [0, 0, a, b]); return f * per
  }
  // a roof with two sides, the ridge along x
  gable(x, z, w, d, y0, y1, over, turn, wallMat) {
    const c = turn ? 0 : 1, s = turn ? 1 : 0, P = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v], N3 = (u, y, v) => { const l = Math.hypot(u, y, v); return [(c * u + s * v) / l, y / l, (-s * u + c * v) / l] }, a = w / 2 + over, b = d / 2 + over, h = y1 - y0, lo = y0 - h * over / (d / 2), t = 0.022
    for (const k of [1, -1]) { const A = P(-a * k, lo, b * k), B = P(a * k, lo, b * k), C = P(a * k, y1, 0), D = P(-a * k, y1, 0), up = q => [q[0], q[1] + t, q[2]]; this.quad(up(A), up(B), up(C), up(D), N3(0, d / 2, h * k), MAT.tile, [0, 0, w * 14, 8]); this.quad(A, B, up(B), up(A), N3(0, 0, k), MAT.trim); this.quad(B, C, up(C), up(B), N3(k, 0, 0), MAT.trim); this.quad(D, A, up(A), up(D), N3(-k, 0, 0), MAT.trim) }
    for (const k of [1, -1]) this.tri(P(w / 2 * k, y0, d / 2 * k), P(w / 2 * k, y0, -d / 2 * k), P(w / 2 * k, y1, 0), N3(k, 0, 0), wallMat)
  }
  hip(x, z, w, d, y0, y1, over) { const a = w / 2 + over, b = d / 2 + over, r = Math.max(0, a - b), h = y1 - y0, A = [x - a, y0, z + b], B = [x + a, y0, z + b], C = [x + a, y0, z - b], D = [x - a, y0, z - b], E = [x - r, y1, z], F = [x + r, y1, z], q = Math.hypot(h, b), k = Math.hypot(h, a - r); this.quad(A, B, F, E, [0, b / q, h / q], MAT.tile, [0, 0, w * 14, 8]); this.quad(C, D, E, F, [0, b / q, -h / q], MAT.tile, [0, 0, w * 14, 8]); this.tri(B, C, F, [h / k, (a - r) / k, 0], MAT.tile, [0, 0], [d * 14, 0], [d * 7, 8]); this.tri(D, A, E, [-h / k, (a - r) / k, 0], MAT.tile, [0, 0], [d * 14, 0], [d * 7, 8]) }
  tube(x, z, r0, r1, y0, y1, mat, k = 8, cap = true) { for (let i = 0; i < k; i++) { const a = i / k * TAU, b = (i + 1) / k * TAU, m = (a + b) / 2, A = [x + Math.cos(a) * r0, y0, z - Math.sin(a) * r0], B = [x + Math.cos(b) * r0, y0, z - Math.sin(b) * r0], C = [x + Math.cos(b) * r1, y1, z - Math.sin(b) * r1], D = [x + Math.cos(a) * r1, y1, z - Math.sin(a) * r1], n = [Math.cos(m), (r0 - r1) / (y1 - y0 || 1), -Math.sin(m)]; this.quad(A, B, C, D, n, mat); if (cap && r1 > 0.001) this.tri([x, y1, z], D, C, [0, 1, 0], mat) } }
  beam(p, q, r, mat) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), u = d.map(v => v / l), s = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = v => { const m = Math.hypot(...v); return v.map(k => k / m) }, a = nz(cr(u, s)), b = cr(u, a), at = (o, i, j) => [0, 1, 2].map(k => o[k] + a[k] * i * r + b[k] * j * r); for (const [i, j, k, m] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const n = nz([0, 1, 2].map(t => a[t] * (i + k) + b[t] * (j + m))); this.quad(at(p, i, j), at(q, i, j), at(q, k, m), at(p, k, m), n, mat) } }
  get data() { return new Float32Array(this.v) }
}

const PRIME = [37, 41, 53, 61, 71, 83, 97, 101, 113, 127, 139, 151, 163, 173]
export const FH = { cottage: 0.19, house: 0.185, flat: 0.20, tower: 0.215 }

// ---- every lot
export function buildCity() {
  const M = new Mesh(), lots = [], trees = [], parked = [], data = new Float32Array(N * 4 * 4), roofs = []
  const plant = (i, x, z, s, t, sd, y = 0.028) => trees.push({ i, x, z, s, t, sd, y })
  for (let i = 0; i < N; i++) {
    const c = DAYS[i], col = Math.floor(i / 7), row = i % 7, R = rng(i * 7919 + 13), cx = col - (COLS - 1) / 2, cz = row - 3, px = colX(col), pz = rowZ(row), L = { i, c, col, row, px, pz, cx, cz, h: 0, w: 0, d: 0, T: 0, kind: 0, style: 0, wall: 0 }
    M.lot = i; const front = row === 0 || row === 2 || row === 4 ? -1 : 1, city = col >= 34 // which way the door looks: to the nearest street
    const zero = !c
    // the ground of the lot
    M.pal = 0; const g = 0.5, th = 0.028; M.quad([-g, th, g], [g, th, g], [g, th, -g], [-g, th, -g], [0, 1, 0], MAT.ground, [-1, -1, 1, 1]); for (const [a, b, n] of [[[-g, g], [g, g], [0, 0, 1]], [[g, g], [g, -g], [1, 0, 0]], [[g, -g], [-g, -g], [0, 0, -1]], [[-g, -g], [-g, g], [-1, 0, 0]]]) M.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], th, b[1]], [a[0], th, a[1]], n, MAT.ground, [0.99, 0.99, 1, 1])
    const y = th
    if (zero) {
      const q = R(); L.kind = city ? (q < 0.45 ? 7 : 2) : q < 0.10 ? 3 : q < 0.155 ? 4 : q < 0.40 && col < 23 ? 6 : q < 0.48 && col > 12 ? 5 : 2
      if (L.kind === 3) { const k = 14, r = 0.30; for (let j = 0; j < k; j++) { const a = j / k * TAU, b = (j + 1) / k * TAU, w = t => r * (1 + 0.16 * Math.sin(t * 2 + i) + 0.07 * Math.sin(t * 3)); M.tri([0, y + 0.004, 0], [Math.cos(a) * w(a) * 1.15, y + 0.004, -Math.sin(a) * w(a)], [Math.cos(b) * w(b) * 1.15, y + 0.004, -Math.sin(b) * w(b)], [0, 1, 0], MAT.water, [0, 0], [1, 0], [1, 0]) } }
      if (L.kind === 7) { M.tube(0, 0, 0.17, 0.17, y, y + 0.05, MAT.trim, 12, false); M.tube(0, 0, 0.15, 0.15, y, y + 0.035, MAT.water, 12); M.tube(0, 0, 0.03, 0.02, y, y + 0.16, MAT.trim, 8); M.tube(0, 0, 0.012, 0.075, y + 0.14, y + 0.17, MAT.trim, 10) }
      if (L.kind === 4) { for (const s of [-1, 1]) { const X = s * 0.36; M.beam([X, y, -0.07], [X, y + 0.10, -0.07], 0.006, MAT.trim); M.beam([X, y, 0.07], [X, y + 0.10, 0.07], 0.006, MAT.trim); M.beam([X, y + 0.10, -0.076], [X, y + 0.10, 0.076], 0.006, MAT.trim) } }
      if (L.kind === 5) for (let k = 0; k < 4; k++) if (R() < 0.72) parked.push([px - 0.33 + k * 0.22, pz + (k % 2 ? 0.02 : -0.02) + front * 0.10, Math.PI / 2 * (R() < 0.5 ? 1 : -1), Math.floor(R() * 6)])
      if (L.kind === 2) { for (const s of [-1, 1]) if (R() < 0.7) { const X = s * 0.12, Z = s * 0.17; M.box(X, Z, 0.13, 0.035, y + 0.028, y + 0.038, MAT.wood, MAT.wood); M.box(X, Z, 0.10, 0.02, y, y + 0.028, MAT.metal, null) } }
      const n = [0, 0, 5, 4, 2, 1, 1, 2][L.kind], ring = L.kind === 3 || L.kind === 4; for (let k = 0; k < n; k++) { const a = (k + R() * 0.6) / n * TAU, r = ring ? 0.43 : 0.24 + R() * 0.17; plant(i, clamp(Math.cos(a) * r * 1.1, -0.42, 0.42), clamp(Math.sin(a) * r * 1.1, -0.42, 0.42), (0.17 + R() * 0.12) * (ring ? 0.8 : 1), R() < 0.30 ? 1 : 0, R()) }
    } else if (c < 4) { // a cottage with a garden
      L.kind = 1; const w = 0.46, d = 0.36, h = FH.cottage, z = -front * 0.05, x = (R() - 0.5) * 0.12; L.wall = Math.floor(R() * 3); L.T = M.box(x, z, w, d, y, y + h, MAT.wall, null, { n: 2, m: 1, f: 1 }); L.style = 0; M.pal = Math.floor(R() * 3); M.gable(x, z, w, d, y + h, y + h + 0.16, 0.035, 0, MAT.wall + 100); M.box(x + w * 0.27, z - d * 0.12, 0.055, 0.055, y + h, y + h + 0.19, MAT.trim, MAT.metal); M.box(x, z + front * (d / 2 + 0.002), 0.075, 0.012, y, y + 0.115, MAT.door, MAT.door); L.w = w; L.d = d; L.h = h + 0.2; L.smoke = [x + w * 0.27, y + h + 0.2, z - d * 0.12]; L.ox = x; L.oz = z
      plant(i, -0.36, front * 0.30, 0.14 + R() * 0.07, R() < 0.3 ? 1 : 0, R()); if (R() < 0.8) plant(i, 0.37, -front * 0.33, 0.16 + R() * 0.08, R() < 0.4 ? 1 : 0, R())
    } else if (c < 12) {
      L.kind = 1; const f = 2, w = 0.54, d = 0.44, h = FH.house * f, z = -front * 0.03; L.wall = Math.floor(R() * 4); L.T = M.box(0, z, w, d, y, y + h, MAT.wall, null, { n: 3, m: 1, f }); M.pal = Math.floor(R() * 3); if (R() < 0.6) M.gable(0, z, w, d, y + h, y + h + 0.19, 0.035, 0, MAT.wall + 100); else M.hip(0, z, w, d, y + h, y + h + 0.17, 0.045); M.box(-w * 0.30, z - 0.06, 0.06, 0.06, y + h, y + h + 0.21, MAT.trim, MAT.metal); L.smoke = [-w * 0.30, y + h + 0.22, z - 0.06]
      M.box(w / 6, z + front * (d / 2 + 0.03), 0.13, 0.06, y + 0.135, y + 0.150, MAT.tile, MAT.tile); M.box(w / 6, z + front * (d / 2 + 0.002), 0.07, 0.012, y, y + 0.12, MAT.door, MAT.door); L.w = w; L.d = d; L.h = h + 0.2; L.oz = z; plant(i, 0.38, front * 0.34, 0.13 + R() * 0.08, R() < 0.35 ? 1 : 0, R())
    } else {
      const parapet = (x, z, w, d, y1, h = 0.035, t = 0.022, mt = MAT.trim) => { M.box(x, z + d / 2 - t / 2, w, t, y1, y1 + h, mt, mt); M.box(x, z - d / 2 + t / 2, w, t, y1, y1 + h, mt, mt); M.box(x - w / 2 + t / 2, z, t, d - 2 * t, y1, y1 + h, mt, mt); M.box(x + w / 2 - t / 2, z, t, d - 2 * t, y1, y1 + h, mt, mt) }, tank = (x, z, y1) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.beam([x + a * 0.035, y1, z + b * 0.035], [x + a * 0.030, y1 + 0.08, z + b * 0.030], 0.005, MAT.metal); M.tube(x, z, 0.055, 0.055, y1 + 0.075, y1 + 0.175, MAT.wood, 10, false); M.tube(x, z, 0.062, 0.004, y1 + 0.175, y1 + 0.215, MAT.metal, 10) }
      const shop = (w, d, h) => { M.box(0, 0, w - 0.03, d - 0.03, y, y + h, MAT.shop, null, { n: 5, m: 4, f: 1 }); M.box(0, 0, w + 0.012, d + 0.012, y + h - 0.03, y + h, MAT.trim, MAT.trim) }, tiers = []
      let h0 = 0.20, w = 0.72, d = 0.66, y1; if (c < 40) { w = 0.70; d = 0.62; tiers.push([w, d, 4, 3, Math.max(2, Math.ceil(c / (14 * 0.84)))]); L.style = R() < 0.5 ? 1 : 0; L.wall = Math.floor(R() * 5) } else if (c < 100) { w = 0.78; d = 0.72; tiers.push([w, d, 4, 4, Math.ceil(c / (16 * 0.86))]); L.style = [1, 0, 3, 1, 2, 0][Math.floor(R() * 6)]; L.wall = Math.floor(R() * 7) } else if (c < 200) { w = 0.82; d = 0.78; const f2 = Math.round(c * (0.30 + R() * 0.22) / 0.87 / 14), f1 = Math.max(2, Math.ceil((c / 0.87 - f2 * 14) / 18)); tiers.push([w, d, 5, 4, f1], [0.62, 0.58, 4, 3, f2]); L.style = [3, 2, 4, 1, 3, 2][Math.floor(R() * 6)]; L.wall = [0, 1, 3, 4, 5, 2, 7][Math.floor(R() * 7)] } else { w = 0.86; d = 0.82; const f3 = Math.round(c * 0.17 / 0.87 / 12), f2 = Math.round(c * 0.34 / 0.87 / 16), f1 = Math.max(2, Math.ceil((c / 0.87 - f3 * 12 - f2 * 16) / 20)); tiers.push([w, d, 5, 5, f1], [0.68, 0.64, 4, 4, f2], [0.48, 0.46, 3, 3, f3]); L.style = [2, 3, 3, 4][Math.floor(R() * 4)]; L.wall = c >= rank ? 6 : [1, 4, 5, 0, 3][Math.floor(R() * 5)] }
      const fh = c < 40 ? FH.flat : FH.tower; shop(w, d, h0); y1 = y + h0; let base = 0; tiers.forEach(([a, b, n, m, f], k) => { base += M.box(0, 0, a, b, y1, y1 + f * fh, MAT.wall, MAT.roof, { n, m, f, base }); y1 += f * fh; const last = k === tiers.length - 1; if (!last || L.style !== 4) { M.box(0, 0, a + 0.02, b + 0.02, y1 - 0.005, y1 + 0.018, MAT.trim, MAT.roof); parapet(0, 0, a + 0.02, b + 0.02, y1 + 0.016) } if (!last && R() < 0.8) for (const s of [-1, 1]) plant(i, s * (a / 2 - 0.055), (R() - 0.5) * 0.4, 0.07, 1, R(), y1 + 0.018) })
      L.T = base; const [a, b] = tiers[tiers.length - 1], top = y1 + 0.02
      // on the roof
      if (c < 100) { const q = R(); if (q < 0.42) tank(a * 0.20, -b * 0.18, top); else if (q < 0.70) { M.box(-a * 0.18, 0, 0.17, 0.20, top, top + 0.10, MAT.trim, MAT.roof); M.box(a * 0.22, b * 0.20, 0.09, 0.09, top, top + 0.05, MAT.metal, MAT.metal) } else for (let k = 0; k < 3; k++) plant(i, (k - 1) * a * 0.27, (R() - 0.5) * b * 0.5, 0.075 + R() * 0.03, R() < 0.5 ? 1 : 0, R(), top); M.box(a * 0.26, -b * 0.26, 0.06, 0.10, top, top + 0.045, MAT.metal, MAT.metal) } else if (c < 200) { M.box(0, 0, a * 0.5, b * 0.5, top, top + 0.12, MAT.trim, MAT.roof); if (R() < 0.55) { M.tube(a * 0.1, 0, 0.010, 0.004, top + 0.12, top + 0.62, MAT.metal, 5); M.tube(a * 0.1, 0, 0.014, 0.014, top + 0.62, top + 0.645, MAT.beacon, 6) } else tank(a * 0.02, 0, top + 0.12) } else { let t = top; for (const k of [0.74, 0.50, 0.28]) { M.box(0, 0, a * k, b * k, t, t + 0.14, k > 0.6 ? MAT.trim : MAT.glow, MAT.roof); t += 0.14 } M.tube(0, 0, 0.022, 0.004, t, t + 0.75, MAT.metal, 6); M.tube(0, 0, 0.016, 0.016, t + 0.75, t + 0.78, MAT.beacon, 6); y1 = t }
      // awnings and a few balconies towards the street
      if (R() < 0.75) { M.pal = Math.floor(R() * 3); const s = row <= 3 ? (row === 0 ? -1 : front) : row === 6 ? 1 : front, Z = s * (d / 2); for (const X of [-0.22, 0.10]) { const A = [X - 0.10, y + 0.150, Z], B = [X + 0.10, y + 0.150, Z], C = [X + 0.10, y + 0.112, Z + s * 0.075], D = [X - 0.10, y + 0.112, Z + s * 0.075]; if (s > 0) M.quad(D, C, B, A, [0, 0.89, 0.45 * s], MAT.awning, [0, 0, 6, 1]); else M.quad(C, D, A, B, [0, 0.89, 0.45 * s], MAT.awning, [0, 0, 6, 1]) } M.pal = 0 }
      if (c < 100 && L.style < 2 && (row === 3 || row === 4)) { const s = front, Z = s * d / 2, [aa, , n, , f] = tiers[0]; for (let q = 0; q < f; q++) for (let k = 0; k < n; k++) if ((k + q) % 2 === 0) { const X = -aa / 2 + (k + 0.5) * aa / n, Y = y + h0 + q * fh + 0.022; M.box(X, Z + s * 0.028, aa / n * 0.86, 0.056, Y - 0.010, Y, MAT.trim, MAT.trim); M.box(X, Z + s * 0.054, aa / n * 0.86, 0.006, Y, Y + 0.050, MAT.metal, MAT.metal) } }
      L.w = w; L.d = d; L.h = y1; L.roof = top; L.tw = a; L.td = b; roofs.push(L)
    }
    const p = PRIME.filter(q => !L.T || L.T % q), mult = p[Math.floor(R() * p.length)]
    data.set([cx, cz, px, pz], i * 4); data.set([c, L.T, mult, R()], (N + i) * 4); data.set([tone(c), L.style, L.h, L.wall], (2 * N + i) * 4); data.set([L.w / 2, L.d / 2, L.kind, L.oz || 0], (3 * N + i) * 4); lots.push(L)
  }
  return { mesh: M.data, lots, trees, parked, data, roofs }
}

// ---- streets. every corner knows where it is in the calendar, where there are no streets yet, and where it is in the city
export function buildStreets() {
  const V = [], q = (x0, x1, z0, z1, t, L = 0) => { for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const x = i ? x1 : x0, z = j ? z1 : z0; V.push(x[0], z[0], x[1], z[1], t, i, j, L) } } // corners: [in the calendar, in the city]
  const Xs = [], CX = c => c - COLS / 2, PX = c => colX(c) - 0.5, ends = [0, ...MONTHS.map(m => m[1]), COLS]; for (let k = 0; k < ends.length - 1; k++) Xs.push([[CX(ends[k]), PX(ends[k])], [CX(ends[k + 1]), PX(ends[k + 1] - 1) + 1]])
  const Zr = r => [r - 3.5, rowZ(r) - 0.5], Ze = r => [r - 2.5, rowZ(r) + 0.5], W = [[Zr(0)[0], Zr(0)[1] - OW], Zr(0)], bands = [[...W, 1], [Ze(1), Zr(2), 3], [Ze(3), Zr(4), 0], [Ze(5), Zr(6), 3], [Ze(6), [Ze(6)[0], Ze(6)[1] + OW], 1]] // type 0 avenue, 1 outer street, 2 cross street, 3 lane, 4 crossing
  for (const [z0, z1, t] of bands) Xs.forEach(([a, b]) => q(a, b, z0, z1, t, b[1] - a[1]))
  const zs = [[bands[0][1], bands[1][0], 2], [bands[1][1], bands[2][0], 2], [bands[2][1], bands[3][0], 2], [bands[3][1], bands[4][0], 2]]
  for (let k = 0; k < Xs.length - 1; k++) { const a = Xs[k][1], b = Xs[k + 1][0]; for (const [z0, z1, t] of zs) q(a, b, z0, z1, t, z1[1] - z0[1]); for (const [z0, z1, t] of bands) q(a, b, z0, z1, 4 + t, 0) }
  for (const s of [0, 1]) { const e = s ? Xs[Xs.length - 1][1] : Xs[0][0], o = [e[0], e[1] + (s ? OW : -OW)], a = s ? e : o, b = s ? o : e; for (const [z0, z1, t] of zs) q(a, b, z0, z1, 2, z1[1] - z0[1]); for (const [z0, z1, t] of bands) q(a, b, z0, z1, 4 + t, 0) } // around the ends
  return new Float32Array(V)
}
void lerp; void MAX
