// Small solids made in code: pipes and turned shapes. They share the gloss of the 8.
// a mesh is { v: x,y,z, nx,ny,nz, s per corner, i: triangles, g: direction of a pipe }
export const GLOSS = `
float soft(vec3 r,vec3 c,vec2 s){ vec3 x=normalize(cross(vec3(0.,1.,0.),c)),y=cross(c,x); float d=dot(r,c); vec2 q=vec2(dot(r,x),dot(r,y))/max(d,.001); vec2 e=smoothstep(s+.22,s-.10,abs(q)); return e.x*e.y*step(0.,d); }
vec3 gloss(vec3 N,vec3 A,vec3 H,vec3 D){ float nz=N.z; if(nz<0.) return D*(.30+.25*(1.+nz)); vec3 V=vec3(0.,0.,1.),R=reflect(-V,N),L=normalize(vec3(-.45,.75,.62)); float d=dot(N,L)*.5+.5; vec3 c=mix(D,A,smoothstep(.12,.62,d)); c=mix(c,H,smoothstep(.62,1.02,d)*.75); c+=H*.16*pow(1.-nz,2.5);
  float box=soft(R,normalize(vec3(-.35,.80,.50)),vec2(.62,.20)),strip=soft(R,normalize(vec3(.92,.10,.38)),vec2(.10,.80)),low=soft(R,normalize(vec3(-.2,-.95,.25)),vec2(.9,.12)),fr=.05+.95*pow(1.-nz,5.); return c+vec3(1.)*(box*.52+strip*.22+low*.10)*(.55+fr); }`
const pack = (V, I) => ({ v: new Float32Array(V), i: new Uint16Array(I) })
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }

// a pipe along points. the fourth number of a point is how far along it is
export function tube(P, r, sides = 16) {
  const V = [], I = [], G = [], n = P.length; let a = null, len = 0
  for (let i = 0; i < n; i++) {
    const t = norm(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])); if (i) len += Math.hypot(...sub(P[i], P[i - 1])); const s = P[i][3] === undefined ? len : P[i][3]
    if (!a) a = norm(cross(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])); const k = a[0] * t[0] + a[1] * t[1] + a[2] * t[2]; a = norm([a[0] - t[0] * k, a[1] - t[1] * k, a[2] - t[2] * k]); const b = cross(t, a)
    for (let j = 0; j <= sides; j++) { const w = j / sides * Math.PI * 2, c = Math.cos(w), q = Math.sin(w), N = [0, 1, 2].map(x => a[x] * c + b[x] * q); V.push(P[i][0] + N[0] * r, P[i][1] + N[1] * r, P[i][2] + N[2] * r, ...N, s); G.push(...t) }
    if (i) for (let j = 0; j < sides; j++) { const o = (i - 1) * (sides + 1) + j, p = o + sides + 1; I.push(o, p, o + 1, o + 1, p, p + 1) }
  }
  return { ...pack(V, I), g: new Float32Array(G) }
}
// turned on a lathe around the y axis. profile: radius, height
export function lathe(P, n = 32, up = 0) {
  let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1] } const f = up ? (P[1][0] > P[0][0] ? -up : up) : A >= 0 ? 1 : -1
  const V = [], I = [], m = P.length, D = (i, j) => { const d = [P[j][0] - P[i][0], P[j][1] - P[i][1]], l = Math.hypot(...d) || 1; return [d[1] / l * f, -d[0] / l * f] }
  const N = P.map((_, i) => { const a = i ? D(i - 1, i) : D(i, i + 1), b = i < m - 1 ? D(i, i + 1) : a, s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s) || 1; return [s[0] / l, s[1] / l] })
  for (let j = 0; j <= n; j++) { const w = j / n * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); for (let i = 0; i < m; i++) V.push(P[i][0] * c, P[i][1], P[i][0] * s, N[i][0] * c, N[i][1], N[i][0] * s, 0); if (j) for (let i = 0; i < m - 1; i++) { const o = (j - 1) * m + i, p = o + m; I.push(o, p, o + 1, o + 1, p, p + 1) } }
  return pack(V, I)
}
