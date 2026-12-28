import { clamp, lerp, caps, TAU } from './core.js'
// Me from behind, in the same dots as my face: short hair, neck, and the jacket with everything on it.
// And from the front I wear that jacket open, over the T shirt from the photo.
const rgb = (r, g, b) => [r / 255, g / 255, b / 255]
export function* backside(out, o) {
  const { at, TW, TH, UN, PITCH, CX, CY, depth, toHead, R, art } = o, N = out.length, XM = 615, YN = 670, LE = new Float32Array(1300), RI = new Float32Array(1300), ZL = new Float32Array(1300), ZR = new Float32Array(1300)
  // where he ends left and right in every row, and how deep he is there
  for (let y = 0; y < 1200; y += 2) { let a = -1, b = -1; for (let x = 0; x < 1220; x += 2) if (at(x / UN - 0.5, y / UN - 0.5, TW, 0, TW, TH) > 0.5) { if (a < 0) a = x; b = x } if (a < 0) { a = b = XM } LE[y] = LE[y + 1] = a; RI[y] = RI[y + 1] = b; ZL[y] = ZL[y + 1] = depth(a + 9, y); ZR[y] = ZR[y + 1] = depth(b - 9, y); if (!(y & 63)) yield }
  if (/127\.0\.0\.1/.test(location.host)) window.__rows = [...Array(60)].map((_, i) => { const y = i * 20; return [y, LE[y], RI[y], (RI[y] - LE[y]) / 2, (RI[y] + LE[y]) / 2, ZL[y], ZR[y]] })
  const soft = (A, y, r = 14) => { let s = 0, n = 0; for (let j = -r; j <= r; j += 2) { const q = y + j; if (q >= 14 && q < 1198) { s += A[q | 0]; n++ } } return n ? s / n : A[y | 0] }, half = y => (RI[y | 0] - LE[y | 0]) / 2, mid = y => (RI[y | 0] + LE[y | 0]) / 2
  // ---- the jacket, seen from behind
  const c = document.createElement('canvas'), z = 0.5; c.width = 1220 * z; c.height = 1200 * z; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(z, z)
  const seam = y => half(clamp(y, 640, 1180)) * 0.70 + 6 - 50 * clamp(1 - (y - YN) / 170); g.fillStyle = '#7C1531'; g.fillRect(0, 0, 1220, 1200); for (const s of [-1, 1]) { g.fillStyle = '#EADFCB'; g.beginPath(); g.moveTo(XM + s * 900, 600); for (let y = 640; y <= 1200; y += 12) g.lineTo(XM + s * seam(y), y); g.lineTo(XM + s * 900, 1200); g.closePath(); g.fill(); g.strokeStyle = '#4A0A1B'; g.lineWidth = 9; g.beginPath(); for (let y = 660; y <= 1200; y += 12) g.lineTo(XM + s * seam(y), y); g.stroke() }
  if (art) { const k = 500 / art.R0; g.textAlign = 'center'; g.lineJoin = 'round'; for (const l of art.words) { g.save(); g.translate(XM + l.x * k, YN + (l.y - art.yc) * k); g.rotate(l.r); g.font = l.fs * k + 'px Tanker, Impact, sans-serif'; const m = g.measureText('H').actualBoundingBoxAscent / 2; g.lineWidth = 15; g.strokeStyle = '#1C2C74'; g.strokeText(caps(l.c), 0, m); g.fillStyle = '#FFF7E8'; g.fillText(caps(l.c), 0, m); g.restore() } const q = art.first; if (q) { g.save(); g.translate(XM + q.x * k, YN + (q.y - art.yc) * k); g.fillStyle = '#F4EBDC'; g.fillRect(-q.w * k / 2, -q.h * k / 2, q.w * k, q.h * k); g.fillStyle = '#2947FF'; g.beginPath(); g.arc(-q.w * k / 2 + 12, 0, 42, 0, 7); g.fill(); g.restore() } }
  const ring = (a, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = -20; i <= 20; i++) { const u = i / 20, x = XM + u * 174, y = YN + lerp(-43 + 50 * u * u, 31 + 34 * u * u, a); i > -20 ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke() }; ring(0.5, 78, '#0F1A4C'); ring(0.30, 13, '#F4EBDC'); ring(0.72, 13, '#F4EBDC')
  const px = g.getImageData(0, 0, c.width, c.height).data; yield
  const pick = (x, y) => { const i = ((clamp(y * z, 0, c.height - 1) | 0) * c.width + (clamp(x * z, 0, c.width - 1) | 0)) * 4; return [px[i] / 255, px[i + 1] / 255, px[i + 2] / 255] }, lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v) }
  // ---- a skull, not a hood: how far back the head goes in every row, and how wide it is behind the ears and under the jaw
  const curve = pts => y => { let i = 0; while (i < pts.length - 2 && y > pts[i + 1][0]) i++; const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], t = clamp((y - p1[0]) / (p2[0] - p1[0])), m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2 }
  const BACK = curve([[50, -258], [60, -294], [76, -328], [100, -358], [135, -384], [180, -404], [230, -415], [285, -418], [335, -412], [385, -396], [430, -374], [470, -350], [510, -329], [550, -313], [590, -305], [640, -306]])
  const INNER = curve([[50, 30], [60, 74], [80, 121], [100, 150], [125, 174], [155, 192], [190, 203], [240, 206], [300, 201], [350, 192], [400, 181], [440, 169], [480, 151], [520, 138], [560, 131], [600, 129], [640, 134]])
  // ---- dots, row by row round the back. they start and end exactly where the front ends
  let row = 0; for (let y = 16; y < 1195; y += PITCH * 0.866, row++) {
    if (!(row & 3)) yield; const L = LE[y | 0], Q = RI[y | 0], h = (Q - L) / 2; if (h < 5) continue; const head = y < 640, m = (L + Q) / 2, zl = soft(ZL, y), zr = soft(ZR, y), D = head ? Math.max(24, (zl + zr) / 2 - BACK(y)) : lerp(175, 150, clamp((y - 660) / 200)) * Math.min(1, h / 190), hin = head ? INNER(y) : h, sp = a => PITCH / Math.max(8, Math.hypot(h * Math.sin(a), D * Math.cos(a)))
    let a = (row % 2) * 0.5 * sp(0), i = -1; for (; a <= Math.PI; a += sp(a)) {
      i++; const f = a / Math.PI, ca = Math.cos(a), sa = Math.sin(a), sq = head ? 0.92 : 0.62, pin = clamp(sa / 0.42), x = m + lerp(h, hin, pin * pin * (3 - 2 * pin)) * ca, zz = lerp(zr, zl, f) - D * Math.pow(sa, sq); let nx = ca / h, nz = sa / D; const nl = Math.hypot(nx, nz) || 1; nx /= nl
      const r = R(), end = clamp((1120 - y) / 300), w2 = clamp(1.25 - Math.abs(x - CX) / 560 * clamp((y - 700) / 260)), keep = end * w2 * 1.3; if (r > keep) continue
      let C, size; const cu = (x - XM) / 174, jac = y > (Math.abs(cu) < 1.02 ? YN - 43 + 50 * cu * cu : 640) && y > 600
      if (jac) { C = pick(2 * XM - x, y); const l = lum(C); size = 0.31 + 0.235 * Math.sqrt(l); const w = 0.86 + 0.24 * vn(x * 0.020 + 3, y * 0.013); C = C.map(v => Math.min(1, v * w)) } else {
        // short hair that grows out of a whorl and fades to the skin at the neck and round the ears
        const cx = m + 18, cy = 170, dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy), an = Math.atan2(dy, dx), line = lerp(492, 318, clamp(Math.abs(ca) ** 2.4)), fade = clamp((line + 84 - y) / 200), g1 = vn(an * 15 + rr * 0.032, rr * 0.034), g2 = vn(x * 0.13, y * 0.050 + 7), g3 = vn(x * 0.030 + 11, y * 0.022), st = clamp((g1 * 0.55 + g2 * 0.30 + g3 * 0.40 - 0.36) * 2.1), li = clamp(0.16 + 0.50 * sa * sa + 0.42 * clamp((230 - y) / 190) - 0.20 * clamp((y - 330) / 120))
        const ey = (y - 396) / 78, ear = Math.abs(ey) < 1 && sa < 0.20 * Math.sqrt(1 - ey * ey), k = ear ? 0 : fade * fade * (3 - 2 * fade), hs = clamp(st * li * 1.25 + li * 0.10), hc = [lerp(0.070, 0.40, hs * hs), lerp(0.115, 0.50, hs * hs), lerp(0.46, 1, Math.sqrt(hs))], sh = clamp(0.25 + 0.80 * sa - 0.16 * clamp((y - 560) / 90)), sk = sh > 0.62 ? [lerp(0.60, 0.965, (sh - 0.62) / 0.38), lerp(0.66, 0.925, (sh - 0.62) / 0.38), lerp(1, 0.87, (sh - 0.62) / 0.38)] : [lerp(0.11, 0.60, sh / 0.62), lerp(0.22, 0.66, sh / 0.62), 1]
        const mix = clamp(k * 1.35 - 0.35 * (1 - k) * h2(i, row)); C = sk.map((v, j) => lerp(v, hc[j], mix)); size = lerp(0.27 + 0.24 * sh, 0.17 + 0.25 * hs, mix)
      }
      const ze = lerp(zr, zl, f), un = 1 - ze / 1900, e = [(x - CX) * un, (y - CY) * un, zz, 0.5, size, R(), (row % 3 === 0 && i % 3 === 0 ? 1 : 0) + 4, nx * 0.98, head && y < 170 ? -0.55 * (1 - y / 170) : 0, clamp((r / keep - 0.62) * 1.6) * (y > 760 ? 1 : 0)]; const nn = Math.hypot(e[7], e[8]); if (nn > 0.99) { e[7] *= 0.99 / nn; e[8] *= 0.99 / nn } e.push([...C, jac ? 1 : 0.95]); out.push(e)
    }
  }
  // ---- the jacket from the front
  for (let i = 0; i < N; i++) {
    if (!(i & 4095)) yield; const q = out[i], un = 1 - q[2] / 1900, x = q[0] / un + CX, y = q[1] / un + CY; if (y < 640) continue; const d = Math.abs(x - 613), op = y < 730 ? lerp(150, 182, clamp((y - 640) / 90)) : lerp(182, 138, clamp((y - 730) / 460)); if (d < op) continue
    const tn = q[3], into = d - op, w = half(y) || 400, side = Math.abs(x - mid(y)), sm = w * 0.70 - 50 * clamp(1 - (y - YN) / 170); let C = rgb(142, 26, 56), a = 0.94; if (side > sm) C = rgb(240, 229, 208); if (Math.abs(side - sm) < 5) C = rgb(60, 9, 24)
    if (y < 812 && into < 42) { C = rgb(20, 33, 92); const b = into / 42; if ((b > 0.20 && b < 0.36) || (b > 0.62 && b < 0.80)) C = rgb(244, 235, 220) } else if (into < 5) C = rgb(74, 12, 30); else { const sn = ((y - 850) % 104 + 104) % 104 - 52; if (y > 830 && Math.hypot(into - 24, sn) < 10.5) C = rgb(244, 235, 220) }
    const f = 0.62 + 0.95 * tn; q.push([...C.map(v => Math.min(1, v * f)), a]); q[4] = Math.max(q[4], 0.30 + 0.20 * Math.sqrt(lum(C)))
  }
  // how large the jacket looks from behind: the camera of the section before needs to know
  { const y = 842, ze = (soft(ZL, y) + soft(ZR, y)) / 2, D = lerp(175, 150, clamp((y - 660) / 200)) * Math.min(1, half(y) / 190), un = 1 - ze / 1900, s = 1900 / (1900 + 140 + ze - D); o.rear({ a: un * s, x: (8 - (XM - CX) * un) * s, y: (y - CY) * un * s, at: [XM, y] }) }
  void TAU; void toHead
}
