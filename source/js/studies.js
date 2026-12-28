import { S, define, clock, beside, flag, $, $$, clamp, lerp, damp, seg, E, vhs, caps, rng, fontsReady } from './core.js'
import { press, hex, HEAD, QV, NOISE } from './press.js'
import { PLACES as Q } from './studyplaces.js'
import { capRatio, ink as inkOf } from './word.js'
import { WALL, LAG, strike } from './strike.js'
import { HALL } from './band.js'

// Studies. One wall of glazed tiles. It starts as a pattern in which every tile is one bit, and row by
// row the bits say COMPUTER SCIENCE. Then the tiles turn over and the wall is a mural of Koper bay,
// then they turn again and it is Valencia. Both murals are printed live, so light and water keep moving.
// Laid over the handball court, the wall is not there until the ball hits it: the tiles turn from that point on, and what
// they show first is the piece of the court they replace.
const AT = { in: -78, w1: 58, r1: 122, w2: 232, r2: 300, w3: 424, end: 486 } // screen heights / 100
const REST = [20, 178, 362]
const TEXT = 'COMPUTER SCIENCE', PI = Math.PI
const NAMES = ['v_mount', 'v_ktown', 'v_ksail', 'v_kbeach', 'him', 'cloud1', 'v_far', 'v_arts', 'v_vfront', 'stud', 'cloud2']
const KP = { p: hex('#F8F4EC'), w: hex('#A6BCF2'), i: hex('#1B39B4'), l: hex('#FFFFFF'), h: hex('#DCE6FF') }
const VA = { p: hex('#F6EEE0'), w: hex('#E2AEB4'), i: hex('#74102C'), l: hex('#FFFFFF'), h: hex('#F3CDB8') }

const HAIR = hex('#0B1437'), SUN = hex('#8E1436'), STARS = hex('#1D3BFF') // the shirt of the one who sits is as red as the sun, the one who walks is as blue as the stars

// big letters standing in the water: a white face, a hatched side, an outline
const WORD = `in vec2 t,p; ${HEAD}
uniform sampler2D uWd; uniform vec2 uPx; uniform vec4 uEx; uniform float uMode;
float A(vec2 q){ return texture(uWd,q).a; }
void main(){ if(uMode>.5){ float m=A(t); o=vec4(0.,m*.95,0.,m); return; } float a=A(t),s=0.; for(int i=1;i<=16;i++) s=max(s,A(t-uEx.xy*uPx*float(i)/16.)); float e=0.,f=0.; for(int i=0;i<10;i++){ vec2 d=vec2(cos(float(i)*.6283),sin(float(i)*.6283))*uPx*uEx.z; e=max(e,max(A(t+d),A(t+d-uEx.xy*uPx))); f=max(f,A(t+d)); } for(int i=1;i<16;i+=3) e=max(e,A(t+uPx*vec2(uEx.z,-uEx.z)*.7-uEx.xy*uPx*float(i)/16.));
  float cov=max(max(a,s),e); if(cov<.01) discard; vec3 P=mix(cP,vec3(1.),.72)+grain(p)*.6; float h=abs(fract((p.y-p.x*.32)/uU/3.5)-.5)*2.,D=.80-.22*smoothstep(0.,1.,vn(p*.02/uU)); float side=clamp((D-h)/.24+.5,0.,1.); vec3 c=mix(cI,mix(mix(cP,cW,.75),cI,side),s*(1.-a));
  float fr=a; float g=clamp((.10+.55*uEx.w*smoothstep(.55,1.,t.y)-abs(fract(p.y/uU/3.7+.05*sin(p.x/uU*.05))-.5)*2.)/.25+.5,0.,1.)*smoothstep(.72,.94,t.y); vec3 face=mix(P,cI,g*.0); c=mix(c,face,fr); float edge=f*(1.-smoothstep(.25,.75,a)); c=mix(c,cI,edge*(1.-a)); o=vec4(c*cov,cov); }`
