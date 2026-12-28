import { S, define, clock, $, $$, clamp, lerp, damp, seg, E, rng, TAU, scene, job, loadBitmap, fontsReady, vhs, caps, whenOpen, beside, canGL } from './core.js'
import { backside } from './backside.js'
import { bigword } from './word.js'
import { hex } from './ball.js'
import { glyphSheet } from './sdf.js'
import { NODES, EDGES } from './netdata2.js'

// The word breaks into dots and the dots become me. Then the email swings round on a ring and stops
// facing the reader. The things on the sides change what my head is made of.
const EX = 235, SHOWN = 166 // pinned scroll and the point where everything has arrived, screen heights / 100
const TW = 610, TH = 600, HW = 305, HH = 300, UN = 2, CX = 610, CY = 350, Z0 = -230, Z1 = 190 // the portrait sheet, and the middle of the head in picture pixels
const FOC = 1900, PITCH = 3.55, FULL = 0.90 // dots never quite touch
// the size of a dot follows the light in the photo: ink times colour gives back what the camera saw
const LIN = c => c.map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), LUM = c => { const q = LIN(c); return q[0] * 0.2126 + q[1] * 0.7152 + q[2] * 0.0722 }
const INK = [[0, [0.090, 0.180, 0.86]], [0.17, [0.114, 0.231, 1]], [0.36, [0.52, 0.60, 1]], [0.52, [0.957, 0.922, 0.863]], [1, [1, 0.99, 0.97]]], YB = LUM([0.043, 0.078, 0.216])
const inkAt = t => { let i = 0; while (i < INK.length - 2 && t > INK[i + 1][0]) i++; const [a, A] = INK[i], [b, B] = INK[i + 1], k = clamp((t - a) / (b - a)); return A.map((v, j) => lerp(v, B[j], k)) }
const sizeAt = t => { const y = t ** 1.42 * 0.80, k = clamp(y / (LUM(inkAt(t)) - YB), 0, FULL); return t < 0.02 ? 0 : Math.sqrt(Math.max(k, 0.10 * clamp(t / 0.06)) * 0.866 / Math.PI) }

