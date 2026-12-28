// The thought over his head: round balls that melt into each other. It is drawn in a thread of its own (a worker), so it keeps floating while the page
// behind the loading screen is being built. Browsers that cannot do that draw it in the page (boot.js).
const N = 12, LEN = 4 // nine balls around his thought and three on the way up from his head
const VERT = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }'
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uO; uniform float uK, uH; uniform vec4 uB[${N}], uE; out vec4 o;
// uO: where this picture begins on the page. uB: balls, x y radius. uE: the calm middle of the thought
float dist(vec2 p, float k){ // how far outside of the thought, soft where two balls meet
  float s = 0.;
  for(int i=0;i<${N};i++){ vec4 b = uB[i]; if(b.z < .05) continue; float l = length(p-b.xy)+1e-5; if(l > b.z + 9.*k) continue; s += exp(-(l-b.z)/k); }
  if(uE.z > .5){ vec2 e = (p-uE.xy)/uE.zw; float l = length(e)+1e-5; vec2 h = e/uE.zw; float n = length(h)+1e-6; s += exp(-clamp((l-1.)*l/n, -200., 900.)/k); }
  return -k*log(max(s,1e-30)); }
vec3 side(vec2 p){ // the skin of it
  vec3 n = vec3(0.); float k = 5.5;
  for(int i=0;i<${N};i++){ vec4 b = uB[i]; if(b.z < .05) continue; vec2 q = p-b.xy; float l = length(q), h = sqrt(max(b.z*b.z-l*l,0.)); vec3 m = normalize(vec3(q, max(h,.001))); n += m*exp(clamp((h - 2.*max(l-b.z,0.) - b.z*.12)/k,-60.,60.)); }
  if(uE.z > .5){ vec2 e = (p-uE.xy)/uE.zw; float l2 = dot(e,e), cz = uE.w*.86, h = cz*sqrt(max(1.-l2,0.)); vec3 m = normalize(vec3(e/uE.zw, max(sqrt(max(1.-l2,0.)),.001)/cz)); n += m*exp(clamp((h - 60.*max(sqrt(l2)-1.,0.))/k,-60.,60.)); }
  return normalize(n+vec3(0.,0.,1e-5)); }
vec3 white(vec3 n){ float l = dot(n, normalize(vec3(-.40,-.74,.62))); vec3 c = mix(vec3(.700,.725,.835), vec3(1.), smoothstep(-.62,.50,l)); c += vec3(.120,.070,.010)*max(0.,n.y)*(1.-smoothstep(-.35,.55,l)); return min(c, vec3(1.)); }
void main(){
  vec2 p = uO + vec2(gl_FragCoord.x, uH - gl_FragCoord.y)/uK; float px = .75/uK, d = dist(p, 5.), a = 0.; vec3 c = vec3(0.);
  if(d > -1.) a = .215*smoothstep(26.,-22.,dist(p - vec2(5.,15.), 9.)); // its soft shadow in the air
  if(d < 1.5){ float m = smoothstep(px,-px,d); c = white(side(p))*m; a = a*(1.-m) + m; }
  o = vec4(c, a);
}`
const cl = v => (v < 0 ? 0 : v > 1 ? 1 : v)
const pop = t => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(10.5 * t) * (1 - t)) // blown up, a little too far, and back

// told: { g, k, box } where everything stands. { t0 } it begins. { land } the moment the number says 100: there it stands quite still. { rest } a picture of it at rest, please
export function thought(cv, answer) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const U = {}; for (const n of ['uO', 'uK', 'uH', 'uB', 'uE']) U[n] = gl.getUniformLocation(p, n)
  const B = new Float32Array(N * 4), now = () => (performance.timeOrigin + performance.now()) / 1000
  let q = null, t0 = 0, land = 0, on = true, last = 0, slow = 0, skip = 0, n = 0
  const draw = (t, env) => {
    const { g, k, box } = q, fl = Math.sin(t * 1.9) * 2.4 * env * g.u, e = pop((t - 0.46) / 0.6)
    g.L.forEach((b, i) => { B[i * 4] = b.x; B[i * 4 + 1] = b.y + (b.dot ? fl * (0.4 * (i - 8) / 3 - 1) : 0); B[i * 4 + 2] = Math.max(0, b.r * pop((t - b.t) / 0.55) * (1 + 0.020 * env * Math.sin(t * 2.3 + b.w))) }) // the whole thought is moved up and down by the page. the small balls near his head move less
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.uO, box[0], box[1]); gl.uniform1f(U.uK, k); gl.uniform1f(U.uH, cv.height); gl.uniform4fv(U.uB, B); gl.uniform4f(U.uE, g.E[0], g.E[1], g.E[2] * e, g.E[3] * e); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const env = s => (land ? cl((land - s) / 0.85) ** 2 * (3 - 2 * cl((land - s) / 0.85)) : 1)
  const paint = () => { const s = now(); if (q && t0) draw(s - t0, env(s)) }
  const tick = () => {
    if (!on) return; requestAnimationFrame(tick); const s = now(), dt = s - last; last = s; if (!q || !t0) return
    if (dt < 0.2) slow = dt > 0.024 ? slow + dt : Math.max(0, slow - dt * 0.4); if (slow > 0.25) { slow = 0; skip = Math.min(3, skip + 1) } // a weak graphics card: once it is blown up, it floats just as well with fewer pictures of it
    if (land && s > land + 0.1) return; if (skip && s - t0 > 1.4 && n++ % (skip + 1)) return; paint()
  }
  requestAnimationFrame(tick)
  return m => {
    if (m.end) { on = false; const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); return }
    if (m.g) { q = m; cv.width = m.box[2]; cv.height = m.box[3]; paint() } if (m.t0) { t0 = m.t0; paint() } if (m.land !== undefined) land = m.land
    if (m.rest && q) { draw(LEN * 9, 0); createImageBitmap(cv).then(b => answer(b)).catch(() => answer(null)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); if (t0) paint(); else { gl.clear(gl.COLOR_BUFFER_BIT); answer(undefined) } }
  }
}
