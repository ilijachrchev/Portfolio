import GH from '../data/github.json'
import { S, clamp, lerp, damp, seg, E, scene } from './core.js'

// Every block is one real day on GitHub. Seen from above it is the calendar everybody knows. Lean in and it is a city.
// The plan never changes: 21 December on the left, 26 December on the right, one lot for every date. On a lot stands the last time that date came by,
// so every new day is built over the same day of the year before, and the town is always my last 365 days. The first six dates come twice and stay empty.
const LAST = new Date(Date.UTC(...GH.first.split('-').map((v, i) => +v - (i === 1 ? 1 : 0))) + (GH.days.length - 1) * 864e5), LOTS = 371
export const DATES = Array.from({ length: LOTS }, (_, i) => { if (i < 6) return null; const q = new Date(Date.UTC(2025, 11, 21 + i)); let d = new Date(Date.UTC(LAST.getUTCFullYear(), q.getUTCMonth(), q.getUTCDate())); if (d > LAST) d = new Date(Date.UTC(LAST.getUTCFullYear() - 1, q.getUTCMonth(), q.getUTCDate())); return d })
export const DAYS = DATES.map(d => (d ? GH.days[GH.days.length - 1 - Math.round((LAST - d) / 864e5)] || 0 : 0)), TOTAL = GH.total
const N = DAYS.length, COLS = Math.ceil(N / 7), MAX = Math.max(...DAYS)
export const dayName = i => DATES[i].toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const tall = c => 0.10 + (c / MAX) ** 0.80 * 11
const rank = [...DAYS].sort((a, b) => b - a)[6]
const tone = c => (!c ? 0 : c >= rank ? 5 : c < 12 ? 1 : c < 60 ? 2 : c < 130 ? 3 : 4)

const LIB = `
uniform mat4 uV; uniform mat4 uS; uniform vec4 uA; // uA: grow, flat, sweep, time
float rise(float k,float x){ float t=clamp((uA.x*1.55-(x+26.5)/53.*.75-k*.12)/.42,0.,1.); return t>=1.?1.:1.+2.4*pow(t-1.,3.)+1.4*pow(t-1.,2.); }
`
const BOX = `in vec3 a,n; in vec4 i; in vec2 j; ${LIB} // i: x, z, height, tone.  j: random, lift
float hgt(){ float g=rise(j.x,i.x); return mix(.10,i.z,max(g,0.)*(1.-uA.y))+j.y+step(.12,i.z)*(1.-uA.y)*.34*exp(-pow((i.x-uA.z)/1.5,2.)); }`
const VS = BOX + `out vec3 w,nr,l; out vec4 s; flat out vec2 k; void main(){ float h=hgt(); vec3 p=vec3(a.x*.41+i.x,a.y*h,a.z*.41+i.y); w=p; nr=n; l=vec3(a.x,a.y*h,a.z); k=vec2(i.w,h); s=uS*vec4(p,1.); gl_Position=uV*vec4(p,1.); }`
const SHADE = `
uniform highp sampler2DShadow uD; uniform vec3 uE;
float sun(vec4 s,float b){ vec3 q=s.xyz/s.w*.5+.5; if(q.z>1.||q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.; float r=0.; vec2 t=1./vec2(textureSize(uD,0)); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) r+=texture(uD,vec3(q.xy+vec2(x,y)*t*1.35,q.z-b)); return r/9.; }
vec3 C(float a,float b,float c){ return pow(vec3(a,b,c)/255.,vec3(2.2)); }`
const FS = `in vec3 w,nr,l; in vec4 s; flat in vec2 k; uniform vec4 uA; out vec4 o; ${SHADE}
void main(){ vec3 N=normalize(nr),L=normalize(vec3(-.52,.78,.46)); vec3 c=k.x<.5?C(228.,214.,190.):k.x<1.5?C(178.,190.,255.):k.x<2.5?C(104.,130.,255.):k.x<3.5?C(29.,59.,255.):k.x<4.5?C(13.,24.,74.):k.x<5.5?C(142.,28.,59.):C(110.,16.,40.);
  float d=max(dot(N,L),0.),sh=d>0.?sun(s,.0012):0.; float ao=mix(.52,1.,smoothstep(0.,1.5,w.y))*mix(1.,.86,uA.y); if(N.y>.5) ao=1.;
  // floors, one for every step of the count, and a thin bright edge where faces meet
  float fw=fwidth(l.y),fl=1.; if(N.y<.5&&k.y>.7){ float f=abs(fract(l.y/.62+.02)-.5)*.62; fl=1.-.17*(1.-smoothstep(.028,.028+fw*1.4,.31-f))*clamp(.5-fw*3.,0.,.5)*2.; }
  vec2 q=N.y>.5?abs(l.xz):vec2(abs(N.x)>.5?abs(l.z):abs(l.x),l.y>k.y-.5?1.-(k.y-l.y)*2.4:0.); float e=max(q.x,q.y),ew=fwidth(e)*1.5; float rim=smoothstep(1.-.055-ew,1.-.035,e);
  vec3 v=normalize(uE-w); float fr=pow(1.-max(dot(v,N),0.),4.)*.10; vec3 amb=mix(vec3(.30,.27,.26),vec3(.56,.58,.66),N.y*.5+.5)*ao; vec3 r=c*(amb*.82+vec3(1.04,1.,.93)*d*sh*.86)*fl+fr; r+=rim*.055*(N.y>.5?1.4:1.)*(.4+.6*sh); r+=pow(max(dot(reflect(-L,N),v),0.),26.)*.10*sh;
  o=vec4(pow(r,vec3(1./2.2)),1.); }`