const HEAD = `
uniform mat3 uH; uniform vec4 uC, uHead, uFx, uP, uSc; uniform float uT; // uFx: net, depth camera, satellite, terminal.  uSc: scan height, radar line, its strength, scale
vec2 lens(vec3 p, out float s){ s = uC.z/(uC.z-p.z); return uHead.xy + p.xy*s; }`
const DV = `
in vec3 aF, aS; in vec4 aI; in vec3 aN; ${HEAD}
#ifdef TURN
in vec4 aC; uniform vec4 uTn; // the turn of the body, of the head, and how far head and jacket are printed
#endif
uniform vec4 uM; uniform vec3 uL; uniform vec4 uX[3]; uniform vec2 uW;
out vec3 vC; out vec3 vR; flat out vec2 vG;
const vec3 cream = vec3(.957,.922,.863), blue = vec3(.114,.231,1.), rose = vec3(.93,.28,.42), navy = vec3(.043,.078,.216);
void main(){
  float rnd = aI.z, r2 = fract(rnd*57.31), r3 = fract(rnd*913.7);
  float m = clamp(uM.x*1.92 - .62*aS.z - .26*r2, 0., 1.); m = m*m*(3.-2.*m); float arc = sin(3.14159*m);
  // its place in the word and its place on the face
  vec3 A = vec3(aS.xy - uHead.xy, 0.);
  vec3 f = aF; float drift = fract(uM.y*.045 + rnd*7.); f.y += aN.z*drift*150.; f.x += aN.z*sin(uM.y*.6+rnd*40.)*14.;
  float near = clamp((aF.z+135.)/255.,0.,1.), sc = exp(-pow((aF.y-uSc.x)/20.,2.));
  f.z += uFx.y*((near-.45)*70. + sc*16.);
  vec3 n = vec3(aN.xy, sqrt(max(0.,1.-dot(aN.xy,aN.xy)))); float gflag = aI.w;
#ifdef TURN
  float bk = step(3.5,aI.w), ta = mix(uTn.x,uTn.y,smoothstep(345.,205.,aF.y)), tc = cos(ta), ts = sin(ta); gflag -= bk*4.; n.z *= 1.-2.*bk; mat3 rtn = mat3(tc,0.,-ts, 0.,1.,0., ts,0.,tc); f = rtn*(f-vec3(4.,0.,-70.))+vec3(4.,0.,-70.); n = rtn*n;
#endif
  vec3 nr = uH*n, Bp = uH*(f*uHead.z);
  float rl = exp(-pow((Bp.x-uSc.y)/(20.*uSc.w),2.))*uSc.z*uFx.z; Bp += nr*rl*22.*uSc.w;
  vec3 dir = normalize(vec3(r2-.5, r3-.5, fract(rnd*331.)-.30));
  vec3 p = mix(A,Bp,m) + dir*arc*(26.+120.*rnd)*uM.w + vec3(sin(A.y*.013+uM.y*.9+m*3.), cos(A.x*.009+uM.y*.8+m*2.6)-.35, 1.3+.9*rnd)*arc*58.*uM.w;
  float sw = arc*(.62+.34*r3); p.xz = mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*p.xz;
  float away = 0.;
  for(int i=0;i<3;i++){ float t = uX[i].z; if(t<4.){ float k = (1.-exp(-t*15.))*exp(-t*2.5)*uX[i].w; float dl = length(p.xy-uX[i].xy); k *= uX[i].w>1.5 ? 1. : exp(-dl*dl/9000.); p += dir*k*(60.+190.*rnd)*uM.w; away += k; } }
  float s; vec2 q = lens(p,s);
  // the pointer parts the dots like a finger in sand
  vec2 dp = q-uP.xy; float l2 = dot(dp,dp), push = exp(-l2/(2.*uP.w*uP.w))*uP.z*m; q += dp/max(sqrt(l2),1.)*push*uP.w*.26;
  // the photo brings its own light. turning the head only adds or takes a little
  float li = dot(nr,uL), l0 = dot(n,vec3(0.,-.39,.92)), edge = pow(1.-max(nr.z,0.),2.6), t = clamp(aI.x*(1.+.55*(li-l0))+push*.08,0.,1.), dark = 1.-smoothstep(.14,.34,aI.x);
  float rf = uHead.w*aI.y*(1.+.30*(li-l0));
  vec3 cf = t<.17 ? mix(blue*.80,blue,t/.17) : t<.36 ? mix(blue,vec3(.52,.60,1.),(t-.17)/.19) : t<.52 ? mix(vec3(.52,.60,1.),cream,(t-.36)/.16) : mix(cream,vec3(1.,.99,.97),(t-.52)/.48);
  cf = mix(cf, rose, edge*.50*smoothstep(.02,.25,aI.x)*(1.-aN.z)); rf += uHead.w*edge*.04;
  // what the depth camera sees: far is dark, near is bright, lines of equal distance
  float ln = smoothstep(.34,.48,abs(fract(aF.z/19.-uT*.12)-.5)); vec3 cd = mix(mix(vec3(.36,.05,.14),blue,smoothstep(.10,.52,near)), mix(cream,vec3(1.),near), smoothstep(.55,.92,near)); cd = mix(cd, vec3(1.), sc);
  cf = mix(cf, cd, uFx.y); rf = mix(rf, uHead.w*(.21+.20*near+.15*ln+.14*sc)*(.72+.42*t), uFx.y*.9);
  cf = mix(cf, vec3(1.,.86,.80), clamp(rl,0.,1.)); rf *= 1.+rl*.55;
  rf *= mix(1.,.62,uFx.x)*(1.-aN.z*drift);
  // the terminal: every ninth dot turns into a character, the others make room for it
  float ld = step(.5,gflag), g = uFx.w*smoothstep(.75,1.,m), rt = uHead.w*2.05*(.62+.44*smoothstep(.05,.8,t)); vG = vec2(g*ld, floor(clamp(t*1.10+.05+.10*sin(uT*2.2+rnd*50.),0.,.999)*15.)); rf = mix(rf, rt, g*ld); rf *= mix(1., ld, g); cf = mix(cf, mix(blue*1.0+vec3(.10,.12,0.),mix(cream,vec3(1.),t),smoothstep(.16,.42,t)), g*(1.-uFx.y*.6));
  float seen = 1.;
#ifdef TURN
  float lit = clamp(.62+.42*li,.25,1.2); cf = mix(cf, aC.rgb*lit, aC.a); rf = mix(rf, uHead.w*aI.y*(.78+.22*lit), aC.a*bk); seen = smoothstep(-.10,.06,nr.z-(1.-bk)*.16*smoothstep(.35,1.2,abs(ta)))*mix(uTn.z,uTn.w,mix(smoothstep(268.,300.,aF.y),step(.98,aC.a),bk))*mix(1.,mix(.52,1.,sqrt(clamp(nr.z,0.,1.))),bk);
#endif
  float rr = mix(uM.z, rf*s, smoothstep(.0,.62,m))*(1.+arc*.28)*(1.+away*.5)*uW.x*seen;
  vC = mix(cream,cf,smoothstep(.10,.70,m)); vR = vec3(rr/(rr+1.), 1./(rr+1.)/uC.w, 1.);
  gl_PointSize = 2.*(rr+1.)*uC.w; gl_Position = vec4(q.x/uC.x*2.-1., 1.-q.y/uC.y*2., 0., 1.);
  if(rr<.12) gl_Position = vec4(3.,3.,0.,1.);
}`
const DF = `in vec3 vC; in vec3 vR; flat in vec2 vG; out vec4 o; uniform sampler2D uG;
void main(){ float l=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(vR.x-vR.y,vR.x+vR.y,l))*vR.z; if(vG.x>.01){ float c=texture(uG,vec2((vG.y+gl_PointCoord.x)/15.,gl_PointCoord.y)).r; a=mix(a,c,smoothstep(.2,.8,vG.x)); } if(a<.004) discard; o=vec4(vC*a,a); }`
// the net: every edge is a thin strip with a spark running along it
const NV = `
in vec3 aA, aB; in float aR; ${HEAD} uniform vec4 uK; out vec3 vE; out float vA; // uK: how far it has grown, width
void main(){
  int i = gl_VertexID; float e = float(i&1), sd = float(i>>1)*2.-1., s0, s1; vec2 a = lens(uH*(aA*uHead.z),s0), b = lens(uH*(aB*uHead.z),s1), d = b-a; float L = max(length(d),.01), w = uK.y*(.8+.5*s0-.3);
  float r = length((aA+aB).xy*.5-vec2(0.,20.))/330., gr = smoothstep(r-.10,r+.12,uK.x*1.22); vec2 q = mix(a,b,.5+(e-.5)*gr) + vec2(-d.y,d.x)/L*sd*w;
  vE = vec3(e, sd, fract(uT*(.22+.30*aR)+aR*17.)*2.6-.4); vA = gr*uFx.x*(.45+.55*smoothstep(-.3,.5,(uH*aA).z/200.)); gl_Position = vec4(q.x/uC.x*2.-1., 1.-q.y/uC.y*2., 0., 1.);
}`
const NF = `in vec3 vE; in float vA; out vec4 o; void main(){ float k = exp(-pow((vE.x-vE.z)/.13,2.)), a = (1.-abs(vE.y)*.6)*vA*(.62+.8*k); a = min(a,1.); vec3 c = mix(vec3(.50,.60,1.),vec3(1.,.93,.86),k); o = vec4(c*a,a); }`
const KV = `in vec3 aP; ${HEAD} uniform vec4 uK; out float vA; out vec2 vR; void main(){ float s; vec2 q = lens(uH*(aP*uHead.z),s); float r = length(aP.xy-vec2(0.,20.))/330., g = smoothstep(r-.10,r+.05,uK.x*1.22), pl = .5+.5*sin(uT*2.6+aP.x*.07+aP.y*.05), rr = uK.z*s*g*(.8+.45*pl); vA = g*uFx.x; vR = vec2(rr/(rr+1.),1./(rr+1.)/uC.w); gl_PointSize = 2.*(rr+1.)*uC.w; gl_Position = vec4(q.x/uC.x*2.-1., 1.-q.y/uC.y*2., 0., 1.); }`
const KF = `in float vA; in vec2 vR; out vec4 o; void main(){ float l=length(gl_PointCoord-.5)*2., a=(1.-smoothstep(vR.x-vR.y,vR.x+vR.y,l))*vA; if(a<.004) discard; o=vec4(vec3(1.)*a,a); }`

