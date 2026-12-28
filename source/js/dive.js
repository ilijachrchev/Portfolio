import { S, $, $$, clamp, lerp, damp, seg, E, scene, loadBitmap, whenOpen, caps } from './core.js'

// Two ways to show a visibility forecast with real photographs. Every pixel of both photos knows how
// far away it is, so the water between it and you can be made clearer or thicker the way water does it.
// The numbers are a real week: the project's own model, fed with the real weather and waves of Piran.
export const WEEK = [['Mon', 24, 44.2, 0.16, 16], ['Tue', 25, 44.0, 0.74, 8], ['Wed', 26, 28.2, 0.42, 18], ['Thu', 27, 29.0, 0.06, 11], ['Fri', 28, 52.0, 0.16, 14], ['Sat', 29, 60.5, 0.12, 9], ['Sun', 30, 51.2, 0.14, 7]].map(([d, n, s, wave, wind]) => ({ d, n, s, wave, wind }))
export const metres = s => 20 * 0.25 ** ((s - 29.9) / 47.9)
export const verdict = s => (s < 40 ? 'Excellent' : s < 60 ? 'Moderate' : 'Poor')
const thick = s => 0.16 + (3.4 / metres(s) - 0.16) * 1.3, green = s => E.ioS(seg(s, 30, 66))