const DS = BOX + `void main(){ float h=hgt(); gl_Position=uS*vec4(a.x*.41+i.x,a.y*h,a.z*.41+i.y,1.); }`
const DF = `void main(){}`
const GV = `in vec2 a; ${LIB} out vec4 s; out vec3 w; void main(){ vec3 p=vec3((a.x-.5)*120.,0.,(a.y-.5)*70.); w=p; s=uS*vec4(p,1.); gl_Position=uV*vec4(p,1.); }`
const GF = `in vec4 s; in vec3 w; out vec4 o; ${SHADE} void main(){ float k=(1.-sun(s,.0004))*.30; k*=smoothstep(60.,24.,abs(w.x))*smoothstep(35.,14.,abs(w.z)); o=vec4(vec3(.20,.03,.07)*k,k); }`

const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + i] * b[c * 4 + k]; r[c * 4 + i] = v } return r }
const persp = (f, asp, n, z) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]) }
const ortho = (l, r, b, t, n, f) => new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1])
const look = (e, c, u) => { const s = (a, b) => a.map((v, i) => v - b[i]), nz = v => { const m = Math.hypot(...v); return v.map(x => x / m) }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const z = nz(s(e, c)), x = nz(cr(u, z)), y = cr(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dt(x, e), -dt(y, e), -dt(z, e), 1]) }