const STAR = `in vec2 t,p; ${HEAD}
uniform vec3 cB; uniform float uRa;
float star(vec2 q,float r,float k){ const vec2 a=vec2(.809016994,-.587785252),b=vec2(-.809016994,-.587785252); q.x=abs(q.x); q-=2.*max(dot(a,q),0.)*a; q-=2.*max(dot(b,q),0.)*b; q.x=abs(q.x); q.y-=r; vec2 e=k*vec2(.587785252,.809016994)-vec2(0.,1.); float h=clamp(dot(q,e)/dot(e,e),0.,r); return length(q-e*h)*sign(q.y*e.x-q.x*e.y); }
void main(){ vec2 q=(t-.5)*2.*vec2(1.,-1.); float d=star(q,.86,.42)*uRa,a=clamp(.5-d,0.,1.); if(a<=0.) discard; float h=abs(fract((q.x*.5+q.y)*uRa/uU/3.4)-.5)*2.; vec3 c=mix(cB,mix(cB,vec3(1.),.45),clamp((.30-h)/.3+.5,0.,1.)*step(0.,q.x*.4-q.y*.2+.1)); o=vec4((c+grain(p))*a,a); }`
// what is behind the tiles
const BED = `in vec2 t,p; ${HEAD}
uniform sampler2D uAng; uniform vec4 uF; uniform vec3 cG,cQ;
void main(){ vec2 g=p/uF.zw; ivec2 c=ivec2(clamp(floor(g),vec2(0.),vec2(textureSize(uAng,0)-1))); vec2 ap=texelFetch(uAng,c,0).rg; if(ap.g<.5){ o=vec4(0.); return; } float op=ap.r; vec2 l=(fract(g)-.5)*uF.zw,e=uF.zw*.5-abs(l); float s=vn(p*.04/uU+7.); float r=.5+.5*sin((p.y/uU+s*9.)*.92); vec3 b=mix(vec3(.13,.055,.075),vec3(.30,.16,.17),r*.62+vn(p*.35/uU)*.25); b*=mix(.30,1.,op)*(.55+.45*smoothstep(0.,uU*20.,l.y+uF.w*.5)); float in_=smoothstep(uU*1.2,uU*3.2,min(e.x,e.y)); vec3 k=mix(cG,cQ,.82*clamp((1.-ap.g)*2.,0.,1.))*(1.+grain(p)*2.); k*=1.-.16*(1.-smoothstep(0.,uU*1.6,min(e.x,e.y))*.0); o=vec4(mix(k,b,max(in_*smoothstep(.0,.12,op),0.)),1.); }`
const TV = `in vec3 a,n; in vec4 b,c; uniform vec4 uF; uniform float uTh,uD,uGap; out vec3 vN,vX,vY,vP; out vec2 vL; flat out vec4 vB; flat out float vK,vF,vO,vC; const float PI=3.14159265;
void main(){ float th=b.z+1e-4,k=floor(th/PI),f=th-k*PI,C=cos(f),Sn=sin(f); mat3 R=mat3(1.,0.,0., 0.,C,-Sn, 0.,Sn,C); float cx=cos(c.x),sx=sin(c.x),cy=cos(c.y),sy=sin(c.y); vC=c.w; mat3 T=mat3(cy,0.,sy, 0.,1.,0., -sy,0.,cy)*mat3(1.,0.,0., 0.,cx,-sx, 0.,sx,cx); mat3 M=T*R; vec2 si=uF.zw-uGap; vec3 q=M*(a*vec3(si,uTh)); vO=max(abs(Sn),max(abs(c.x),abs(c.y))); q.z+=c.z-uTh*.5; float fl=n.z<-.5?-1.:1.; vN=M*n; vX=M*vec3(1.,0.,0.); vY=M*vec3(0.,fl,0.); vL=vec2(a.x,a.y*fl)*si/uF.zw; vB=b; vK=n.z<-.5?k+1.:k; vF=abs(n.z)>.5?1.:0.; vP=vec3(b.xy+q.xy,q.z); float w=(uD-q.z)/uD; vec2 s=(b.xy+q.xy-uF.xy*.5); gl_Position=vec4(s.x/uF.x*2.,-s.y/uF.y*2.,-q.z/uD*.5*w,w); }`
const TF = `in vec3 vN,vX,vY,vP; in vec2 vL; flat in vec4 vB; flat in float vK,vF,vO,vC; out vec4 o; ${NOISE}
uniform sampler2D uA,uB,uW; uniform vec4 uF,uWr; uniform float uU,uD,uBit,uGl,uGap; uniform vec2 uLi; uniform vec3 c0,c1,c2,cW,cN,cE; uniform sampler2D uM; uniform vec2 uNs; uniform vec4 uCo; // c0..c2: pattern. cN: before, cE: after. uCo: columns, rows, first row of the message
vec3 lay(vec2 l,float bit){ if(bit>.5) l.x=-l.x; vec2 q=l+.5; float d1=abs(length(q)-.5),d2=abs(length(q-1.)-.5),d=min(d1,d2),x=1.1/uF.z; vec3 c=mix(c0,c1,smoothstep(.170+x,.170-x,d)); return mix(c,c2,smoothstep(.030+x,.030-x,d)); }
vec3 court(vec2 P){ vec2 g=P/uNs.x; float d=min(abs(mod(g.x-g.y+1.,2.)-1.),abs(mod(g.x+g.y+1.,2.)-1.))*uNs.x*.7071; return mix(mix(cN,vec3(.957,.922,.863),clamp(.75*uNs.y-d+.5,0.,1.)*.2),vec3(1.),textureLod(uM,P/uF.xy,0.).r); }
vec3 pic(float k,vec2 P,vec2 l,float bit){ if(k<-.5) return uNs.x>0.?court(P):cN; if(k<.5){ vec2 w=(P-uWr.xy)/uWr.zw; float a=textureLod(uW,w,0.).a*step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.); return mix(mix(lay(l,bit),c0,.62*vC),cW,a); } vec2 q=vec2(P.x/uF.x,1.-P.y/uF.y); if(k<1.5) return textureLod(uA,q,0.).rgb; if(k<2.5) return textureLod(uB,q,0.).rgb; return cE; }
void main(){ vec3 V=normalize(vec3(vP.xy-uF.xy*.5,vP.z-uD)),N=normalize(vN); if(dot(N,V)>0.) discard; if(vF<.5){ if(vO<.03) discard; float g=vn(vP.xy*.4/uU)*.3+.8; vec3 k=mix(vec3(.62,.30,.25),vec3(.44,.15,.16),smoothstep(-.5,.5,vL.x*.3+vn(vP.xy*.1/uU)-.4))*g*(.55+.6*max(0.,dot(N,normalize(vec3(-.3,-.8,.6))))); o=vec4(k,1.); return; }
  float bit=step(1.5,vB.w),sd=fract(vB.w); vec2 hs=(uF.zw-uGap)*.5,lp=vL*uF.zw,e=hs-abs(lp); float r=uU*3.6; vec2 cr=max(r-e,0.); float al=clamp(r-length(cr)+.5,0.,1.); if(al<.5) discard; vec2 P=vB.xy+lp; float hd=(vK<-.5||vK>2.5?.35:1.)*(1.-.74*vC); vec3 c=pic(vK,P,vL,bit);
  // hand made: nothing is quite flat, and every tile hangs a hair differently
  vec2 bv=smoothstep(vec2(uU*4.2),vec2(0.),e)*sign(lp); vec2 z_=P*.016/uU+sd*40.; float wv=vn(z_),wx=vn(z_+vec2(.3,0.)),wy=vn(z_+vec2(0.,.3)); vec2 tl=(vec2(fract(sd*17.3),fract(sd*31.7))-.5)*.050+vec2(wv-wx,wv-wy)*.055+bv*.42; vec3 n=normalize(N+vX*tl.x+vY*tl.y);
  vec3 R=reflect(V,n); vec2 q=R.xy/(abs(R.z)+.25)-uLi; float wi=smoothstep(.40,.30,abs(q.x))*smoothstep(.52,.40,abs(q.y+.06)),ba=smoothstep(.012,.04,abs(q.x))*smoothstep(.012,.04,abs(q.y)); wi*=mix(.30,1.,ba); float wd=exp(-dot(q,q)*1.4),fr=.045+.955*pow(1.-clamp(dot(-V,n),0.,1.),5.);
  float up=clamp(-bv.y,0.,1.)*.75+clamp(-bv.x,0.,1.)*.45,dn=clamp(bv.y,0.,1.)*.85+clamp(bv.x,0.,1.)*.55; float li=(.52+.48*clamp(dot(N,normalize(vec3(-.25,-.45,.86))),0.,1.)/.86); c*=mix(1.,li,.9); c*=1.-dn*.24*hd; c=mix(c,vec3(1.),up*.22*hd); c*=1.-(1.-wd)*.03*uGl; c=mix(c,vec3(1.),clamp(wi*.095*uGl+(fr-.045)*wi*.9+max(0.,1.-N.z)*wi*.8,0.,.92)*mix(1.,hd,.6)); o=vec4(c,1.); }`