const LAY = 15
const LV = `
in vec2 a; uniform vec4 uC, uO, uA[26], uU[26], uD[26]; uniform mat3 uT; uniform vec2 uQ;
out vec2 v; flat out vec3 vF; out vec3 vN; out float vZ;
void main(){
  int i = gl_InstanceID/${LAY}, k = gl_InstanceID%${LAY}; vec4 A=uA[i], D=uD[i]; float e = float(k)/float(${LAY - 1});
  float ca=cos(A.w), sa=sin(A.w), cs=cos(D.x), ss=sin(D.x);
  mat3 rot = mat3(ca,0.,-sa, 0.,1.,0., sa,0.,ca)*mat3(1.,0.,0., 0.,cs,ss, 0.,-ss,cs);
  vec3 nz = uT*(rot*vec3(0.,0.,1.)); float face = nz.z>0. ? 1. : 0.; float z = face>.5 ? (e-1.) : -e;
  vec3 p = uT*(rot*vec3(a*uQ*D.y, z*D.z) + A.xyz) + vec3(0.,0.,uO.z);
  float s = uC.z/(uC.z-p.z); vec2 q = uO.xy + p.xy*s;
  v = uU[i].xy + (a+.5)*uU[i].zw; vF = vec3(k==${LAY - 1} ? 1. : 0., face, D.w); vN = vec3(e, A.w, D.x); vZ = p.z;
  gl_Position = vec4(q.x/uC.x*2.-1., 1.-q.y/uC.y*2., 0., 1.);
}`
const LF = `
in vec2 v; flat in vec3 vF; in vec3 vN; in float vZ; out vec4 o; uniform sampler2D uS; uniform vec3 cF, cS, cD, cBack; uniform vec2 uE;
void main(){
  float s = texture(uS,v).r, w = fwidth(s)*.75; float al = smoothstep(.5-w,.5+w,s); if(al<.01) discard;
  vec3 c = vF.x>.5 ? (vF.y>.5 ? cF : cS) : cS;
  if(vF.x<.5){ if(s>.80) discard; vec2 g = vec2(texture(uS,v+vec2(uE.x,0.)).r-texture(uS,v-vec2(uE.x,0.)).r, texture(uS,v+vec2(0.,uE.y)).r-texture(uS,v-vec2(0.,uE.y)).r); g = -g/max(length(g),1e-4); float li = dot(g, normalize(vec2(-.35,-.94)))*.5+.5; c = mix(cD,cS,li); c *= .86+.14*vN.x; }
  float fog = smoothstep(-1500.,-140.,vZ); c = mix(cBack,c,fog); al *= smoothstep(-1900.,-900.,vZ)*vF.z; o = vec4(c*al,al);
}`