export function yearScene(cv) {
  let gl = null, P = [], vb = null, W = 1, H = 1, tex = null, fbo = null, V = null, cam = null, foc = null, hov = -1, ready = false; const SZ = [2048, 1024]
  const pos = DAYS.map((c, i) => [Math.floor(i / 7) - (COLS - 1) / 2, i % 7 - 3]), lift = new Float32Array(N), inst = new Float32Array(N * 6)
  DAYS.forEach((c, i) => { inst.set([pos[i][0], pos[i][1], tall(c), tone(c), ((i * 7919) % 97) / 97, 0], i * 6) })
  const sc = scene(cv, { alpha: true, premultipliedAlpha: true, antialias: true }, [[VS, FS], [DS, DF], [GV, GF]], s => {
    gl = s.G.gl; P = s.P; const q = [], F = [[[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]
    for (const [n, u, v] of F) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 1, 2].map(k => n[k] + a * u[k] + b * v[k]); q.push(p[0], (p[1] + 1) / 2, p[2], ...n) }
    const mesh = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW); vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW)
    P.slice(0, 2).forEach(p => { p.v = gl.createVertexArray(); gl.bindVertexArray(p.v); const at = (k, n, st, o, d, b) => { const l = p.a(k); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, o); gl.vertexAttribDivisor(l, d) }; at('a', 3, 24, 0, 0, mesh); at('n', 3, 24, 12, 0, mesh); at('i', 4, 24, 0, 1, vb); at('j', 2, 24, 16, 1, vb) })
    const g = P[2]; g.v = gl.createVertexArray(); gl.bindVertexArray(g.v); const gb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(g.a('a')); gl.vertexAttribPointer(g.a('a'), 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null)
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, ...SZ); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); ready = true
  }, () => { ready = false })
  const sunM = mul(ortho(-31, 31, -9, 14, -40, 60), look([-0.52 * 30, 0.78 * 30, 0.46 * 30], [0, 0, 0], [0, 1, 0]))
  const api = {
    warm: sc.warm, sleep: sc.sleep, poll: sc.poll, hover: -1, tip: null, get dead() { return sc.dead },
    size(w, h) { W = w; H = h; const d = S.cap(1.5) * S.quality, a = Math.round(w * d), b = Math.round(h * d); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b } },
    // which day is under the pointer. a ray against 367 boxes is nothing
    pick(mx, my, grow, flat) {
      if (!cam) return -1; const { e, x, y, z, t, asp, pan } = cam, nx = (mx * 2 - 1 - pan[0]) * t * asp, ny = (1 - my * 2 - pan[1]) * t, d = [0, 1, 2].map(k => x[k] * nx + y[k] * ny - z[k]); let best = 1e9, hit = -1
      for (let i = 0; i < N; i++) { const h = lerp(0.1, inst[i * 6 + 2], (1 - flat) * grow), lo = [pos[i][0] - 0.46, 0, pos[i][1] - 0.46], hi = [pos[i][0] + 0.46, h + lift[i], pos[i][1] + 0.46]; let a = 0, b = 1e9; for (let k = 0; k < 3; k++) { const u = (lo[k] - e[k]) / d[k], v = (hi[k] - e[k]) / d[k]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)) } if (a < b && a < best) { best = a; hit = i } }
      return hit
    },
    draw(o) { // o: q 0 seen from above, 1 down in the streets.  grow, sweep, hover
      if (!sc.poll() || !ready) return false; const q = E.ioS(clamp(o.q)), asp = W / H, small = W < 821, f = lerp(0.42, 0.50, q)
      // the camera swings from straight above to the corner where the last weeks stand
      const far = 27.6 / (Math.tan(f / 2) * asp) * (small ? 1 : 1.04 * Math.max(1, asp / 1.62)), sway = S.reduced ? [0, 0] : [(S.px - 0.5), (S.py - 0.5)], cm = o.cam || (small ? [1.3, 0.40, 84, 11.5, 0, 0, 0.06, -0.33] : [1.18, 0.33, 38, 14, 3, 0, 0.26, 0.12]), a = lerp(0, cm[0], q) + sway[0] * 0.10 * q, el = lerp(1.5700, cm[1], q) + sway[1] * 0.05 * q, D = lerp(far, cm[2] * (small ? 1 : Math.max(1, 1.6 / asp)), q)
      const c = [lerp(0, cm[3], q), lerp(0, cm[4], q), lerp(o.drop || 0, cm[5], q)], e = [c[0] + Math.sin(a) * Math.cos(el) * D, c[1] + Math.sin(el) * D, c[2] + Math.cos(a) * Math.cos(el) * D], up = [0, q < 0.02 ? 0 : 1, q < 0.02 ? -1 : -1e-3], M = look(e, c, up); const pan = [(cm[6] || 0) * q, (cm[7] || 0) * q], J = persp(f, asp, 1, 600); J[8] = -pan[0]; J[9] = -pan[1]; V = mul(J, M)
      cam = { e, x: [M[0], M[4], M[8]], y: [M[1], M[5], M[9]], z: [M[2], M[6], M[10]], t: Math.tan(f / 2), asp, pan }
      let mv = false; for (let i = 0; i < N; i++) { const w = i === o.hover ? 0.75 : 0; if (Math.abs(lift[i] - w) > 0.002) { lift[i] = S.reduced ? w : damp(lift[i], w, i === o.hover ? 16 : 9, S.dt); mv = true } inst[i * 6 + 5] = lift[i]; inst[i * 6 + 3] = i === o.hover ? 6 : tone(DAYS[i]) } if (mv || hov !== o.hover) { hov = o.hover; gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst) }
      const A = [o.grow, 1 - seg(q, 0.05, 0.62), o.sweep, S.t], put = p => { gl.useProgram(p.p); gl.bindVertexArray(p.v); p.u.uV && gl.uniformMatrix4fv(p.u.uV, false, V); gl.uniformMatrix4fv(p.u.uS, false, sunM); p.u.uA && gl.uniform4f(p.u.uA, ...A); p.u.uE && gl.uniform3f(p.u.uE, ...e); p.u.uD && gl.uniform1i(p.u.uD, 0) }
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, ...SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); put(P[1]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, N); gl.disable(gl.POLYGON_OFFSET_FILL)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); put(P[2]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.CULL_FACE); put(P[0]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, N); gl.bindVertexArray(null)
      const scr = p => { const r = [0, 1, 3].map(k => V[k] * p[0] + V[4 + k] * p[1] + V[8 + k] * p[2] + V[12 + k]); return [(r[0] / r[2] * 0.5 + 0.5) * W, (0.5 - r[1] / r[2] * 0.5) * H] }; api.month = col => scr([col - (COLS - 1) / 2 - 0.41, 0.1, -4.25])
      // where the tip of a block is on the screen
      api.at = i => { const h = lerp(0.1, inst[i * 6 + 2], (1 - A[1])) + lift[i], p = scr([pos[i][0], h, pos[i][1]]); return p }
      return true
    },
  }
  return api
}