const LIB = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float caus(vec2 p,float t){ float a=vn(p*1.7+vec2(t*.23,t*.11)),b=vn(p*1.9-vec2(t*.17,t*.21)+7.); float q=1.-abs(a-b)*2.6; return pow(max(q,0.),6.); }
// what drifts in the water between you and a thing at distance z
float dust(vec2 v,float z,float t,float k,vec2 par){ float a=0.; for(int n=0;n<4;n++){ float f=float(n),sz=mix(5.,15.,f/3.),dz=mix(9.,1.6,f/3.); vec2 p=v*vec2(1.5,1.)*sz+vec2(t*(.05+.05*f)+f*3.1,t*(.03-.014*f)+f*1.7)-par*(1./dz)*sz*1.2; vec2 id=floor(p),g=fract(p)-.5; float r=h1(id+f*17.); vec2 o=(vec2(h1(id+3.1),h1(id+8.7))-.5)*.7+.10*vec2(sin(t*.4+r*20.),cos(t*.33+r*31.)); float d=length(g-o),s=mix(.013,.046,h1(id+5.5))*mix(1.,1.7,step(2.5,f)); a+=smoothstep(s,s*mix(.55,.05,step(2.5,f)),d)*step(mix(.80,.30,k),r)*mix(.34,.12,f/3.)*step(dz*.55,z); } return a; }
vec3 murk(vec3 b,float k){ float L=dot(b,vec3(.3,.59,.11)); return mix(b,vec3(.35,.62,.57)*(.26+L*1.12),k); }`

const VS = 'in vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0.,1.); }'
// ---- the cave: rock in front, two divers, a word standing in the water, the reef behind
const CAVE = `out vec4 o; ${LIB}
uniform sampler2D uP,uF,uZ,uB,uX,uW; uniform vec4 uM,uQ,uV[2],uS[2]; uniform vec2 uR,uPar; uniform float uT,uC,uK,uPush,uWa;
const vec2 C0=vec2(.505,.44);
float zb(vec2 u){ return .62*texture(uZ,vec2(clamp(u.x,.003,.997)*.5,clamp(u.y,.003,.997))).r+.012; }
float zf(vec2 u){ return .62*texture(uZ,vec2(.5+clamp(u.x,.003,.997)*.5,clamp(u.y,.003,.997))).r+.012; }
vec2 at(vec2 q,float i){ return (q-C0)/(1.+uPush*(i-.07))+C0+uPar*(i-.09); }
vec3 wat(vec2 u){ return texture(uB,clamp(u,.01,.99)).rgb; }
void main(){ vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uR,q=uM.xy+s*uM.zw,u=q; float i=.07; for(int k=0;k<4;k++){ i=zb(u); u=at(q,i); } float z=1./i;
  vec3 I=texture(uP,clamp(u,.001,.999)).rgb,B=wat(u),M=murk(B,uK); vec3 c=M+(I-B)*min(exp(-(uC-.16)*min(z,36.)),1.15);
  float day=1.-uK*.75; vec2 w=vec2((u.x-.5)*1.5*z*1.15,z*.9+(.5-u.y)*z*.35); c+=I*caus(w,uT)*smoothstep(.62,.80,u.y)*step(z,26.)*1.1*exp(-uC*z*.7)*day;
  // the word
  vec2 uw=at(q,.077),t=(uw-uQ.xy)/uQ.zw; if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){ float m=texture(uW,t).r*smoothstep(9.5,13.,z)*uWa,aw=exp(-(uC-.155)*8.)*.96; vec3 Bw=murk(wat(uw),uK); float top=smoothstep(.62,.12,uw.y); vec3 lit=vec3(.957,.922,.863)*mix(.80,1.04,top); c=mix(c,Bw+(lit-Bw)*aw+(I-B)*.45*aw,m); }
  // light from above, moving with the waves
  vec2 g=vec2((u.x-.475)*1.5,u.y+.16); float an=atan(g.x,g.y),ray=vn(vec2(an*19.+uT*.09,uT*.06))*vn(vec2(an*47.-uT*.12,uT*.09+3.)); ray=smoothstep(.20,.70,ray); c+=mix(vec3(.62,.78,.95),vec3(.55,.85,.74),uK)*ray*.30*smoothstep(.86,.08,u.y)*(1.-exp(-z*.12))*mix(1.,.40,uK);
  // the divers. the wave runs through the body and grows towards the fins
  for(int k=0;k<2;k++){ vec4 V=uV[k],X=uS[k]; vec2 ud=at(q,.097),l=(ud-V.xy)*vec2(1.5,1.); float cs=cos(V.w),sn=sin(V.w); l=vec2(l.x*cs+l.y*sn,-l.x*sn+l.y*cs)/vec2(V.z*1.5,V.z*1.5*(X.w*676.)/(X.z*640.))+.5; if(l.x<-.02||l.x>1.02||l.y<-.15||l.y>1.15) continue; float b=clamp(l.x,0.,1.); l.y+=b*b*.075*sin(uT*1.9-b*3.1+float(k)*1.7)-(b-.35)*.03*sin(uT*1.9+float(k)*1.7); if(l.y<0.||l.y>1.||l.x<0.||l.x>1.) continue;
    vec4 d=texture(uX,X.xy+l*X.zw); vec3 Bo=k==0?vec3(.20,.33,.50):vec3(.13,.26,.40),Bd=murk(wat(ud),uK); c=mix(c,Bd+(d.rgb-Bo)*exp(-(uC-.16)*9.)*1.05,d.a); }
  c+=M*dust(u,z,uT,uK,uPar)*(.8+.5*uK);
  // the rock you are swimming past
  vec2 r=q; float j=.4; for(int k=0;k<3;k++){ j=zf(r); r=at(q,j); } vec4 F=texture(uF,clamp(r,.001,.999)); F.a=smoothstep(.28,.74,F.a); float ar=exp(-(uC-.16)/j*1.3); vec3 Rb=wat(r),Rm=murk(Rb,uK),R=F.rgb*ar+Rm*(1.-ar)*.62; R=mix(R,Rm+(F.rgb-Rb)*min(exp(-(uC-.16)/j),1.15),smoothstep(.50,.64,r.y)*smoothstep(.06,.225,r.x)*step(r.x,.4)); c=mix(c,R,F.a);
  c+=(h1(gl_FragCoord.xy+fract(uT)*91.)-.5)*.012; o=vec4(c,1.); }`

const tex1 = (gl, p, red, mip) => { const t = gl.createTexture(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, red ? gl.R8 : gl.RGBA8, red ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, p); if (mip) gl.generateMipmap(gl.TEXTURE_2D); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t }
const quad = q => { const gl = q.G.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); q.P.forEach(p => { p.v = gl.createVertexArray(); gl.bindVertexArray(p.v); const l = p.a('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0) }); gl.bindVertexArray(null) }

// The pictures of a toy. A board that lies small among many others waits until somebody opens it (then they really come, no matter who asked before),
// and a picture that did not arrive is asked for again.
const fetcher = (cv, names, put) => { let begun = false; const get = (k, n) => loadBitmap(cv.dataset[k]).then(r => put(k, r)).catch(() => { if (n < 7) setTimeout(() => get(k, n + 1), 350 * 1.8 ** n) }); return () => whenOpen(() => { if (begun) return; begun = true; names.forEach(k => get(k, 0)) }) }
// two lines of the title, set to one width
function wordPic(lines, W = 1800) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), L = lines.map(s => { x.font = '400px Tanker, Impact, sans-serif'; const m = x.measureText(s), wd = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = W / wd; return { s, k, l: m.actualBoundingBoxLeft * k, a: m.actualBoundingBoxAscent * k, d: m.actualBoundingBoxDescent * k } }), gap = W * 0.024, H = Math.ceil(L.reduce((h, l) => h + l.a, 0) + gap * (L.length - 1)) + 8
  c.width = W + 8; c.height = H; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, H); x.fillStyle = '#fff'; let y = 4
  L.forEach(l => { x.font = `${400 * l.k}px Tanker, Impact, sans-serif`; y += l.a; x.fillText(l.s, 4 + l.l, y); y += gap }); return c
}

// the seven days along the bottom, shared by both versions
function week(card, hold0 = 3.4) {
  const B = $$('[data-day]', card), st = { i: 2, till: 0, next: 0, over: false }
  B.forEach((b, i) => { const f = () => { st.i = i; st.till = S.t + 7 }; b.addEventListener('click', f); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { f(); st.over = true } }); b.addEventListener('pointerleave', () => { st.over = false }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) f() }) })
  st.tick = () => {
    if (st.over) st.till = S.t + 1.6
    if (!st.next) st.next = S.t + hold0
    if (S.t < st.till || S.gate || S.hour) st.next = S.t + hold0; else if (S.t > st.next && !S.reduced) { st.i = (st.i + 1) % 7; st.next = S.t + hold0 }
    if (st.was !== st.i) { st.was = st.i; B.forEach((b, i) => { b.setAttribute('aria-pressed', i === st.i) }) }
    return WEEK[st.i]
  }
  return st
}

export function caveToy(card) {
  const cv = $('[data-toy]', card), num = $('[data-vis]', card), say = $('[data-word2]', card), sea = $('[data-sea]', card), D = week(card), ASP = 1.5
  let gl = null, P = null, T = {}, pics = null, W = 1, H = 1, w = 1, h = 1, s = 28.2, vis = -1, txt = '', push = 0.05, px = 0, py = 0, t0 = 0, wp = null, wt = null, Q = [0, 0, 1, 1]
  const sc = scene(cv, { alpha: false, antialias: false }, [[VS, CAVE]], q => { q.drawn = false; gl = q.G.gl; P = q.P[0]; T = {}; wt = null; quad(q) }, () => { T = {}; wt = null; veil(0) }), veil = v => { if (cv.__v !== v) { cv.__v = v; cv.style.opacity = v } }; veil(0) // plain water until the first picture is there. never an empty black board
  const names = ['bg', 'fg', 'z', 'b', 'd'], load = fetcher(cv, names, (k, r) => { (pics = pics || {})[k] = r })
  return {
    warm: () => { load(); sc.warm(); if (sc.dead) { veil(1); cv.style.background = `url(${cv.dataset.fg}) 50% 47% / cover no-repeat, url(${cv.dataset.bg}) 50% 47% / cover no-repeat`; card.classList.add('flat') } }, sleep: sc.sleep, poll: sc.poll, tone: () => 'light',
    size(a, b) { w = a; h = b; const d = S.cap(w < 700 ? 1.8 : 1.35) * S.quality; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } wp = null },
    tick(dt, ptr, lvl, hold) {
      const day = D.tick(), T0 = S.reduced ? 6 : S.t; s = S.reduced ? day.s : damp(s, day.s, 1.9, dt); const m = Math.round(metres(s)), v = verdict(day.s)
      if (m !== vis && num) { vis = m; num.textContent = m } if (v !== txt) { txt = v; say && (say.textContent = v) } if (sea && sea.__d !== day) { sea.__d = day; sea.textContent = `Waves ${day.wave.toFixed(1)} m, wind ${day.wind} km/h` }
      if (!sc.poll() || !pics) return
      const miss = names.find(k => !T[k]); if (miss) { if (pics[miss]) T[miss] = tex1(gl, pics[miss], miss === 'z', miss === 'bg' || miss === 'fg' || miss === 'd'); if (names.some(k => !T[k])) return }
      if (!wp && S.fonts !== false) { wp = wordPic([caps('Underwater'), caps('Visibility')]); wt && gl.isTexture(wt) && gl.deleteTexture(wt); wt = tex1(gl, wp, true, true); t0 = t0 || S.t }
      const a = w / h, Z = 1.05, sx = (a > ASP ? 1 : a / ASP) / Z, sy = (a > ASP ? ASP / a : 1) / Z, small = w < 700, M = [(small ? 0.505 : 0.52) - sx / 2, clamp((small ? 0.5 : 0.47) - sy / 2, 0, 1 - sy), sx, sy]
      const ww = small ? Math.min(0.60 * sx, 0.372) : (a > 2 ? 0.40 : w < 1130 ? 0.41 : 0.475) * sx, wh = ww * ASP * wp.height / wp.width; Q = [0.505 - ww / 2, (small ? 0.615 : 0.668) - wh, ww, wh] // on a phone the opening of the cave is narrower than the board
      px = damp(px, ptr.on ? ptr.x - 0.5 : 0, 2.6, dt); py = damp(py, ptr.on ? ptr.y - 0.5 : 0, 2.6, dt); push = damp(push, S.reduced ? 0.1 : lerp(-0.02, 0.30, E.ioS(clamp(hold))) + Math.sin(T0 * 0.21) * 0.02, 3, dt)
      const par = S.reduced ? [0, 0] : [-px * 0.085 + Math.sin(T0 * 0.27) * 0.012, -py * 0.05 + Math.sin(T0 * 0.36) * 0.012]
      // they swim across the opening, vanish behind the rock and come back in from the other side
      const go = i => { const L = 0.98, x0 = [0.5396, 0.4965][i], f = ((T0 - t0) * (i ? 0.0092 : 0.0088) + (0.99 - x0)) % L; return 0.99 - f }, dv = [go(0), 0.449 + Math.sin(T0 * 0.37) * 0.010, 0.1236, Math.sin(T0 * 0.31) * 0.035], dw = [go(1), 0.5547 + Math.sin(T0 * 0.33 + 2) * 0.009, 0.1458, Math.sin(T0 * 0.29 + 1) * 0.035]
      gl.viewport(0, 0, W, H); [T.bg, T.fg, T.z, T.b, T.d, wt].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) })
      gl.disable(gl.BLEND); gl.useProgram(P.p); gl.bindVertexArray(P.v); ['uP', 'uF', 'uZ', 'uB', 'uX', 'uW'].forEach((k, i) => gl.uniform1i(P.u[k], i))
      gl.uniform4f(P.u.uM, ...M); gl.uniform4f(P.u.uQ, ...Q); gl.uniform4fv(P.u.uV, [...dv, ...dw]); gl.uniform4fv(P.u.uS, [8 / 640, 8 / 676, 534 / 640, 354 / 676, 5 / 640, 372 / 676, 630 / 640, 297 / 676]); gl.uniform2f(P.u.uR, W, H); gl.uniform2f(P.u.uPar, ...par)
      gl.uniform1f(P.u.uT, T0); gl.uniform1f(P.u.uC, thick(s)); gl.uniform1f(P.u.uK, green(s)); gl.uniform1f(P.u.uPush, push); gl.uniform1f(P.u.uWa, S.reduced || S.still ? 1 : E.out3(clamp((S.t - t0) / 1.4))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); sc.drawn = true; veil(1)
    },
  }
}

// ---- one reef, seven days: every strip of the photo has the water of its own day
const REEF7 = `out vec4 o; ${LIB}
uniform sampler2D uP,uZ,uB; uniform vec4 uM; uniform vec2 uR,uPar,uD[7]; uniform float uT,uE[8],uGap,uRad,uWarm; uniform vec3 uBg; // uE: borders in pixels.  uD: thickness and green of each day
float iz(vec2 u){ return .98*max(texture(uZ,clamp(u,.002,.998)).r-.115,0.)+.02; }
void main(){ vec2 px=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y),s=px/uR,q=uM.xy+s*uM.zw; int n=0; for(int k=1;k<7;k++) if(px.x>uE[k]) n=k; float x0=uE[n]+(n>0?uGap*.5:0.),x1=uE[n+1]-(n<6?uGap*.5:0.); vec2 h=vec2(x1-x0,uR.y)*.5,p=abs(px-vec2(x0+h.x,h.y))-h+uRad; float sd=length(max(p,0.))+min(max(p.x,p.y),0.)-uRad,in_=clamp(.5-sd,0.,1.);
  vec2 u=q; float i=.1; for(int k=0;k<4;k++){ i=iz(u); u=q+uPar*(i-.25); } float z=1./i,C=uD[n].x,K=uD[n].y; vec3 B=texture(uB,clamp(u,.01,.99)).rgb,M=murk(B*vec3(.9,.96,1.),K)*mix(1.,1.12,K); float th=(C-.16)*min(z,34.); vec3 I=textureLod(uP,clamp(u,.001,.999),clamp(th*1.5,0.,3.2)).rgb; if(th<.02) I=texture(uP,clamp(u,.001,.999)).rgb;
  vec3 c=M+(I-B)*exp(-th*1.75); float day=1.-K*.8; vec2 g=vec2((u.x-.42)*1.5,u.y+.45); float an=atan(g.x,g.y),ray=vn(vec2(an*21.+uT*.08,uT*.05))*vn(vec2(an*49.-uT*.11,uT*.08+3.)); ray=smoothstep(.22,.72,ray); c+=mix(vec3(.45,.70,.95),vec3(.6,.9,.8),K)*ray*.20*smoothstep(.95,.05,u.y)*(1.-exp(-z*.2))*mix(1.,.4,K);
  vec2 w=vec2((u.x-.5)*1.5*z*1.6,z*1.4+(.5-u.y)*z*.6); c+=I*caus(w,uT)*step(z,6.)*.55*exp(-C*z)*day; c+=M*dust(u,z,uT,K,uPar)*(.7+.6*K); c+=(h1(gl_FragCoord.xy+fract(uT)*91.)-.5)*.012;
  o=vec4(mix(uBg,c,in_),1.); }`

export function weekToy(card) {
  const cv = $('[data-toy]', card), cols = $$('[data-col7]', card), D = week(card, 2.8), nums = $$('[data-m]', card), ASP = 1.5
  let gl = null, P = null, T = {}, pics = null, W = 1, H = 1, w = 1, h = 1, px = 0, py = 0, open = 0, wide = WEEK.map((_, i) => (i === 2 ? 1 : 0)), t0 = 0
  const bg = getComputedStyle(card).backgroundColor.match(/\d+/g).slice(0, 3).map(v => v / 255)
  const sc = scene(cv, { alpha: false, antialias: false }, [[VS, REEF7]], q => { q.drawn = false; gl = q.G.gl; P = q.P[0]; T = {}; quad(q) }, () => { T = {} })
  const names = ['photo', 'z', 'b'], load = fetcher(cv, names, (k, r) => { (pics = pics || {})[k] = r })
  WEEK.forEach((d, i) => { if (nums[i]) nums[i].textContent = Math.round(metres(d.s)) })
  return {
    warm: () => { load(); sc.warm(); if (sc.dead) { cv.style.background = `url(${cv.dataset.photo}) 50% 50% / cover no-repeat`; card.classList.add('flat') } }, sleep: sc.sleep, poll: sc.poll, tone: () => 'dark',
    size(a, b) { w = a; h = b; const d = S.cap(w < 700 ? 1.8 : 1.35) * S.quality; W = Math.round(w * d); H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } cols.forEach(c => { c.__k = '' }) },
    tick(dt, ptr, lvl, hold) {
      D.tick(); const T0 = S.reduced ? 6 : S.t, small = w < 700, grow = small ? 1.5 : 1.75, g = small ? 3 : 8
      wide = wide.map((v, i) => (S.reduced ? +(i === D.i) : damp(v, i === D.i ? 1 : 0, 5.2, dt))); const sum = wide.reduce((x, v) => x + 1 + v * grow, 0); let x = 0; const e = [0]; wide.forEach(v => { x += (1 + v * grow) / sum * w; e.push(x) })
      cols.forEach((c, i) => { const k = e[i].toFixed(1) + '|' + (e[i + 1] - e[i]).toFixed(1); if (c.__k !== k) { c.__k = k; c.style.transform = `translate3d(${e[i].toFixed(1)}px,0,0)`; c.style.width = (e[i + 1] - e[i]).toFixed(1) + 'px'; c.style.setProperty('--o', clamp((wide[i] - 0.55) / 0.4).toFixed(3)) } })
      if (!sc.poll() || !pics) return
      const miss = names.find(k => !T[k]); if (miss) { if (pics[miss]) T[miss] = tex1(gl, pics[miss], miss === 'z', miss === 'photo'); if (names.some(k => !T[k])) return }
      t0 = t0 || S.t; open = S.reduced || S.still ? 1 : E.ioS(clamp((S.t - t0 - 0.3) / 1.8))
      const a = w / h, Z = 1.05, sx = (a > ASP ? 1 : a / ASP) / Z, sy = (a > ASP ? ASP / a : 1) / Z, room = 1 - sy, M = [(small ? 0.47 : 0.5) - sx / 2, a > ASP ? clamp(0.525 - sy / 2 + lerp(-0.03, 0.03, clamp(hold)), 0.012, room - 0.012) : room / 2, sx, sy], k = W / w
      px = damp(px, ptr.on ? ptr.x - 0.5 : 0, 2.6, dt); py = damp(py, ptr.on ? ptr.y - 0.5 : 0, 2.6, dt); const par = S.reduced ? [0, 0] : [-px * 0.028 + Math.sin(T0 * 0.31) * 0.006, -py * 0.018 + Math.sin(T0 * 0.43) * 0.006]
      gl.viewport(0, 0, W, H); [T.photo, T.z, T.b].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) }); gl.disable(gl.BLEND); gl.useProgram(P.p); gl.bindVertexArray(P.v); ['uP', 'uZ', 'uB'].forEach((n, i) => gl.uniform1i(P.u[n], i))
      gl.uniform4f(P.u.uM, ...M); gl.uniform2f(P.u.uR, W, H); gl.uniform2f(P.u.uPar, ...par); gl.uniform1f(P.u.uT, T0); gl.uniform1fv(P.u.uE, e.map(v => v * k)); gl.uniform1f(P.u.uGap, g * k * open); gl.uniform1f(P.u.uRad, (small ? 7 : 14) * k * open); gl.uniform3f(P.u.uBg, ...bg)
      gl.uniform2fv(P.u.uD, WEEK.flatMap(d => [lerp(0.16, thick(d.s), open), green(d.s) * open])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); sc.drawn = true
    },
  }
}