define('contact2', (el, it) => {
  const stage = $('[data-stage]', el), cv = $('[data-gl]', el), cv2 = $('[data-ring]', el), word = $('[data-word]', el), live = it.live
  const mail = $('[data-mail]', el), copyBtn = $('[data-copy]', el), notes = $$('[data-note]', el), intro = $$('[data-in]', el), sayOK = caps(copyBtn.dataset.done || 'COPIED. TALK SOON!')
  const addr = caps(mail.textContent.trim())
  const turn = live && !S.reduced && canGL() && el.dataset.from === 'turn'
  const T = bigword(stage, { max: 0.44, mid: true })
  if (live && !S.reduced && canGL() && /mouth|turn/.test(el.dataset.from || '')) word.style.visibility = 'hidden'
  // from: how the section before hands over. sparks: its last firework has already written the word
  const from = live && !S.reduced && canGL() ? el.dataset.from || '' : ''; if (from) { el.style.marginTop = vhs(-100); el.style.zIndex = 4; el.style.background = 'none'; el.style.pointerEvents = 'none' } // lying over the section before it must not take its clicks
  const opt = { alpha: true, premultipliedAlpha: true, antialias: false }
  let gl = null, gt = null, buf = null, flat = null, spots = null, vbS = null, nbuf = null
  // the portrait
  const scD = scene(cv, opt, [[(turn ? '#define TURN\n' : '') + DV, DF], [NV, NF], [KV, KF]], q => {
    q.drawn = false; gl = q.G.gl; [dots, lines, knots] = q.P; vao1 = gl.createVertexArray(); gl.bindVertexArray(vao1); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW)
    let o = 0;[['aF', 3], ['aI', 4], ['aN', 3]].forEach(([nm, z]) => { const l = dots.a(nm); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 40, o * 4) } o += z })
    if (turn && cbuf) { const cb = gl.createBuffer(), l = dots.a('aC'); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, cbuf, gl.STATIC_DRAW); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0) } }
    vbS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, spots || new Float32Array(n * 3), gl.DYNAMIC_DRAW); const ls = dots.a('aS'); gl.enableVertexAttribArray(ls); gl.vertexAttribPointer(ls, 3, gl.FLOAT, false, 0, 0)
    // the net
    vaoN = gl.createVertexArray(); gl.bindVertexArray(vaoN); const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, nbuf, gl.STATIC_DRAW); [['aA', 3, 0], ['aB', 3, 12], ['aR', 1, 24]].forEach(([nm, z, of]) => { const l = lines.a(nm); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 28, of); gl.vertexAttribDivisor(l, 1) })
    vaoK = gl.createVertexArray(); gl.bindVertexArray(vaoK); const kb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, kb); gl.bufferData(gl.ARRAY_BUFFER, knotAt, gl.STATIC_DRAW); const lk = knots.a('aP'); gl.enableVertexAttribArray(lk); gl.vertexAttribPointer(lk, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null)
    // characters for the terminal, from thin to dense
    const c = document.createElement('canvas'); c.width = 15 * 48; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 720, 48); g.fillStyle = '#fff'; g.font = '600 46px "Geist Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'.:;=+<?/7{x0$&@'].forEach((ch, i) => g.fillText(ch, i * 48 + 24, 26))
    glyphs = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, glyphs); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  })
  // the letters
  const scT = scene(cv2, opt, [[LV, LF]], q => {
    q.drawn = false; gt = q.G.gl; letters = q.P[0]; const b = gt.createBuffer(); gt.bindBuffer(gt.ARRAY_BUFFER, b); gt.bufferData(gt.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gt.STATIC_DRAW); const l = letters.a('a'); gt.enableVertexAttribArray(l); gt.vertexAttribPointer(l, 2, gt.FLOAT, false, 0, 0); tex = null; upText()
  })
  // from a mouth: it starts so close that my own mouth fills the window, then the camera steps back
  let cbuf = null
  const near = from === 'mouth', MX = 3, MY = 155, ZN = 8
  let by0 = 0, bh = 1, fast = 0, pmx = 0, pmy = 0, lines = null, knots = null, vaoN = null, vaoK = null, glyphs = null, knotAt = null, spotKey = '', dotW = 2
  let W = 1, H = 1, d = 1, small = false, k = 1, hx = 0, hy = 0, f = 1500, n = 0, dots = null, letters = null, sheet = null, vao1, tex = null, rows = []
  let yaw = 0, pit = 0, bursts = [[0, 0, 9, 0], [0, 0, 9, 0], [0, 0, 9, 0]], bi = 0, on = 0, popped = false, swap = { on: false, t: -9, to: 0, cur: 0, back: 0 }, fx = [0, 0, 0, 0], grown = 0, orb = 0, come = 0

  // ---- build the dots ---------------------------------------------------------------
  const toHead = (x, y, z) => { const un = 1 - z / FOC; return [(x - CX) * un, (y - CY) * un, z] } // undo the lens, so seen from the front it matches the photo exactly
  const make = async () => { const im = await loadBitmap(el.dataset.face); if (turn) for (let i = 0; i < 80 && !(S.fonts && (beside(el, -1) || {}).__art); i++) await new Promise(r => setTimeout(r, 100)); await job(points(im), 'points'); await scatter(); if (it.near || !it.live) scD.warm(); if (scD.dead) paintFlat() }
  const points = function* (im) {
    const c = document.createElement('canvas'); c.width = TW * 2; c.height = TH + HH; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const px = g.getImageData(0, 0, TW * 2, TH + HH).data
    const at = (x, y, ox, oy, w, h) => { x = clamp(x, 0, w - 1.01); y = clamp(y, 0, h - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, q = (a, b) => px[((j + b + oy) * TW * 2 + i + a + ox) * 4]; return lerp(lerp(q(0, 0), q(1, 0), u), lerp(q(0, 1), q(1, 1), u), v) / 255 }
    const R = rng(11), out = []; let row = 0
    for (let y = 14; y < 1195; y += PITCH * 0.866, row++) { if (!(row & 7)) yield; for (let x = (row % 2) * PITCH / 2, col = 0; x < 1220; x += PITCH, col++) {
      const u = x / UN - 0.5, v = y / UN - 0.5, co = at(u, v, TW, 0, TW, TH); if (co < 0.5) continue
      const r = R(), end = clamp((1120 - y) / 300), wide = clamp(1.25 - Math.abs(x - CX) / 560 * clamp((y - 700) / 260)), keep = end * wide * 1.3; if (r > keep) continue
      const hu = x / 1220 * HW - 0.5, hv = y / 1200 * HH - 0.5, z = lerp(Z0, Z1, at(hu, hv, 0, TH, HW, HH)), nx = at(hu, hv, HW, TH, HW, HH) * 2 - 1, ny = at(hu, hv, HW * 2, TH, HW, HH) * 2 - 1
      const tn = at(u, v, 0, 0, TW, TH); out.push([...toHead(x, y, z), tn, sizeAt(tn), R(), row % 3 === 0 && col % 3 === 0 ? 1 : 0, nx, ny, clamp((r / keep - 0.62) * 1.6) * (y > 760 ? 1 : 0)])
    } }
    if (turn) { const pr = beside(el, -1); yield* backside(out, { at, TW, TH, UN, PITCH, CX, CY, depth: (x, y) => lerp(Z0, Z1, at(x / 1220 * HW - 0.5, y / 1200 * HH - 0.5, 0, TH, HW, HH)), toHead, R, art: pr && pr.__art, rear: q => { el.__rear = q } }); cbuf = new Float32Array(out.length * 4); for (let i = 0; i < out.length; i++) if (out[i][10]) cbuf.set(out[i][10], i * 4) }
    yield; n = out.length; const bf = new Float32Array(n * 10); for (let i = 0; i < n; i++) { bf.set(out[i].length > 10 ? out[i].slice(0, 10) : out[i], i * 10); if ((i & 4095) === 4095) yield } buf = bf; flat = out
    const N = NODES.map(q => toHead(CX + q[0], q[1], q[2])), m = EDGES.length / 2; nbuf = new Float32Array(m * 7); for (let i = 0; i < m; i++) { nbuf.set(N[EDGES[i * 2]], i * 7); nbuf.set(N[EDGES[i * 2 + 1]], i * 7 + 3); nbuf[i * 7 + 6] = R() } knotAt = new Float32Array(N.flat()); if (scD.dead) paintFlat()
  }
  // where every dot sits inside the letters of the word. left stays left, top stays top
  const inWord = function* (key) {
    const z = 0.5, x0 = 0, y0 = Math.max(0, Math.floor(T.L[0].hy - T.fs * 0.75)), w = Math.ceil(W * z), h = Math.ceil(T.fs * 1.5 * z), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(z, 0, 0, z, 0, -y0 * z); g.fillStyle = '#fff'; g.font = `${T.fs}px Tanker, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    const base = T.base(); T.L.forEach(l => g.fillText(caps(l.el.textContent), l.hx, base)); const px = g.getImageData(0, 0, w, h).data; yield; let area = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 127) area++
    if (!area) return null; const p = Math.sqrt(area / z / z / n / 0.866), P = []; let r = 0
    for (let y = p / 2; y < h / z; y += p * 0.866, r++) { if (!(r & 15)) yield; for (let x = (r % 2) * p / 2; x < W; x += p) if (px[(((y * z) | 0) * w + ((x * z) | 0)) * 4] > 127) P.push([x, y + y0]) }
    const R = rng(3); while (P.length < n) P.push(P[(R() * P.length) | 0].slice()); for (let i = P.length - 1; i > 0 && P.length > n; i--) { const j = (R() * P.length) | 0; P[j] = P[P.length - 1]; P.pop() }
    yield
    // both sides in order from left to right, without sorting everything at once
    const inOrder = function* (get, x0, x1) { const M = 1024, cnt = new Int32Array(M + 1), o = new Int32Array(n), bin = i => clamp(((get(i) - x0) / (x1 - x0) * M) | 0, 0, M - 1); for (let i = 0; i < n; i++) cnt[bin(i) + 1]++; for (let i = 0; i < M; i++) cnt[i + 1] += cnt[i]; yield; for (let i = 0; i < n; i++) { o[cnt[bin(i)]++] = i; if ((i & 8191) === 8191) yield } return o }
    const A = yield* inOrder(i => P[i][0], 0, W), B = yield* inOrder(i => flat[i][0], -620, 620), S0 = new Float32Array(n * 3), sl = Math.max(40, Math.round(n / 120))
    for (let i = 0, c = 0; i < n; i += sl, c++) { const a = [...A.subarray(i, i + sl)].sort((u, v) => P[u][1] - P[v][1]), b = [...B.subarray(i, i + sl)].sort((u, v) => flat[u][1] - flat[v][1]); a.forEach((q, j) => { const x = P[q][0], late = 1 - Math.abs(x / W - 0.5) * 2; S0.set([x, P[q][1], clamp(late * 0.86 + R() * 0.14)], b[j] * 3) }); if (!(c & 3)) yield }
    return { S0, p, key }
  }
  const scatter = async () => { if (!flat || !S.fonts || W < 2 || scD.dead) return; const key = [W, H, T.fs.toFixed(1), n].join(); if (key === spotKey) return; spotKey = key; const r = await job(inWord(key), 'word'); if (!r || r.key !== spotKey) return; spots = r.S0; dotW = r.p * 0.66; if (scD.ok && vbS) { gl.bindBuffer(gl.ARRAY_BUFFER, vbS); gl.bufferData(gl.ARRAY_BUFFER, spots, gl.DYNAMIC_DRAW) } }
  const upText = () => {
    if (!scT.ok || !sheet) return; const g = gt; if (!tex) tex = g.createTexture()
    g.bindTexture(g.TEXTURE_2D, tex); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, sheet.w, sheet.h, 0, g.RED, g.UNSIGNED_BYTE, sheet.data);[[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(x => g.texParameteri(g.TEXTURE_2D, ...x))
  }
  let sheetFor = ''
  const makeText = async () => { const f = fontKey(); if (sheetFor === f) return; sheetFor = f; const r = await job(glyphSheet(addr + sayOK), 'glyphs'); if (sheetFor !== f) return; sheet = r; upText(); layout() }
  // no WebGL: one printed, still portrait
  const paintFlat = () => { if (!flat || !scD.dead) return; const g = cv.getContext('2d'); if (!g) return; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); flat.forEach(q => { g.fillStyle = `rgb(${inkAt(q[3]).map(v => Math.round(v * 255)).join()})`; g.beginPath(); g.arc(hx + q[0] * k, hy + q[1] * k, PITCH * k * q[4], 0, TAU); g.fill() }) }

  // ---- layout -----------------------------------------------------------------------
  const ring = (text, y, wide, tilt) => { // letters on an arc, sized so the arc is as wide as asked
    const cs = [...text], adv = cs.map(c => sheet.adv[c] + 0.022), em = adv.reduce((a, b) => a + b, 0), A = small ? 0.62 : 0.80, front = small ? 120 : 190
    let F = 100, R = 1; for (let i = 0; i < 4; i++) { R = F * em / (2 * A); const z = front - R * (1 - Math.cos(A)); F *= wide / (2 * R * Math.sin(A) * f / (f - z)) }
    R = F * em / (2 * A); let x = -F * em / 2; return { y, F, R, front, tilt, L: cs.map((c, i) => { const w = adv[i] * F, o = { c, a: (x + w / 2) / R, hop: 0, hv: 0 }; x += w; return o }).filter(o => o.c !== ' ') }
  }
  const layout = () => {
    if (!sheet) return; const y = small ? Math.min(H - 127 - W * 0.27, hy + 384 * k) : Math.min(H - 176, hy + 478 * k)
    if (small) { const [a, b] = addr.split('@'); rows = [[ring(a, y, W * 0.86, -0.13), ring('@' + b, y + W * 0.185, W * 0.74, -0.13)], [ring(sayOK.split('. ')[0] + '.', y, W * 0.62, -0.13), ring(sayOK.split('. ')[1] || '', y + W * 0.185, W * 0.74, -0.13)]] } else rows = [[ring(addr, y, Math.min(W * 0.72, H * 1.38), -0.12)], [ring(sayOK, y, Math.min(W * 0.58, H * 1.2), -0.12)]]
    const F = rows[0][0].F; copyBtn.style.top = (y - F * 0.62) + 'px'; copyBtn.style.height = F * 1.1 + (small ? W * 0.185 : 0) + 'px'; const w = small ? W * 0.9 : Math.min(W * 0.76, H * 1.6); copyBtn.style.left = (hx - w / 2) + 'px'; copyBtn.style.width = w + 'px'
    by0 = Math.max(0, Math.round(y - F * 1.5 - 40)); bh = Math.min(H - by0, Math.round(F * 2.9 + 60 + (small ? W * 0.185 : 0))); cv2.style.top = by0 + 'px'; cv2.style.height = bh + 'px'; const pw = Math.round(W * d), ph = Math.round(bh * d); if (cv2.width !== pw || cv2.height !== ph) { cv2.width = pw; cv2.height = ph }
  }
  const size = () => {
    W = stage.offsetWidth; H = stage.offsetHeight || S.vh; small = W < 821
    if (live) el.style.height = vhs(100 + EX)
    T.size(); d = S.cap(2) * S.quality; const pw = Math.round(W * d), ph = Math.round(H * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph }
    k = small ? Math.min(H * (H < 720 ? 0.445 : 0.47) / 601, W * 0.74 / 407) : Math.min(H * 0.550 / 601, W * 0.50 / 601); hx = W / 2; hy = small ? H * (H < 720 ? 0.425 : 0.410) : H * 0.445; f = FOC * k; el.__head = { hx, hy, k }; if (near) el.__mouth = { half: 80 * k * ZN, dot: PITCH * k * ZN }
    if (S.fonts) { makeText(); if (!S.gate) scatter() } layout(); if (scD.dead) paintFlat()
    items.forEach(q => { q.w = ((small && q.um) || q.u) * k; q.el.style.width = q.w.toFixed(1) + 'px'; const [x, y] = small ? q.pm : (S.side && q.ps) || (W / H > 2.15 && q.pw) || q.pd; q.hx = x * W; q.hy = small && y < 0.3 ? Math.max(y * H, 176) : y * H; q.hs = (small ? 0.176 * W : Math.min(0.128 * W, 0.215 * H)) * q.big / q.w; if (!q.set) { q.x = q.hx; q.y = q.hy; q.set = true } })
  }
  const fontKey = () => { try { return document.fonts.check('20px Tanker') ? 't' : 'a' } catch (e) { return 'a' } }

  // ---- things to put on ----------------------------------------------------------------
  // width on the head, place on the head, places on the sides for wide and phone screens.  sit: stays on the head.  orbit: flies round it.  the others melt into it
  const spec = {
    net: { u: 300, a: [0, -40, 170], pd: [0.125, 0.330], ps: [0.115, 0.400], pm: [0.115, 0.250], big: 1.06, r: -4, fx: 0 },
    depth: { u: 352, a: [0, -2, 128], pd: [0.110, 0.625], ps: [0.112, 0.640], pm: [0.100, 0.420], big: 1.02, r: 7, fx: 1, sit: 1 },
    sat: { u: 210, a: [0, -30, 0], pd: [0.875, 0.330], ps: [0.885, 0.400], pm: [0.885, 0.250], big: 1.10, r: 5, fx: 2, orbit: 1 },
    term: { u: 260, a: [0, 0, 170], pd: [0.868, 0.610], ps: [0.870, 0.680], pm: [0.895, 0.455], big: 0.94, r: -5, fx: 3 },
    duck: { u: 190, a: [2, -306, 20], um: 122, am: [2, -238, 70], pd: [0.225, 0.490], ps: [0.225, 0.540], pm: [0.110, 0.535], big: 0.74, r: 4, fx: -1, sit: 1 },
  }
  const items = $$('[data-wear]', el).map((b, i) => ({ el: b, i, id: b.dataset.wear, ...spec[b.dataset.wear], x: 0, y: 0, vx: 0, vy: 0, on: 0, ov: 0, worn: false, grab: null, moved: false, rz: 0, sv: 0, show: 0, shv: 0 }))
  const say = () => { const w = items.filter(q => q.worn), id = w.length === items.length ? 'all' : w.length ? w.sort((a, b) => b.when - a.when)[0].id : 'none'; notes.forEach(p => p.classList.toggle('in', p.dataset.note === id)) }
  const put = (q, v) => { if (q.worn === v) return; q.worn = v; q.when = S.t; q.el.setAttribute('aria-pressed', v); q.ov += v ? 3 : -2; if (q.orbit && v) orb = 0; say() }
  const at = e => { const r = stage.getBoundingClientRect(), z = r.width / W || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z] }
  const boom = (x, y, p) => { bursts[bi] = [x - hx, y - hy, 0, p]; bi = (bi + 1) % 3 }
  items.forEach(q => {
    q.el.addEventListener('pointerdown', e => { if (e.button) return; const [x, y] = at(e); q.grab = { id: e.pointerId, sx: x, sy: y, x, y }; q.moved = false; q.was = q.worn; q.el.classList.add('held'); try { q.el.setPointerCapture(e.pointerId) } catch (_) {} })
    q.el.addEventListener('pointermove', e => { if (!q.grab || q.grab.id !== e.pointerId) return; const [x, y] = at(e); q.grab.x = x; q.grab.y = y; if (!q.moved && Math.hypot(x - q.grab.sx, y - q.grab.sy) > 7) { q.moved = true; q.x = x; q.y = y; q.vx = q.vy = 0; if (q.worn) put(q, false) } })
    const drop = () => { if (!q.grab) return; const g = q.grab; q.grab = null; q.el.classList.remove('held'); if (!q.moved) return; if (Math.hypot(g.x - hx, (g.y - hy) * 0.8) < 330 * k + 30) { put(q, true); boom(g.x, g.y, 1) } }
    q.el.addEventListener('pointerup', drop); q.el.addEventListener('pointercancel', drop); q.el.addEventListener('lostpointercapture', drop)
    q.el.addEventListener('click', () => { if (q.moved) { q.moved = false; return } put(q, !q.worn); if (q.worn) boom(hx, hy - 40 * k, 1) })
    q.el.addEventListener('dragstart', e => e.preventDefault())
  })

  // ---- copy the address -----------------------------------------------------------------
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true } catch (e) {} try { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(a); a.select(); const r = document.execCommand('copy'); a.remove(); return r } catch (e) { return false } }
  const live2 = $('[data-live]', el), pills = $('[data-pills]', el)
  copyBtn.addEventListener('click', async () => { if (await copy(mail.textContent.trim())) { swap.t = S.t; swap.cur = 1; swap.back = S.t + 2.9; live2 && (live2.textContent = 'Email copied') } else mail.click() })
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; const [x, y] = at(e); if (popped && Math.hypot((x - hx) / 0.75, y - hy) < 330 * k) boom(x, y, 2) })

  if (el.dataset.face) whenOpen(() => make().catch(() => {}))
  fontsReady.then(() => { S.fonts = true; size() })

  const run = clock([[0.70, 1.53, 1.3, 0.3]])
  // what has a visibility of its own does not hide together with the stage
  const clear = () => { for (const m of items) { if (!m.worn) m.show = m.shv = 0; m.el.style.visibility = 'hidden' } copyBtn.style.visibility = 'hidden'; pills.__in = false; pills.classList.remove('in') }
  const mat = (y, p) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), e = Math.sin(p); return [a, 0, -b, b * e, c, a * e, b * c, -e, a * c] } // columns of rotateY(y) * rotateX(p), y axis down
  return {
    size, focus: () => Math.abs((it.rel || 0) - S.vh * SHOWN / 100) < S.vh * 0.6 ? null : S.vh * SHOWN / 100, board: 0, near: v => { if (v) { scT.warm(); if (buf) { scD.warm(); if (scD.dead) paintFlat() } } else { scT.sleep(); scD.sleep() } }, anchor: () => S.vh * SHOWN / 100, tone: () => 'light', flow: q => live && (q.rel || 0) > q.h - S.vh * 0.98,
    tick(q) {
      const has = scD.poll(), hasT = scT.poll()
      if (!q.vis || W < 2) { if (from && stage.__w && !q.vis) { stage.__w = 0; stage.style.visibility = 'hidden'; stage.style.background = 'none'; stage.style.pointerEvents = 'none'; clear() } return } // left in one jump: nothing of it may stay behind
      const vh = S.vh; let u = live ? q.rel / vh : 9; const dt = S.dt, still = S.reduced, dead = scD.dead
      if (from) { const w = u < (turn ? -1 : -0.30) ? 0 : u < 0 ? 1 : 2; if (w !== stage.__w) { stage.__w = w; stage.style.visibility = w ? 'visible' : 'hidden'; stage.style.background = w === 2 ? '' : 'none'; stage.style.pointerEvents = w === 2 ? 'auto' : 'none'; if (w === 2) stage.style.transform = ''; else if (!w) clear() } if (w === 1) stage.style.transform = `translate3d(0,${(u * vh).toFixed(1)}px,0)`; if (!w) return }
      if (live) u = run(u) // from here on everything is on the clock that finishes what it began
      // the title stands, turns into dots, and the dots take off
      const p = live && !from ? clamp((u + 0.72) / 0.88) : 1, ready = has && spots, swapA = near || turn ? (ready ? 1 : 0) : ready ? seg(u, 0.10, 0.15) : 0, mor = near || turn ? 1 : seg(u, 0.14, 0.94), ze = near ? seg(u, -0.04, 0.96, E.io2) : turn ? seg(u, 0.35, 1.0, E.io2) : 1, ZZ = turn ? ((u < 0 && (beside(el, -1) || {}).__cam || {}).k || k) / k : near ? Math.exp((1 - ze) * Math.log(ZN)) : 1, cm = turn && u < 0 ? (beside(el, -1) || {}).__cam : null, hX = cm ? cm.x : near ? lerp(W / 2, hx + MX * k, ze) - MX * k * ZZ : hx, hY = cm ? cm.y : near ? lerp(H / 2, hy + MY * k, ze) - MY * k * ZZ : hy
      T.tick(p); word.style.opacity = dead || !ready ? 1 - seg(u, 0.3, 0.6) : still ? (mor > 0.4 ? 0 : 1) : (1 - swapA) * (from ? seg(u, -0.16, -0.01) : 1); come = turn ? (ready ? 1 : 0) : near ? (ready ? seg(u, -0.27, -0.05) : 0) : ready ? (u < 0.12 ? 1 : Math.min(1, come + dt * 1.6)) : 0; if (dead) cv.style.opacity = seg(u, 0.4, 0.8)
      intro.forEach((m, i) => { const a = live ? seg(u, 1.06 + i * 0.04, 1.34 + i * 0.04, E.out4) : 1; m.style.transform = `translate3d(0,${((1 - a) * 112).toFixed(1)}%,0)` })
      popped = u > 0.95
      // head follows the pointer, idles on its own when nobody moves
      const idle = S.coarse || S.t - S.moved > 4 ? 1 : 0; on = damp(on, idle, 1.5, dt); const wy = lerp((S.mx - 0.5) * 0.70 - 0.07, Math.sin(S.t * 0.55) * 0.20 - 0.07, on), wp = lerp((S.my - 0.42) * -0.42, Math.sin(S.t * 0.41 + 1) * 0.06, on)
      yaw = still ? -0.10 : damp(yaw, wy, 4.2, dt); pit = still ? 0 : damp(pit, wp, 4.2, dt); const Hm = mat(yaw * ze, pit * ze)
      bursts.forEach(b => { b[2] += dt })
      items.forEach(m => { if (m.fx >= 0) { const v = m.worn && !(m.grab && m.moved) ? 1 : 0; fx[m.fx] = still ? v : damp(fx[m.fx], v, m.fx === 0 ? 5 : 4, dt) } }); grown = still ? items[0].worn ? 1 : 0 : damp(grown, items.find(m => m.id === 'net').worn ? 1 : 0, 2.2, dt); orb += dt * 1.15
      const sp = Math.hypot((S.cx || 0) - pmx, (S.cy || 0) - pmy) / dt; pmx = S.cx || 0; pmy = S.cy || 0; fast = damp(fast, clamp(sp / 700), sp > 60 ? 9 : 2.4, dt)
      const sx = Math.cos(orb) * 330 * k, sz = -Math.sin(orb) * 300 * k
      if (has) {
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        if (dots && ready && swapA > 0 && !(still && mor < 0.4)) {
          const head = pl => { gl.uniformMatrix3fv(pl.uH, false, Hm); gl.uniform4f(pl.uC, W, H, f * ZZ, d); gl.uniform4f(pl.uHead, hX, hY, k * ZZ, PITCH * k * ZZ); gl.uniform4f(pl.uFx, fx[0], fx[1], fx[2], fx[3]); gl.uniform1f(pl.uT, still ? 2 : S.t % 1000); const bz = (S.t * 0.42) % 1.35; gl.uniform4f(pl.uSc, lerp(-330, 640, still ? 0.4 : bz), sx, clamp(sz / (90 * k) + 0.4), k) }
          const pl = dots.u; gl.useProgram(dots.p); gl.bindVertexArray(vao1); head(pl); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glyphs); gl.uniform1i(pl.uG, 0)
          if (turn) { const b = lerp(Math.PI, 0, seg(u, 0.00, 0.92, E.io2)), h = lerp(Math.PI, 0, seg(u, -0.03, 0.74, E.io2)); gl.uniform4f(pl.uTn, b, h, cm ? seg(cm.k / k, 3.4, 2.0) : 1, seg(u, -0.27, -0.04)) }
          gl.uniform4f(pl.uM, still ? 1 : mor, still ? 0 : S.t, dotW, k); gl.uniform2f(pl.uW, E.out3(come), 0)
          const l = Math.hypot(yaw * 1.1, -0.42 - pit, 1); gl.uniform3f(pl.uL, yaw * 1.1 / l, (-0.42 - pit) / l, 1 / l)
          const r0 = stage.getBoundingClientRect(), z = r0.width / W || 1, mv = S.cx !== undefined && !S.coarse && !items.some(m => m.grab); gl.uniform4f(pl.uP, mv ? (S.cx - r0.left) / z : -999, mv ? (S.cy - r0.top) / z : -999, still ? 0 : fast, 58 * k + 8)
          gl.uniform4fv(pl.uX, bursts.flat()); gl.drawArrays(gl.POINTS, 0, n); if (come > 0.99) scD.drawn = true
          if (fx[0] > 0.01 && mor > 0.9) {
            gl.useProgram(lines.p); gl.bindVertexArray(vaoN); head(lines.u); gl.uniform4f(lines.u.uK, grown, Math.max(0.75, 1.15 * k), 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nbuf.length / 7)
            gl.useProgram(knots.p); gl.bindVertexArray(vaoK); head(knots.u); gl.uniform4f(knots.u.uK, grown, 0, Math.max(1.6, 3.4 * k), 0); gl.drawArrays(gl.POINTS, 0, knotAt.length / 3)
          }
        }
        gl.bindVertexArray(null)
      }
      if (hasT && sheet && rows.length) { text(u, dt, still); scT.drawn = true }
      copyBtn.style.visibility = u > 1.2 ? 'visible' : 'hidden'; const pi = u > 1.12; if (pi !== pills.__in) { pills.__in = pi; pills.classList.toggle('in', pi) }
      items.forEach((m, i) => {
        const want = u > 1.02 + i * 0.045 ? 1 : 0; m.shv += ((want - m.show) * 190 - m.shv * 15) * dt; m.show += m.shv * dt; if (still) m.show = want
        const wo = m.worn && !m.grab ? 1 : 0; m.ov += ((wo - m.on) * 170 - m.ov * 17) * dt; m.on += m.ov * dt; if (still) m.on = wo
        const g = m.grab && m.moved ? m.grab : null, bx = m.hx + (S.px - 0.5) * -16 * (i % 2 ? 1 : -1), by = m.hy + Math.sin(S.t * 0.9 + i * 1.9) * 7, tx = g ? g.x : bx, ty = g ? g.y : by, st = g ? 520 : 120, da = g ? 34 : 15
        m.vx += ((tx - m.x) * st - m.vx * da) * dt; m.vy += ((ty - m.y) * st - m.vy * da) * dt; m.x += m.vx * dt; m.y += m.vy * dt
        const o = m.on, home = lerp(m.hs * (g ? 1.18 : 1) * Math.max(0, m.show), 1, 0), rz = m.r + clamp(m.vx * 0.014, -24, 24) + Math.sin(S.t * 0.8 + i * 2) * 2.5
        m.el.style.visibility = m.show < 0.02 && !m.worn ? 'hidden' : 'visible'
        if (m.sit || m.orbit) {
          const A = m.orbit ? [0, 0, 0] : (small && m.am) || m.a, X = (Hm[0] * A[0] + Hm[3] * A[1] + Hm[6] * A[2]) * k, Y = (Hm[1] * A[0] + Hm[4] * A[1] + Hm[7] * A[2]) * k, Z = (Hm[2] * A[0] + Hm[5] * A[1] + Hm[8] * A[2]) * k, ps = f / (f - Z)
          m.spot = m.orbit ? [hx + sx * (f / (f - sz)), hy + (m.a[1] * k + Math.cos(orb) * -52 * k + sz * 0.20) * (f / (f - sz))] : [hx + X * ps, hy + Y * ps]
          if (m.worn && !g) { m.x = damp(m.x, m.spot[0], 9, dt); m.y = damp(m.y, m.spot[1], 9, dt); m.vx = m.vy = 0 }
          const back = m.orbit && o > 0.5 && sz < 0; if (back !== m.back) { m.back = back; m.el.style.zIndex = back ? 1 : '' } if (m.orbit) m.el.style.opacity = back ? clamp((Math.abs(m.x - hx) - 258 * k) / (56 * k)).toFixed(3) : 1
          const kx = m.orbit ? lerp(m.x, m.spot[0], o) : lerp(m.x - hx, X, o), ky = m.orbit ? lerp(m.y, m.spot[1], o) : lerp(m.y - hy, Y, o), sc = lerp(home, m.orbit ? f / (f - sz) : 1, clamp(o, -0.05, 1.3))
          m.el.style.transform = m.orbit ? `translate3d(${kx.toFixed(2)}px,${ky.toFixed(2)}px,0) rotate(${lerp(rz, Math.cos(orb) * 9, o).toFixed(2)}deg) scale(${Math.max(0.001, sc).toFixed(4)}) translate(-50%,-50%)` : `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px) perspective(${f.toFixed(0)}px) translate3d(${kx.toFixed(2)}px,${ky.toFixed(2)}px,${(Z * clamp(o, 0, 1.2)).toFixed(2)}px) rotateY(${(yaw * o).toFixed(4)}rad) rotateX(${(pit * o).toFixed(4)}rad) rotate(${lerp(rz, 0, o).toFixed(2)}deg) scale(${Math.max(0.001, sc).toFixed(4)}) translate(-50%,-50%)`
        } else { // melts into the head; a pale copy stays at home to take it off again
          m.spot = [hx, hy - 20 * k]; const dive = clamp((S.t - (m.when || -9)) / 0.42), go = m.worn && !g && dive < 1 && !still ? E.in2(dive) : 0
          if (m.worn && !g && dive >= 1 && !m.gone) { m.gone = true; m.x = m.hx; m.y = m.hy; m.vx = m.vy = 0; m.show = 0.2 } if (!m.worn || g) m.gone = false
          const kx = lerp(m.x, m.spot[0], go), ky = lerp(m.y, m.spot[1], go); m.el.style.opacity = m.gone ? 0.34 : 1; m.el.style.transform = `translate3d(${kx.toFixed(2)}px,${ky.toFixed(2)}px,0) rotate(${rz.toFixed(2)}deg) scale(${Math.max(0.001, home * (1 - go * 0.86) * (m.gone ? 0.86 : 1)).toFixed(4)}) translate(-50%,-50%)`
        }
      })
    },
  }

  function text(u, dt, still) {
    if (swap.cur && S.t > swap.back) { swap.cur = 0; swap.t = S.t }
    const L = letters.u, set = [], tt = S.t - swap.t, r0 = stage.getBoundingClientRect(), z0 = r0.width / W || 1, mx = S.cx !== undefined && !S.coarse ? (S.cx - r0.left) / z0 : -999, my = S.cx !== undefined ? (S.cy - r0.top) / z0 : -999
    gt.viewport(0, 0, cv2.width, cv2.height); gt.clearColor(0, 0, 0, 0); gt.clear(gt.COLOR_BUFFER_BIT); if (u < 0.74) return; gt.enable(gt.BLEND); gt.blendFunc(gt.ONE, gt.ONE_MINUS_SRC_ALPHA); gt.useProgram(letters.p); gt.activeTexture(gt.TEXTURE0); gt.bindTexture(gt.TEXTURE_2D, tex); gt.uniform1i(L.uS, 0); gt.uniform4f(L.uC, W, bh, f, d); gt.uniform2f(L.uE, 2 / sheet.w, 2 / sheet.h)
    const col = (nm, h) => gt.uniform3f(L[nm], ...hex(h)); col('cF', '#FFFFFF'); col('cS', '#B3224C'); col('cD', '#5A0B20'); col('cBack', '#0B1437')
    const swing = r => { const a = seg(u, 0.76 + r * 0.05, 1.48 + r * 0.05), e = 1 - (1 - a) ** 3; return (1 - e) * (r % 2 ? 3.3 : -3.3) + Math.sin(a * Math.PI) * a * (r % 2 ? -0.10 : 0.10) }
    for (const s of [0, 1]) { // the address, and the answer after copying
      const act = swap.cur === s, base = rows[s]; if (!act && tt > 1.4) continue
      base.forEach((ro, r) => {
        const th = swing(r) + (still ? 0 : Math.sin(S.t * 0.5 + r) * 0.022 - (S.px - 0.5) * 0.10), tl = ro.tilt + (still ? 0 : (S.py - 0.5) * 0.10), cT = Math.cos(tl), sT = Math.sin(tl); set.length = 0
        ro.L.forEach((o, i) => {
          const a = o.a + th; if (Math.cos(a) < -0.35 && a * a > 4) { if (Math.abs(a) > 2.7) return }
          const dl = i * 0.022, sp = tt < 1.4 && swap.t > 0 ? (act ? (1 - E.back(seg(tt, 0.26 + dl, 0.72 + dl), 1.4)) * -1.62 : seg(tt, dl, 0.30 + dl, E.in2) * 1.62) : 0; if (Math.abs(sp) > 1.6) return
          const X = Math.sin(a) * ro.R, Z = ro.front - ro.R * (1 - Math.cos(a)), ps = f / (f - (Z * cT)), sx = hx + X * ps, sy = ro.y + ps * (-Z * sT), near = Math.exp(-((sx - mx) ** 2) / (2 * (ro.F * 0.55) ** 2)) * (Math.abs(sy - my) < ro.F * 0.75 ? 1 : 0)
          o.hv += ((-near * ro.F * 0.24 - o.hop) * 240 - o.hv * 15) * dt; o.hop += o.hv * dt
          set.push([X, o.hop, Z, a, sp + o.hop / ro.F * -0.9, o.c, Z])
        })
        if (!set.length) return; set.sort((a, b) => a[6] - b[6]); const A = new Float32Array(104), U = new Float32Array(104), D = new Float32Array(104), m = Math.min(26, set.length)
        for (let i = 0; i < m; i++) { const q = set[i]; A.set([q[0], q[1], q[2], q[3]], i * 4); U.set(sheet.uv[q[5]], i * 4); D.set([q[4], ro.F, ro.F * 0.20, seg(u, 0.74, 0.85)], i * 4) }
        gt.uniform4fv(L.uA, A); gt.uniform4fv(L.uU, U); gt.uniform4fv(L.uD, D); gt.uniform2f(L.uQ, sheet.cw, sheet.ch); gt.uniform4f(L.uO, hx, ro.y - by0, 0, 0); gt.uniformMatrix3fv(L.uT, false, [1, 0, 0, 0, cT, sT, 0, -sT, cT]); gt.drawArraysInstanced(gt.TRIANGLE_STRIP, 0, 4, m * LAY)
      })
    }
  }
})