define('studies', (el, it) => {
  const stage = $('[data-stage]', el), cv = $('[data-gl]', el), P = $$('[data-ch]', el), live = it.live, pre = +(el.dataset.preview || 0)
  const flying = live && !S.reduced, over = flying && flag(el, 'over'), lid = flying && el.dataset.next === 'paper', lag = over ? LAG : 0, END = lid ? AT.w3 + 46 : AT.end
  if (live) el.style.height = vhs(S.reduced ? 330 : END + lag + 100); if (over) { el.style.marginTop = vhs(WALL.throw - WALL.end - 100); el.style.zIndex = 3; el.style.background = 'transparent' }
  let wave = 0, wasAt = null, ix = 0, iy = 0, far = 1, court = null, open = null, spill = 1, idle = false, nx = null, pr = null, pin = 0 // wave: how far the hit has run through the wall
  let gl = null, M = null, W = 1, H = 1, w = 1, h = 1, U = 1, k = 1, small = false, cols = 16, rows = 9, tau = 0, tw = 90, th = 100, F = [], tx = {}, geo = null, inst = null, angT = null, T = [], dirty = true, turn = 0, lx = 0.1, ly = -0.1, t0 = 0, walk = 0, L = {}, shown = false
  const R = press(cv, NAMES, el.dataset.pack, Q, [[QV, WORD], [QV, STAR], [QV, BED], [TV, TF]], (g, more) => { gl = g; M = more; F = []; tx = {}; geo = null; angT = null; court = null; dirty = true }, { alpha: !!over })
  const say = P.map(p => $$('[data-in]', p)), run = clock([[AT.w1 - 2, AT.r1 + 8, 1.2], [AT.w2 - 4, AT.r2 + 8, 1.2], lid ? [AT.w3 - 4, AT.w3 + 70, 1.1] : [AT.w3 - 4, AT.end - 4, 1.1]])
  // ---- where everything goes ------------------------------------------------------
  const size = () => {
    w = stage.offsetWidth; h = S.reduced && live ? S.vh : stage.offsetHeight || S.vh; small = w < 821; const d = S.cap(small ? 2 : 1.6) * S.quality; W = Math.round(w * d); H = Math.round(h * d); k = W / w; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; F = [] }
    const tall = w / h < 0.9, K = tall ? Math.max(w * 1.04, h * 1.12) : Math.max(w * 1.04, h * 1.60); U = K / 1600; L.tall = tall; L.hy = tall ? h * (small ? 0.655 : 0.60) : h * lerp(0.505, 0.555, clamp((w / h - 1.6) / 0.5)); L.foot = tall ? h * 0.862 : h * 0.872; L.cx = w / 2
    cols = w < 700 ? 8 : 16; tw = w / cols; rows = Math.max(1, Math.round(h / tw)); if (rows < (cols === 8 ? 16 : 8)) rows = cols === 8 ? 16 : 8; th = h / rows
    ;[ix, iy] = strike(w, h, small); far = Math.hypot(Math.max(ix, w - ix), Math.max(iy, h - iy))
    const r = rng(7), r0 = Math.max(0, Math.floor((rows - 128 / cols) / 2)), bits = [...TEXT].flatMap(ch => [...ch.charCodeAt(0).toString(2).padStart(8, '0')].map(Number)), old = T; T = []
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = (j - r0) * cols + i, n = T.length, o = old[n]; T.push({ i, j, x: (i + 0.5) * tw, y: (j + 0.5) * th, bit: q >= 0 && q < 128 ? bits[q] : +'00100000'[i % 8], msg: q >= 0 && q < 128, r: r(), r2: r(), a: o ? o.a : NaN, v: 0, rx: 0, ry: 0, z: 0, vrx: 0, vry: 0, vz: 0, spin: 0, peek: -9 }) }
    dirty = true
  }
  // where words stand on the murals
  const boxes = () => { const r0 = stage.getBoundingClientRect(), z = r0.width / w || 1; L.box = P.map(p => ['.tx', '.gr'].map(s => { const n = $(s, p); if (!n) return [0, 0, 0, 0]; let b = [1e9, 1e9, -1e9, -1e9]; $$('[data-in]', n).forEach(e => { const was = e.style.transform; e.style.transform = 'none'; const g = document.createRange(); g.selectNodeContents(e); for (const r of g.getClientRects()) { if (r.width < 2) continue; b = [Math.min(b[0], r.left), Math.min(b[1], r.top), Math.max(b[2], r.right), Math.max(b[3], r.bottom)] } e.style.transform = was }); return b[2] > b[0] ? [(b[0] - r0.left) / z, (b[1] - r0.top) / z, (b[2] - r0.left) / z, (b[3] - r0.top) / z] : [0, 0, 0, 0] })) }
  // a word as a picture. returns where its letters are
  const word = (id, s, box) => { // box: width it may use, cap height it may use, base line, where it starts (or centred)
    const g0 = document.createElement('canvas').getContext('2d'); g0.font = '200px Tanker, Impact, sans-serif'; const str = caps(s), cap = capRatio(), a = inkOf(str[0])[0], b = inkOf(str[str.length - 1])[1], ww = g0.measureText(str).width / 200 - a - b, fs = Math.min(box.w / ww, box.cap / cap), pad = Math.max(10, 26 * U), x0 = box.x === undefined ? (w - ww * fs) / 2 : box.x, c = document.createElement('canvas'), cw = ww * fs + pad * 2, ch = cap * fs * 1.04 + pad * 2
    c.width = Math.ceil(cw * k); c.height = Math.ceil(ch * k); const g = c.getContext('2d'); g.scale(c.width / cw, c.height / ch); g.font = fs + 'px Tanker, Impact, sans-serif'; g.fillStyle = '#fff'; g.fillText(str, pad - a * fs, pad + cap * fs + cap * fs * 0.012)
    const t = tx[id] || (tx[id] = gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v)
    const xs = [...str].map((_, i) => x0 + (g0.measureText(str.slice(0, i)).width / 200 - a) * fs); return { t, x: x0 - pad, y: box.base - cap * fs - pad, w: cw, h: ch, top: box.base - cap * fs, base: box.base, fs, xs, cap: cap * fs }
  }
  const texts = () => {
    const pad = small ? 20 : 32, wide = w / h > 2.15 ? 0.86 : 1
    L.w0 = word('w0', 'Studies', { w: w - pad * 2, cap: h * (small ? 0.20 : 0.44) * wide, base: h - (small ? 34 : 40), x: small ? pad : pad })
    const o = { w: w * (small ? 0.91 : 0.86), cap: Math.min(h * (small ? 0.16 : 0.30), (L.foot - L.hy) * 0.81), base: L.foot + (small ? 2 : 6) * U }
    L.w1 = word('w1', 'Bachelor', o); L.w2 = word('w2', 'Erasmus+', o)
  }
  // the court as it stands when the ball arrives: its letters, printed on the first side of the tiles
  const before = () => {
    const pr = beside(el, -1), q = pr && pr.__court; if (!q || !q.L.length) return null; const c = document.createElement('canvas'), z = Math.min(1, 1600 / W); c.width = Math.max(2, Math.round(W * z)); c.height = Math.max(2, Math.round(H * z)); const g = c.getContext('2d'); g.scale(c.width / q.W, c.height / q.H); g.fillStyle = '#000'; g.fillRect(0, 0, q.W, q.H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = q.fs + 'px Tanker, Impact, sans-serif'; const m = g.measureText('H'), b = ((m.fontBoundingBoxAscent || q.fs) - (m.fontBoundingBoxDescent || 0)) / 2; q.L.forEach(([ch, x, y]) => g.fillText(caps(ch), x, y + b)); if (q.low) { g.beginPath(); g.arc(q.low.x, q.low.y, q.low.r, 0, 7); g.fill() }
    const t = court ? court.t : gl.createTexture(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v); return { t, net: q.net }
  }
  const frames = () => { F = [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, seen: false } }); gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
  // ---- the two murals ----------------------------------------------------------------
  const px = v => v * k, sun4 = f => { const a = clamp(f) * 3, i = Math.min(2, Math.floor(a)), q = [0, 0, 0, 0]; q[i] = 1 - (a - i); q[i + 1] = a - i; return q }
  const X = x => L.cx + x * U, Y = y => L.hy + y * U
  const put = (n, o = {}, dx = 0, dy = 0, s = 1) => { const q = Q[n]; R.layer(n, px(X((q[0]) * s) + dx), px(Y(q[1] * s) + dy), px(q[2] * U * s), px(q[3] * U * s), o) }
  const letters = (q, mode, o = {}) => { const p = M[0], u = p.u, b = q.base; R.use(p, o.V || [W, H], o.O || [0, 0]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.t); gl.uniform1i(u.uWd, 0); if (mode) gl.uniform4f(u.uR, px(q.x), px(2 * b - q.y), px(q.w), px(-q.h)); else gl.uniform4f(u.uR, px(q.x), px(q.y), px(q.w), px(q.h)); gl.uniform4f(u.uC, 0, 0, 1, 1); gl.uniform2f(u.uPx, 1 / px(q.w), 1 / px(q.h)); gl.uniform4f(u.uEx, px(9 * U), px(-5.5 * U), px(1.7 * U), 0); gl.uniform1f(u.uMode, mode ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
  const quiet = n => { const b = L.box && L.box[n]; return b ? b.flat().map(px) : null }
  const base = (pal, f, t, more) => ({ quietF: 44, u: px(U) * 1.02, t, ink: 1, night: 0, dusk: 0, w: sun4(f), amb: 0.42, dir: 0.84, pal, hz: px(L.hy), glow: [0, 0, 1, 0, 0, 0, 1, 0], words: [0, 0, px(w), px(h * 0.30)], moonP: [0, 0, 1, 0], sunP: [0, 0, 1, 0], ...more })
  const cloud = (n, x, y, s) => { const q = Q[n]; R.layer(n, px(x), px(y), px(q[2] * U * s), px(q[3] * U * s), { far: 0.9, wash: 0.5, amb: 1.12 }) }
  const front = (n, edge) => { const q = Q[n], s = Math.max(1, (h - L.foot + 6) / ((q[1] + q[3] - edge) * U)); R.layer(n, px(X(q[0] * s)), px(L.foot + (q[1] - edge) * U * s), px(q[2] * U * s), px(q[3] * U * s), { wash: 0.7 }) }
  function koper(t, f) {
    const mm = clamp(w / 390, 1, 2.1), sr = small ? 15 * mm : 34 * U * (L.tall ? 1.25 : 1), sx = w * (small ? 0.85 : 0.455), sy = small ? 104 + (mm - 1) * 12 : Math.max(L.hy - 292 * U, h * 0.20); R.out = F[0].f; R.begin(W, H, base(KP, f, t, { quiet: quiet(1), sunP: [px(sx), px(sy), px(sr), 1], sunC: [...SUN, 1] }))
    const mt = L.tall ? -40 : 0, bx = (i, o) => { const q = Q.v_ksail, s = o.s, y = Y(o.y), x = ((t * o.v + o.x) % 1.3 + 1.3) % 1.3 - 0.15; return [px(x * w), px(y - q[3] * U * s), px(q[2] * U * s), px(q[3] * U * s)] }, boats = [{ x: 0.20, y: 24, v: 0.0021, s: 0.52 }, { x: 0.02, y: 12, v: 0.0013, s: 0.30 }]
    const tdx = L.tall ? w * 0.60 - X(170) : 0
    R.mirror(px(L.hy), px(L.hy + 330 * U), 0.02, V => { put('v_mount', { ...V, flip: px(L.hy), far: 0.8 }, mt); boats.forEach((o, i) => { const b = bx(i, o); R.layer('v_ksail', ...b, { ...V, flip: px(Y(o.y)) }) }); put('v_ktown', { ...V, flip: px(L.hy + 4 * U) }, tdx); letters(L.w1, 1, V) })
    R.sky(px(L.hy) + 2); const cw = Q.cloud1[2] * U * 1.35; cloud('cloud1', ((t * 0.0016 + 0.62) % 1.2) * (w + cw) - cw, L.hy - 268 * U, 1.35); cloud('cloud2', ((t * 0.0011 + 0.13) % 1.2) * (w + cw) - cw, L.hy - 292 * U, 1.2)
    put('v_mount', { far: 0.80, wash: 0.6 }, mt); put('v_ktown', {}, tdx); R.water(px(L.hy), H, 330); boats.forEach((o, i) => R.layer('v_ksail', ...bx(i, o), {})); letters(L.w1, 0)
    // he sits on the E and works
    const q = Q.him, s = small ? 0.42 * mm : 1.23 * L.w1.cap / 270, e = L.w1.xs[4] + L.w1.fs * 0.045, fr = S.reduced ? 2 : Math.floor(t * 7.5) % 12, seat = [905 - q[0], 815 - q[1]]; R.layer('him', px(e - seat[0] * s + 13 * s), px(L.w1.top - seat[1] * s), px(q[2] * s), px(q[3] * s), { frame: fr, halo: small ? 2.6 : 3, cloth: SUN, hair: HAIR })
    front('v_kbeach', 304)
  }
  function vale(t, f, go) {
    R.out = F[1].f; R.begin(W, H, base(VA, f, t, { calm: 1, quiet: quiet(2) }))
    const dx = L.tall ? -8 * U : 0
    R.mirror(px(L.hy), px(L.hy + 330 * U), 0.02, V => { put('v_far', { ...V, flip: px(L.hy), far: 0.6 }, dx); put('v_arts', { ...V, flip: px(L.hy + 7 * U) }, dx); letters(L.w2, 1, V) })
    R.sky(px(L.hy) + 2); const cw = Q.cloud2[2] * U * 1.3; cloud('cloud2', ((t * 0.0013 + 0.20) % 1.2) * (w + cw) - cw, L.hy - 312 * U, 1.3); cloud('cloud1', ((t * 0.0017 + 0.78) % 1.2) * (w + cw) - cw, L.hy - 250 * U, 1.1)
    // twelve stars where the sun was
    { const mm2 = clamp(w / 390, 1, 2.1), p = M[1], u = p.u, cx = w * (small ? 0.865 : 0.51), cy = small ? 106 + (mm2 - 1) * 12 : Math.max(L.hy - 305 * U, h * 0.195), ra = small ? 31 * mm2 : 74 * U, rs = small ? 6.6 * mm2 : 13.5 * U; R.use(p, [W, H], [0, 0]); gl.uniform4f(u.uC, 0, 0, 1, 1); gl.uniform3f(u.cB, ...STARS); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + (S.reduced ? 0 : t * 0.035), r = rs * (1 + 0.03 * Math.sin(t * 1.3 + i * 2.1)); gl.uniform1f(u.uRa, px(r)); gl.uniform4f(u.uR, px(cx + Math.sin(a) * ra - r), px(cy - Math.cos(a) * ra - r), px(r * 2), px(r * 2)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) } }
    put('v_far', { far: 0.62, wash: 0.5 }, dx); put('v_arts', { wash: 0.75 }, dx); R.water(px(L.hy), H, 330); letters(L.w2, 0); front('v_vfront', 341)
    // he walks along the edge of the pool, one step for every bit of scrolling
    const q = Q.stud, s = small ? 0.25 * clamp(w / 390, 1, 2.1) : 0.50 * L.w2.cap / 270, step = 1.253 * 190 * s, x = lerp(-0.12, 1.10, go) * w, fr = ((Math.floor(x / step * 16) % 16) + 16) % 16; R.layer('stud', px(x + q[0] * s), px(L.foot + 40 * U + q[1] * s), px(q[2] * s), px(q[3] * s), { frame: fr, halo: 2.2, ink: STARS, tint: KP.w })
  }
  // ---- tiles ---------------------------------------------------------------------------
  const build = () => {
    geo = gl.createVertexArray(); gl.bindVertexArray(geo); const V = [], face = (n, a, b, c, d) => [a, b, c, a, c, d].forEach(p => V.push(...p, ...n)), q = 0.5
    face([0, 0, 1], [-q, -q, q], [q, -q, q], [q, q, q], [-q, q, q]); face([0, 0, -1], [q, -q, -q], [-q, -q, -q], [-q, q, -q], [q, q, -q]); face([0, -1, 0], [-q, -q, -q], [q, -q, -q], [q, -q, q], [-q, -q, q]); face([0, 1, 0], [-q, q, q], [q, q, q], [q, q, -q], [-q, q, -q]); face([-1, 0, 0], [-q, -q, -q], [-q, -q, q], [-q, q, q], [-q, q, -q]); face([1, 0, 0], [q, -q, q], [q, -q, -q], [q, q, -q], [q, q, q])
    const p = M[3], vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); const A = (n, z, st, o) => { const l = p.a(n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, st, o); return l }; A('a', 3, 24, 0); A('n', 3, 24, 12)
    inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (const [n, o] of [['b', 0], ['c', 16]]) { const l = A(n, 4, 32, o); if (l !== undefined) gl.vertexAttribDivisor(l, 1) } gl.bindVertexArray(null); angT = gl.createTexture()
  }
  const alone = live && !over && !beside(el, -1), from = live ? +el.dataset.start || 0 : 0; let late = false, dry = null // late: somebody was faster than the wall, then it still builds itself in front of him
  // when does each tile turn. d: 0 first, 1 last
  const wait = [q => (over && !late ? Math.hypot(q.x - ix, q.y - iy) / far * 0.90 + q.r * 0.10 : q.j / rows * 0.86 + q.r * 0.14), q => q.i / cols * 0.62 + (1 - q.j / rows) * 0.20 + q.r * 0.18, q => (1 - q.i / cols) * 0.62 + (1 - q.j / rows) * 0.20 + q.r2 * 0.18, q => Math.hypot(q.i / cols - 0.5, (q.j / rows - 0.5) * 0.7) * 1.35 + q.r * 0.15]
  const prog = (n, q) => { const [a, b] = [[AT.in, 22], [AT.w1, AT.r1], [AT.w2, AT.r2], [AT.w3, AT.end - 8]][n], P0 = !n && over && !late ? wave : inv01(a, b, !n && (alone || late) ? (S.still || (late && tau > AT.w1) ? b : t0 ? lerp(a, b, clamp((S.t - t0) / (late ? 1.5 : 2.2))) : a) : tau), len = n ? 0.40 : over && !late ? 0.30 : 0.24; return E.io2(clamp((P0 - clamp(wait[n](q)) * (1 - len)) / len)) }
  const inv01 = (a, b, v) => clamp((v - a) / (b - a))
  const goal = q => { if (S.reduced) return (tau < (AT.w1 + AT.r1) / 2 ? 0 : tau < (AT.w2 + AT.r2) / 2 ? 1 : 2) * PI; return (prog(0, q) + prog(1, q) + prog(2, q) + (lid ? 0 : prog(3, q)) - 1) * PI }
  // the ball arrives. from there the wave runs by itself, and fast scrolling takes it along
  const strikeAt = dt => {
    const T0 = WALL.hit - WALL.throw - lag, by = (pr = pr || beside(el, -1)) && pr.__hit, on = by === undefined || tau > T0 + 26 ? tau >= T0 : by; // the ball says when
    if (on && wasAt === false && !late) T.forEach(q => { const dx = (q.x - ix) / tw, dy = (q.y - iy) / th, a = Math.exp(-(dx * dx + dy * dy) / 5); q.vz -= 260 * U * a; q.vrx += clamp(dy, -1, 1) * 9 * a; q.vry -= clamp(dx, -1, 1) * 9 * a }); wasAt = on
    wave = on ? Math.max(clamp(wave + dt / 1.35), inv01(T0, T0 + 46, tau)) : clamp(wave - dt / 0.75); const o = wave > 0.5; if (o !== open) { open = o; el.style.pointerEvents = o ? '' : 'none' } if (!on || wave < 1) el.__full = false; el.__busy = wave > 0 && !late
  }
  // Scrolled back up while the tiles are still turning: the wall stays on the court it covers, wherever that goes, until the last tile is down.
  const rest = () => { wave = 0; el.__busy = late = false; dirty = true; T.forEach(q => { q.a = goal(q); q.v = q.rx = q.ry = q.z = q.vrx = q.vry = q.vz = 0 }) }
  const stay = rel => {
    pr = pr || beside(el, -1); let k = rel < 0 && !late && !!t0 && (wave > 0 || (!idle && !R.dead) || pr.__fly); if (k && rel < -S.vh * 2.2) { rest(); k = false }
    el.__keep = k; const y = k ? rel + (pr.__py || 0) : 0; if (y !== pin) { pin = y; stage.style.transform = y ? `translate3d(0,${y.toFixed(2)}px,0)` : '' }
  }
  const at = { x: -9, y: -9, on: false }
  const spot = e => { const r = stage.getBoundingClientRect(), z = r.width / w || 1; at.x = (e.clientX - r.left) / z; at.y = (e.clientY - r.top) / z }
  stage.addEventListener('pointermove', e => { spot(e); at.on = e.pointerType !== 'touch' }); stage.addEventListener('pointerleave', () => { at.on = false })
  // press the wall and it shows what is on the other side
  stage.addEventListener('click', e => { if (e.target.closest('a,button')) return; spot(e); if (S.reduced) return; const R0 = tw * 1.75; T.forEach(q => { const d = Math.hypot(q.x - at.x, q.y - at.y); if (d < R0 && S.t - q.peek > 2.4) q.peek = S.t + d / R0 * 0.16 }) })
  const move = dt => {
    let busy = 0; const n = Math.max(1, Math.ceil(dt / 0.012)), h1 = dt / n, near = at.on && S.t - S.moved < 5 ? 1 : 0
    T.forEach(q => {
      const g = goal(q), pk = S.t - q.peek, up = pk > 0 && pk < 1.5 ? 1 : 0, want = g + up * PI; if (isNaN(q.a)) q.a = live ? g : g
      const dx = (at.x - q.x) / tw, dy = (at.y - q.y) / th, inf = near * Math.exp(-(dx * dx + dy * dy) / 1.5), rx = clamp(dy, -1, 1) * inf * 0.34, ry = -clamp(dx, -1, 1) * inf * 0.34, z = -inf * 7 * U + (up || Math.abs(q.v) > 1 ? 0 : 0)
      if (S.reduced) { q.a = want; q.rx = q.ry = q.z = 0; return }
      for (let i = 0; i < n; i++) { q.v += ((want - q.a) * 150 - q.v * 19) * h1; q.a += q.v * h1; q.vrx += ((rx - q.rx) * 210 - q.vrx * 15) * h1; q.rx += q.vrx * h1; q.vry += ((ry - q.ry) * 210 - q.vry * 15) * h1; q.ry += q.vry * h1; q.vz += ((z - q.z) * 210 - q.vz * 17) * h1; q.z += q.vz * h1 }
      if (Math.abs(want - q.a) < 0.0012 && Math.abs(q.v) < 0.01) { q.a = want; q.v = 0 } else busy++
    }); return busy
  }
  const hush = q => { let m = 0; for (let n = 0; n < L.box.length; n++) { const k = P[n].__k || 0; if (k > m) for (const b of L.box[n]) if (b[2] > b[0]) { const dx = Math.max(b[0] - q.x - tw / 2, q.x - tw / 2 - b[2], 0), dy = Math.max(b[1] - q.y - th / 2, q.y - th / 2 - b[3], 0); m = Math.max(m, k * (1 - clamp(Math.hypot(dx, dy) / (tw * 0.3)))) } } return m }
  const wall = () => {
    const d = new Float32Array(T.length * 8), op = new Uint8Array(T.length * 2), gone = over && !late ? 0.004 - PI : -99; let n = 0; T.forEach((q, i) => { if (q.a < gone) return; d.set([px(q.x), px(q.y), q.a, q.bit * 2 + q.r * 0.98, q.rx, q.ry, px(q.z), hush(q)], n++ * 8); op[i * 2] = clamp(Math.abs(Math.sin(q.a)) * 1.2) * 255; op[i * 2 + 1] = 255 - hush(q) * 127 })
    gl.bindTexture(gl.TEXTURE_2D, angT); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, cols, rows, 0, gl.RG, gl.UNSIGNED_BYTE, op); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    // which colour is the grout: follows what most tiles show
    const m = T.reduce((a, q) => a + clamp(q.a / PI, -1, 3), 0) / T.length, G = [hex(over && !late ? '#6E1028' : el.dataset.before || '#F4EBDC'), hex('#C9D3F6'), hex('#D6D3CF'), hex('#DDCFBF'), hex(el.dataset.after || '#6E1028')], i0 = Math.min(3, Math.floor(m + 1)), gr = G[i0].map((v, i) => lerp(v, G[i0 + 1][i], clamp(m + 1 - i0)))
    R.out = null; R.begin(W, H, R.st || base(KP, 0.5, S.t)); gl.disable(gl.BLEND); { const p = M[2]; R.use(p, [W, H], [0, 0]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, angT); gl.uniform1i(p.u.uAng, 0); gl.uniform4f(p.u.uR, 0, 0, W, H); gl.uniform4f(p.u.uC, 0, 0, 1, 1); gl.uniform4f(p.u.uF, W, H, px(tw), px(th)); gl.uniform3f(p.u.cG, ...gr); { const Q0 = [gr, hex('#1D3BFF'), KP.p, VA.p, gr]; gl.uniform3f(p.u.cQ, ...Q0[i0].map((v, i) => lerp(v, Q0[i0 + 1][i], clamp(m + 1 - i0)))) } gl.uniform1f(p.u.uU, px(U)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const p = M[3], u = p.u; gl.useProgram(p.p); gl.bindVertexArray(geo); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.enable(gl.DEPTH_TEST); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL)
    ;[[u.uA, F[0].t], [u.uB, F[1].t], [u.uW, L.w0.t], ...(court ? [[u.uM, court.t]] : [])].forEach(([l, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, i) })
    const gap = Math.max(1.1, 1.5 * U) * k; gl.uniform4f(u.uF, W, H, px(tw), px(th)); gl.uniform4f(u.uWr, px(L.w0.x), px(L.w0.y), px(L.w0.w), px(L.w0.h)); gl.uniform1f(u.uTh, px(Math.max(7, 11 * U))); gl.uniform1f(u.uD, H * 2.1); gl.uniform1f(u.uU, px(U)); gl.uniform1f(u.uGl, S.reduced ? 0.6 : 1); gl.uniform2f(u.uLi, lx, ly); gl.uniform3f(u.c0, ...hex('#1D3BFF')); gl.uniform3f(u.c1, ...hex('#1530E4')); gl.uniform3f(u.c2, ...hex('#5470FF')); gl.uniform3f(u.cW, ...hex('#FBF7EF')); gl.uniform3f(u.cN, ...G[0]); gl.uniform3f(u.cE, ...G[4]); gl.uniform1f(u.uGap, gap); gl.uniform2f(u.uNs, court && !late ? px(court.net) : 0, 1.5 * k)
    if (n) gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n); gl.disable(gl.DEPTH_TEST); R.end()
  }
  // ---- words ---------------------------------------------------------------------------
  const text = (n, from, to) => { const p = P[n], on = tau > from - 2 && tau < to + 20; if (p.__v !== on) { p.__v = on; p.style.visibility = on ? 'visible' : 'hidden' } p.__k = !on ? 0 : S.reduced ? 1 : Math.min(seg(tau, from, from + 24), 1 - seg(tau, to, to + 14)); if (!on) return; say[n].forEach((q, i) => { const a = S.reduced ? 1 : seg(tau, from + i * 1.2, from + 21 + i * 1.2, E.out4), z = S.reduced ? 0 : seg(tau, to + i * 0.35, to + 13 + i * 0.35, E.in2); q.style.transform = `translate3d(0,${((1 - a) * 110 - z * 40).toFixed(1)}%,0)`; q.style.opacity = clamp(a * 3) * (1 - z) }) }
  fontsReady.then(() => { it.ready = true; dirty = true })
  return {
    read: () => { let o = ''; for (let i = 0; i + 8 <= T.length; i += 8) o += String.fromCharCode(parseInt(T.slice(i, i + 8).map(q => q.bit).join(''), 2)); return o },
    size, reach: 4.6, board: 0, at: n => (S.reduced ? n + 0.1 : (REST[n] + lag) / 100) * S.vh, anchor: () => (over ? S.vh * (lag + 15) / 100 : 0), plate: () => (over && wave < 0.6 ? '#6E1028' : tau < AT.w1 + 34 ? '#1D3BFF' : ''), paper: () => (over && wave < 0.6 ? HALL : tau < AT.w1 + 34 ? '#2C46F2' : tau < (AT.w2 + AT.r2) / 2 ? '#DADAE6' : '#E3CEC6'), tone: () => (tau < AT.w1 + 34 || (!lid && tau > AT.w3 + 30) ? 'light' : 'dark'), near(on) { if (on) { R.warm(); if (R.dead) el.classList.add('flat') } else { R.sleep(); shown = false } }, // back later: paper first, until the wall is printed again
    tick(q) {
      if (!q.vis && !el.__keep) { if (over && late && q.rel < 0) rest(); el.__full = false; return } const dt = S.dt; tau = !live ? REST[pre] : S.reduced ? REST[clamp(Math.round(q.rel / S.vh - 0.1), 0, 2)] : clamp(q.rel / S.vh * 100 - lag, -100 - lag, END + 100)
      if (over) { if (late && wave >= 1 && t0 && S.t - t0 > 1.7 && T.every(q => q.a > -0.02)) { late = false; dirty = true } strikeAt(dt); stay(q.rel) } if (live) tau = run(tau) // built in front of him: from now on it is a wall like any other
      { const real = tau; const early = alone && !S.still && !S.reduced && !R.dead && (!t0 || S.t - t0 < 3); if (early && !from) tau = Math.min(tau, t0 ? lerp(AT.in, AT.w1 - 2, (S.t - t0) / 3) : AT.in); if (over) tau = wave < 1 ? lerp(-60, 0, inv01(0.30, 1, wave)) : Math.max(tau, 0); text(0, live ? -34 : -60, AT.w1 - 2); tau = real; if (early && from) { const a = from === 1 ? AT.r1 : AT.r2; tau = Math.min(tau, t0 ? lerp(a - 40, a + 8, (S.t - t0) / 2.4) : a - 40) } text(1, AT.r1 - 26, AT.w2 - 4); text(2, AT.r2 - 26, AT.w3 - 4); tau = real } // opened at a later screen, its words wait for the tiles
      if (R.dead) { const n = tau < (AT.w1 + AT.r1) / 2 ? 0 : tau < (AT.w2 + AT.r2) / 2 ? 1 : 2; if (L.flat !== n) { L.flat = n; cv.style.background = `url(${el.dataset.still.split(' ')[n]}) 50% 100% / cover no-repeat` } if (dry) { dry = false; el.classList.remove('dry') } if (over) cv.style.opacity = wave; return }
      const bare = !shown && !S.gate; if (bare !== dry) { dry = bare; el.classList.toggle('dry', bare) }
      if (over) { const v = bare || late ? Math.round(wave * 50) / 50 : 0; if (v !== spill) { spill = v; stage.style.background = v ? `rgba(244,235,220,${v})` : 'transparent' } }
      if (!R.ready() || !gl) return; if (!S.fonts) return; if (!t0 && live && !alone && !S.still && !S.reduced && (over ? wave > 0.04 : tau > -30)) late = true; if (!geo) build(); if (F.length < 2) { frames(); dirty = true } if (dirty) { texts(); boxes(); if (over) court = before(); dirty = idle = false }
      if (over && !late && wave <= 0 && T.every(q => q.a <= 0.004 - PI)) { if (!idle) { move(dt); wall(); idle = shown = true } t0 = t0 || S.t; return } idle = false // nobody hit it yet: nothing to see, nothing to draw
      if (lid && (nx = nx || beside(el, 1)) && nx.__full) return // the paper lies on it
      lx = damp(lx, at.on ? (at.x / w - 0.5) * 0.85 : 0.16 * Math.sin(S.t * 0.21) - 0.12, 3, dt); ly = damp(ly, at.on ? (at.y / h - 0.5) * 0.65 : -0.10 + 0.07 * Math.cos(S.t * 0.17), 3, dt); if (S.reduced) { lx = -0.12; ly = -0.1 }
      move(dt); t0 = t0 || S.t; const t = S.reduced ? 12 : S.t, lo = Math.min(...T.map(q => q.a)) / PI, hi = Math.max(...T.map(q => q.a)) / PI, a = lo < 1.999 && hi > 0.001, b = lo < 2.999 && hi > 1.001, f = clamp((live ? seg(tau, AT.w1, AT.w2 + 30) : 0.5) * 0.7 + (at.on ? (1 - at.x / w) * 0.3 : 0.15)), f2 = clamp((live ? seg(tau, AT.w2, AT.w3 + 20) : 0.55) * 0.7 + (at.on ? (1 - at.x / w) * 0.3 : 0.15)), go = live ? inv01(AT.w2 + 20, AT.w3 + 30, tau) : 0.72
      // while both are on the wall they take turns, one picture a frame
      turn++; if (a && (!b || turn % 2 || !F[0].seen)) { koper(t, f); F[0].seen = true } if (b && (!a || !(turn % 2) || !F[1].seen)) { vale(t, f2, go); F[1].seen = true }
      wall(); shown = true; el.__full = !!over && lo > -0.02
    },
  }
})
