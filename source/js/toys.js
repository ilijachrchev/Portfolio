import { S, $, $$, clamp, lerp, damp, inv, seg, E, rng, TAU, scene, job } from './core.js'


// 1. ---------------------------------------------------------------------------
// Clouds hide a city by the sea. The radar strip looks straight through them and
// shows the water climbing the streets.
const CLOUD = `
uniform sampler2D uMap,uNoi,uMask; uniform vec2 uRes; uniform float uT,uLvl,uAsp; out vec4 o;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float fb(vec2 p){ return texture(uNoi,p).r*.52+texture(uNoi,p*2.03+.3).g*.26+texture(uNoi,p*4.1+.7).b*.14+texture(uNoi,p*8.3).a*.08; }
vec3 C(float a,float b,float c){ return vec3(a,b,c)/255.; }
void main(){
  vec2 q=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes; vec2 p=vec2(q.x*uAsp,q.y);
  vec4 m=texture(uMap,q); float mask=texture(uMask,vec2(q.x,.5)).r;
  float bld=smoothstep(.35,.65,m.r), sea=smoothstep(.4,.6,m.b), park=smoothstep(.4,.6,m.a<.75?1.:0.);
  // what a normal camera would see if it could
  vec3 day=mix(C(244.,235.,220.),mix(C(222.,205.,176.),C(196.,170.,138.),step(.5,fract(m.r*7.))),bld); day=mix(day,C(120.,140.,255.),sea);
  float n=fb(p*.21+vec2(uT*.0065,uT*.0016)), n2=fb(p*.21+vec2(uT*.0065-.020,uT*.0016-.026)); float cov=smoothstep(.20,.44,n);
  float shd=smoothstep(.24,.50,fb((p+vec2(-.05,-.07))*.21+vec2(uT*.0065,uT*.0016))); day*=1.-.38*shd;
  float lit=clamp((n-n2)*5.5+.62,0.,1.); vec3 cl=mix(C(150.,164.,226.),vec3(1.),lit); cl=mix(cl,vec3(1.),smoothstep(.62,.86,n)*.5);
  vec3 opt=mix(day,cl,cov);
  // what the radar sees
  float sp=h2(floor(gl_FragCoord.xy/2.)+floor(uT*7.)); float sp2=h2(floor(gl_FragCoord.xy/2.)*1.7);
  vec3 rad=C(11.,20.,55.); float br=.35+.65*fract(m.r*7.); rad=mix(rad,mix(C(56.,72.,150.),C(176.,188.,246.),br*(.35+.65*sp2)),bld*(.55+.45*sp)); rad+=C(30.,38.,84.)*sp*.35*(1.-bld);
  float fl=m.g; float w=smoothstep(uLvl+.012,uLvl-.012,fl); float edge=smoothstep(.022,.0,abs(fl-uLvl))*(1.-bld);
  vec3 wat=C(36.,68.,255.)*(.92+.16*texture(uNoi,p*3.+uT*.03).r); rad=mix(rad,wat,max(w*(1.-bld*.82),sea)); rad=mix(rad,vec3(1.),edge*.85*(1.-sea));
  vec3 c=mix(opt,rad,smoothstep(.02,.98,mask));
  o=vec4(c,1.);
}`
function* cityMap(asp) {
  const H = 400, W = Math.round(H * asp), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), R = rng(11)
  // streets are black, blocks are grey levels, blue is water
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
  const grid = (x, y, w, h, a, bw, bh, st) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); g.rotate(a); const L = Math.hypot(w, h); for (let v = -L / 2; v < L / 2; v += bh + st) for (let u = -L / 2; u < L / 2; u += bw + st) { const k = 0.70 + R() * 0.29, s = Math.round(k * 255); g.fillStyle = `rgb(${s},0,0)`; const cut = 2.2; g.beginPath(); g.moveTo(u + cut, v); g.lineTo(u + bw - cut, v); g.lineTo(u + bw, v + cut); g.lineTo(u + bw, v + bh - cut); g.lineTo(u + bw - cut, v + bh); g.lineTo(u + cut, v + bh); g.lineTo(u, v + bh - cut); g.lineTo(u, v + cut); g.closePath(); g.fill() } g.restore() }
  grid(0, 0, W * 0.40, H * 0.52, -0.32, 21, 15, 4.6); yield; grid(W * 0.36, 0, W * 0.50, H * 0.44, 0.22, 17, 17, 4.6); yield; grid(0, H * 0.50, W * 0.46, H * 0.5, 0.10, 24, 14, 5); yield; grid(W * 0.42, H * 0.42, W * 0.44, H * 0.58, -0.55, 18, 18, 4.6); yield
  yield
  // old town: small crooked blocks
  g.save(); g.beginPath(); g.ellipse(W * 0.40, H * 0.47, W * 0.10, H * 0.15, 0, 0, TAU); g.clip(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { const s = Math.round((0.72 + R() * 0.27) * 255); g.fillStyle = `rgb(${s},0,0)`; g.save(); g.translate(W * (0.29 + R() * 0.22), H * (0.31 + R() * 0.32)); g.rotate(R() * 1.4 - 0.7); g.fillRect(-5, -4, 7 + R() * 6, 5 + R() * 5); g.restore() } g.restore()
  yield
  // avenues
  g.strokeStyle = '#000'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, H * 0.18); g.lineTo(W * 0.86, H * 0.62); g.moveTo(W * 0.18, H); g.lineTo(W * 0.66, 0); g.stroke()
  yield
  // river, coast, port
  const water = () => { g.beginPath(); g.moveTo(-10, H * 0.70); g.bezierCurveTo(W * 0.16, H * 0.60, W * 0.20, H * 0.80, W * 0.42, H * 0.76); g.bezierCurveTo(W * 0.60, H * 0.72, W * 0.66, H * 0.86, W * 0.90, H * 0.80) }
  g.strokeStyle = '#000'; g.lineWidth = 26; water(); g.stroke(); g.strokeStyle = 'rgb(0,0,255)'; g.lineWidth = 15; water(); g.stroke()
  g.fillStyle = 'rgb(0,0,255)'; g.beginPath(); g.moveTo(W * 0.885, -5); g.bezierCurveTo(W * 0.87, H * 0.3, W * 0.845, H * 0.45, W * 0.86, H * 0.6); g.lineTo(W * 0.80, H * 0.62); g.lineTo(W * 0.80, H * 0.70); g.lineTo(W * 0.86, H * 0.70); g.bezierCurveTo(W * 0.85, H * 0.85, W * 0.87, H, W * 0.86, H + 5); g.lineTo(W + 5, H + 5); g.lineTo(W + 5, -5); g.closePath(); g.fill()
  g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(W * 0.80, H * 0.60); g.lineTo(W * 0.93, H * 0.55); g.lineTo(W * 0.95, H * 0.66); g.stroke()
  yield
  const im = g.getImageData(0, 0, W, H), d = im.data, N = W * H, D = new Float32Array(N).fill(1e6), cost = new Float32Array(N)
  yield
  for (let i = 0; i < N; i++) { const b = d[i * 4] > 90; cost[i] = b ? 5.5 : 1; if (d[i * 4 + 2] > 120) D[i] = 0 }
  // water travels along streets, slowly through blocks
  for (let k = 0; k < 5; k++) {
    for (let y = 0; y < H; y++) { if (!(y & 31)) yield; for (let x = 0; x < W; x++) { const i = y * W + x; let v = D[i]; if (x) v = Math.min(v, D[i - 1] + cost[i]); if (y) v = Math.min(v, D[i - W] + cost[i]); if (x && y) v = Math.min(v, D[i - W - 1] + cost[i] * 1.41); if (y && x < W - 1) v = Math.min(v, D[i - W + 1] + cost[i] * 1.41); D[i] = v } }
    for (let y = H - 1; y >= 0; y--) { if (!(y & 31)) yield; for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = D[i]; if (x < W - 1) v = Math.min(v, D[i + 1] + cost[i]); if (y < H - 1) v = Math.min(v, D[i + W] + cost[i]); if (x < W - 1 && y < H - 1) v = Math.min(v, D[i + W + 1] + cost[i] * 1.41); if (x && y < H - 1) v = Math.min(v, D[i + W - 1] + cost[i] * 1.41); D[i] = v } }
  }
  let mx = 1; for (let i = 0; i < N; i++) if (D[i] < 1e5) mx = Math.max(mx, D[i]); mx = Math.min(mx, H * 0.95)
  for (let i = 0; i < N; i++) { d[i * 4 + 1] = Math.min(255, D[i] / mx * 255); d[i * 4 + 3] = 255 }
  g.putImageData(im, 0, 0); return c
}
function* noiseTile(n = 256) {
  const d = new Uint8Array(n * n * 4)
  for (let ch = 0; ch < 4; ch++) {
    const R = rng(31 + ch * 7), acc = new Float32Array(n * n); let amp = 1, tot = 0
    for (let f = 4; f <= 64; f *= 2) { const L = new Float32Array(f * f); for (let i = 0; i < L.length; i++) L[i] = R(); for (let y = 0; y < n; y++) { if (!(y & 63)) yield; for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, xi = u | 0, yi = v | 0, fx = u - xi, fy = v - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), p = L[yi * f + xi], q = L[yi * f + (xi + 1) % f], r = L[((yi + 1) % f) * f + xi], s = L[((yi + 1) % f) * f + (xi + 1) % f]; acc[y * n + x] += amp * ((p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + s * a) * b) } } tot += amp; amp *= 0.55 }
    yield; let lo = 9, hi = -9; for (const v of acc) { lo = Math.min(lo, v); hi = Math.max(hi, v) } for (let i = 0; i < acc.length; i++) d[i * 4 + ch] = (acc[i] - lo) / (hi - lo) * 255
  }
  return { d, n }
}
export function radarToy(card) {
  const cv = $('[data-toy]', card), sat = $('[data-sat]', card)
  let G = null, pr, tm, tn, tk, W = 0, H = 0, asp = 0, mAsp = 0, x = 0.18, w = 1, h = 1, noise = null, city = null, busyN = false, want = 0
  const mask = new Uint8Array(256 * 4), mf = new Float32Array(256)
  const sc = scene(cv, { alpha: true, premultipliedAlpha: true, powerPreference: 'default' }, [['in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }', CLOUD]], s => {
    G = s.G; pr = s.P[0]; const { gl } = G; tm = null; mAsp = 0
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = pr.a('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
  })
  const par = (gl, wrap, mip) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR) }
  return {
    size(a, b) {
      w = a; h = b; const d = S.cap(w < 700 ? 1.8 : 1.25) * S.quality; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } asp = W / H
      if (!noise && !busyN) { busyN = true; job(noiseTile(), 'noise').then(r => { noise = r }) }
      if (Math.abs(asp - want) > 0.02) { const k = want = asp; job(cityMap(k), 'city').then(c => { if (k === want) city = { asp: k, c } }) }
    },
    warm: () => { sc.warm(); if (sc.dead) { cv.style.background = `url(${cv.dataset.still}) 50% 50% / cover no-repeat`; if (sat) sat.style.display = 'none'; $('.hint', card).hidden = true } }, sleep: sc.sleep, poll: sc.poll,
    tick(dt, ptr, lvl) {
      if (!sc.poll()) return; const { gl } = G
      if (!noise) return
      if (!tm) { tm = gl.createTexture(); tn = gl.createTexture(); tk = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tn); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, noise.n, noise.n, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise.d); gl.generateMipmap(gl.TEXTURE_2D); par(gl, gl.REPEAT, true); mAsp = 0 }
      if (city && city.asp !== mAsp) { mAsp = city.asp; gl.bindTexture(gl.TEXTURE_2D, tm); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, city.c); par(gl, gl.CLAMP_TO_EDGE) }
      if (!mAsp) return
      const auto = 0.5 + Math.sin(S.t * 0.42 - 1) * 0.40, tx = ptr.on ? ptr.x : auto; x = S.reduced ? 0.5 : damp(x, tx, ptr.on ? 7 : 2.2, dt)
      const hw = w < 700 ? 0.20 : 0.105
      for (let i = 0; i < 256; i++) { const q = Math.abs((i + 0.5) / 256 - x); const v = q < hw ? 1 : 0; mf[i] = Math.max(v, mf[i] - dt * 0.42); const e = mf[i]; mask[i * 4] = Math.round((e * e * (3 - 2 * e)) * 255) }
      gl.viewport(0, 0, W, H); gl.useProgram(pr.p)
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, mask); par(gl, gl.CLAMP_TO_EDGE)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tm); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tn)
      gl.uniform1i(pr.u.uMap, 0); gl.uniform1i(pr.u.uNoi, 1); gl.uniform1i(pr.u.uMask, 2); gl.uniform2f(pr.u.uRes, W, H); gl.uniform1f(pr.u.uT, S.reduced ? 20 : S.t + 20); gl.uniform1f(pr.u.uAsp, asp); gl.uniform1f(pr.u.uLvl, lvl)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (sat) { sat.style.transform = `translate3d(${(x * w).toFixed(1)}px,0,0)`; sat.style.setProperty('--hw', (hw * w).toFixed(1) + 'px') }
    },
  }
}
