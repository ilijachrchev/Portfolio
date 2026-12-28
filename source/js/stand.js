import { S, scene, clamp, lerp, damp, seg, E, TAU, rng } from './core.js'

// The stand behind HANDBALL. A few thousand people hold a card each, and by turning it they make moving pictures: the team, the training,
// the pass. When the ball lands, it goes through all of them like a stone through water. Every card turns on its own, every person needs a
// moment to react, and somebody is always late.
const C = { base: [0.405, 0.056, 0.148], blue: [0.130, 0.250, 1.000], rose: [0.820, 0.170, 0.300], cream: [0.965, 0.925, 0.860], deep: [0.300, 0.036, 0.100], navy: [0.050, 0.085, 0.240] }
const PAL = [C.base, C.blue, C.rose, C.cream, C.deep, C.navy]
const V = `in vec3 p; in vec4 a,b; in vec2 r; uniform vec4 uF,uZ,uB,uP; uniform float uUp,uOff,uDim; uniform vec3 uC[6]; uniform vec4 uT[2]; out vec2 v; out vec3 c; out vec4 k; flat out float part; flat out vec2 tile;
// a: place, size, chance.  b: colour now, colour next, how far, how high.  r: tile, reaction.  uF: size, pixels, time.  uZ: zoom, around where, sway.  uB: ball light.  uP: pointer light
void main(){ part=p.z; float s=a.z,q=a.w,t=uF.w,h1=fract(q*91.7),h2=fract(q*417.3); float up=clamp(uUp*1.35-.35*fract(q*7.31),0.,1.); up=up*up*(3.-2.*up);
  float swell=sin(a.x*.0046-t*.85+sin(a.y*.009+t*.31)*1.1)*sin(a.y*.0068+t*.42); float e=b.z*b.z*(3.-2.*b.z),ang=e*3.14159; float idle=(.05+.05*h1)*sin(t*(1.1+h2)+q*40.)+swell*.15;
  vec2 o=vec2(0.),z=vec2(1.); vec3 n=vec3((h1-.5)*.16+swell*.06,0.,1.); float hop=b.w*s*.42+sin(t*(1.6+h1*1.5)+q*33.)*s*.015;
  if(part<.5){ o=vec2(0.,(-.10+up*mix(.20,.02,step(.86,h2)))*s); z=vec2(.72,.80)*s; }
  else { float an=ang+idle*(1.-e*(1.-e)*4.),cs=cos(an),sn=sin(an); vec2 half_=mix(vec2(.40,.31),vec2(.470,.492),up)*s; o=vec2((h2-.5)*.05*s,mix(.33,-.0,up)*s); float ta=(h1-.5)*.10*(1.-.4*up);
    if(part<1.5){ float w=1.+.30*sn*(cs<0.?-1.:1.)*p.y*(cs<0.?-1.:1.); z=half_; vec2 d=vec2(p.x*z.x*w,p.y*z.y*cs); o+=vec2(d.x*cos(ta)-d.y*sin(ta),d.x*sin(ta)+d.y*cos(ta)); z=vec2(0.); n=normalize(vec3(n.x,cs>=0.?-sn:sn,abs(cs))); }
    else { z=vec2(.60,.22)*s; o+=vec2(0.,half_.y*.62); } }
  vec2 w=a.xy+o+p.xy*z-vec2(0.,hop); w=(w-uZ.yz)*uZ.x+uZ.yz; float yy=w.y+uOff; gl_Position=vec4(w.x/uF.x*2.-1.,1.-yy/(uF.y+uOff)*2.,0.,1.);
  v=p.xy; tile=vec2(r.x,step(.32,b.w+(1.-uUp)*step(.93,h2)*.5)); int i=int((b.z<.5?b.x:b.y)*255.+.5); vec3 col=uC[i]; float keep=i==1||i==3?.35:i==2?.75:1.;
  // light: from above, a warm round one that follows the ball, and one for the pointer
  float far=clamp(a.y/uF.y,0.,1.),d1=length((w-uB.xy)/uB.z),d2=length((w-uP.xy)/uP.z),li=mix(mix(.86,.60,up),1.02,smoothstep(-.02,.55,far)); float spot=exp(-d1*d1)*uB.w+exp(-d2*d2)*uP.w;
  float dim=1.; for(int j=0;j<2;j++){ vec4 T=uT[j]; vec2 m=max(vec2(0.),abs(w-T.xy)-T.zw)/vec2(70.,56.); dim*=1.-.42*uDim*keep*exp(-dot(m,m)); }
  float df=max(0.,dot(n,vec3(0.,.62,.785))),sp=pow(max(0.,dot(n,vec3(0.,.33,.944))),30.); float flip=4.*e*(1.-e);
  c=col*(.50+.62*df)*(li+spot*.55)*(1.+(h1-.5)*.15)*dim+(vec3(1.,.90,.84)*sp*(.02+.34*flip)+vec3(1.,.86,.80)*swell*max(0.,swell)*.030)*(li+spot)*dim; if(part<.5||part>1.5) c=vec3((li+spot*.8*(1.-.35*up))*dim*(1.-.30*up));
  k=vec4(s*uZ.x*uF.z,h1,up,q); }`
const F = `in vec2 v; in vec3 c; in vec4 k; flat in float part; flat in vec2 tile; uniform sampler2D uA; out vec4 o;
void main(){ if(part>.5&&part<1.5){ vec2 q=abs(v)-vec2(1.-.16,1.-.16); float d=length(max(q,0.))-.16,w=fwidth(d)+1e-4,al=1.-smoothstep(-w,w*.3,d); float ed=smoothstep(-.20,-.02,d); vec3 m=c*(1.-ed*.16)*(1.+.05*v.y*-1.); o=vec4(m,1.)*al; return; }
  vec2 u=part<.5?vec2((mod(tile.x,8.)+v.x*.48+.5)/8.,(floor(tile.x/8.)+tile.y*2.+v.y*.48+.5)/8.):vec2((mod(tile.x,8.)+v.x*.48+.5)/8.,(4.+floor(tile.x/8.)*.5+v.y*.24+.25)/8.);
  vec4 t=texture(uA,u); o=vec4(t.rgb*c*vec3(.86,.60,.66),t.a); }`
// what is behind and what lies over it: the dark of the stand, two beams from the roof, less light behind the words
const LV = `uniform vec4 uF; uniform float uOff; out vec2 q; void main(){ vec2 z=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); q=vec2((z.x*.5+.5)*uF.x,(.5-z.y*.5)*(uF.y+uOff)-uOff); gl_Position=vec4(z,0.,1.); }`
const EDGE = `float edge(float x,vec2 F,vec4 Z,float y0){ float x0=(x-Z.y)/Z.x+Z.y,u=(x0-F.x*.5)/(F.x*1.12); return (F.y*1.02-(F.y*1.02-y0)*sqrt(1.+u*u)-Z.z)*Z.x+Z.z; }`
const LF = `in vec2 q; uniform vec4 uF,uW,uZ; uniform float uWhat; out vec4 o; ${EDGE} float beam(vec2 a,vec2 dir,vec2 p){ vec2 d=p-a; float l=dot(d,dir),s=abs(dot(d,vec2(-dir.y,dir.x))); float w=20.+l*.17; return step(0.,l)*exp(-s*s/(w*w))*exp(-l/(uF.y*.95)); }
void main(){ if(uWhat<.5){ float a=smoothstep(-1.5,1.5,q.y-edge(q.x,uF.xy,uZ,uW.w)-uW.x); o=vec4(vec3(.150,.016,.050)*a,a); return; }
  float t=uF.w; vec2 A=vec2(uF.x*.06,-uF.y*.05),B=vec2(uF.x*.94,-uF.y*.05); float x1=.55+.16*sin(t*.23),x2=-.55+.16*sin(t*.19+2.); float b=beam(A,normalize(vec2(x1,1.)),q)+beam(B,normalize(vec2(x2,1.)),q); float top=1.-smoothstep(0.,uF.y*.34,q.y),bot=smoothstep(uF.y*.70,uF.y,q.y);
  float in_=smoothstep(-1.,2.,q.y-edge(q.x,uF.xy,uZ,uW.w)-uW.x); vec2 e=(q/uF.xy-.5)*2.; float vg=clamp(dot(e*vec2(.55,.35),e*vec2(.55,.35)),0.,1.); float dk=clamp(top*.30*(1.-uW.y)+bot*.46+vg*.34,0.,.8)*in_; o=vec4(vec3(1.,.72,.74)*b*.115*in_*uW.z,dk); }`
// the flash of a camera, somewhere up there
const XV = `uniform vec4 uF; uniform float uOff; uniform vec4 uX[8]; out float t; void main(){ vec4 x=uX[gl_VertexID]; t=x.z; gl_PointSize=t>0.?x.w*uF.z:0.; gl_Position=t>0.?vec4(x.x/uF.x*2.-1.,1.-(x.y+uOff)/(uF.y+uOff)*2.,0.,1.):vec4(9.); }`
const XF = `in float t; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p),g=exp(-d*d*9.)*.55+exp(-d*d*90.)*1.4,s=exp(-abs(p.x)*22.)*exp(-abs(p.y)*3.2)+exp(-abs(p.y)*22.)*exp(-abs(p.x)*3.2); float a=clamp((g+s*.65)*t*(1.-smoothstep(.75,1.,d)),0.,1.); o=vec4(vec3(1.,.96,.93)*a,a*.9); }`
// flags along the upper edge, against the night
const GV = `in vec4 g; in vec4 h; uniform vec4 uF,uZ; uniform float uOff,uY; out vec2 v; flat out vec4 H; ${EDGE} void main(){ vec2 p=vec2(gl_VertexID%2==1?1.:0.,gl_VertexID/2==1?1.:0.); v=p; H=h; vec2 w=vec2(g.x,g.y+edge(g.x,uF.xy,uZ,uY))+vec2((p.x-.10)*h.x,(p.y-1.)*h.y); w.x+=(1.-p.y)*h.y*g.z; gl_Position=vec4(w.x/uF.x*2.-1.,1.-(w.y+uOff)/(uF.y+uOff)*2.,0.,1.); }`
const GF = `in vec2 v; flat in vec4 H; uniform vec4 uF; uniform vec3 uC[6]; out vec4 o; void main(){ float t=uF.w*(2.6+H.w)+H.w*30.,x=(v.x-.10)/.90; float px=1.2/H.x,py=1.2/H.y; float pole=smoothstep(px*1.5,px*.2,abs(v.x-.10)-px*1.2)*step(.02,v.y); float am=.085*smoothstep(0.,.5,x),w=sin(x*7.5-t)*am+sin(x*13.-t*1.6)*am*.3,y=(v.y-.03-w)/.46; float in_=smoothstep(0.,px*1.5,x)*smoothstep(0.,px*2.,.985-x)*smoothstep(0.,py*3.,y)*smoothstep(0.,py*3.,1.-y); float sh=.80+.42*cos(x*7.5-t)*smoothstep(0.,.4,x); int a=int(H.z),b=int(fract(H.z)*10.+.5); vec3 c=mix(uC[a],uC[b],smoothstep(.30-.02,.30+.02,y)*smoothstep(.70+.02,.70-.02,y))*sh; vec4 q=vec4(c,1.)*in_; q=q+vec4(.10,.09,.13,1.)*pole*(1.-q.a); o=q; }`

// ---- the people: flat little figures, drawn once. 16 of them, first with a card, then with their arms in the air, then only the hands
const people = () => {
  const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n * 8; const g = cv.getContext('2d'), R = rng(77), skin = ['#F2C9A8', '#E3AE86', '#C98B62', '#9A6442', '#6E4630', '#F5D3B8'], hair = ['#2A1A14', '#4A2C1C', '#7A4A26', '#C08A48', '#1B1416', '#8E8378', '#5A2016'], cloth = ['#8A1735', '#2440F0', '#F0E6D6', '#C22B48', '#1A2A66', '#F0E6D6', '#8A1735', '#5F1026']
  const who = [...Array(16)].map((_, i) => ({ s: skin[Math.floor(R() * 6)], h: hair[Math.floor(R() * 7)], c: cloth[i % 8], d: cloth[(i * 3 + 2) % 8], k: i % 8, long: i % 4 === 1, cap: i === 6 || i === 13, bald: i === 10, beard: i % 5 === 2, band: i % 7 === 3, scarf: i % 3 === 0 }))
  const head = (x, y, p, open) => {
    const r = 17.5; if (p.long) { g.fillStyle = p.h; g.beginPath(); g.ellipse(x, y + 7, r * 1.28, r * 1.62, 0, 0, TAU); g.fill() }
    g.fillStyle = p.s; g.fillRect(x - 7, y + 10, 14, 18); g.beginPath(); g.ellipse(x, y, r * 0.94, r * 1.10, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x - r * 0.95, y + 2, 4, 0, TAU); g.arc(x + r * 0.95, y + 2, 4, 0, TAU); g.fill()
    if (!p.bald) { g.fillStyle = p.h; g.beginPath(); g.ellipse(x, y - 5, r * 1.04, r * 0.98, 0, Math.PI * 1.0, TAU); g.quadraticCurveTo(x + r * 0.7, y - 8 + (p.k % 3) * 2, x + (p.k % 2 ? 4 : -4), y - 9); g.quadraticCurveTo(x - r * 0.7, y - 8 + (p.k % 3) * 2, x - r * 1.04, y - 5); g.fill() } if (p.beard) { g.fillStyle = p.h; g.beginPath(); g.ellipse(x, y + 7, r * 0.82, r * 0.72, 0, 0.1, Math.PI - 0.1); g.fill() }
    if (p.cap) { g.fillStyle = p.d; g.beginPath(); g.ellipse(x, y - 6, r * 1.06, r * 0.92, 0, Math.PI, TAU); g.fill(); g.fillRect(x - r * 1.05, y - 8, r * 2.5, 5) } if (p.band) { g.fillStyle = '#F0E6D6'; g.fillRect(x - r * 0.98, y - 9, r * 1.96, 5) }
    g.fillStyle = 'rgba(40,10,14,.85)'; g.beginPath(); g.arc(x - 6, y + 1, 2.1, 0, TAU); g.arc(x + 6, y + 1, 2.1, 0, TAU); g.fill(); if (open) { g.fillStyle = '#5A1020'; g.beginPath(); g.ellipse(x, y + 9.5, 5, 5.4, 0, 0, TAU); g.fill() } else { g.strokeStyle = 'rgba(90,20,30,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 5, 5, 0.25, Math.PI - 0.25); g.stroke() }
  }
  const arm = (x0, y0, x1, y1, x2, y2, c, s) => { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = 15; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(lerp(x1, x2, 0.45), lerp(y1, y2, 0.45)); g.stroke(); g.strokeStyle = s; g.lineWidth = 11; g.beginPath(); g.moveTo(lerp(x1, x2, 0.5), lerp(y1, y2, 0.5)); g.lineTo(x2, y2); g.stroke() }
  who.forEach((p, i) => { for (let up = 0; up < 2; up++) {
    g.save(); g.translate((i % 8) * n, (Math.floor(i / 8) + up * 2) * n); g.beginPath(); g.rect(1, 1, n - 2, n - 2); g.clip(); const x = 64, y = 40 + (i * 7 % 5) - 2
    if (up) { arm(40, 82, 24, 56, 30 - (i % 3) * 5, 16 + (i % 4) * 4, p.c, p.s); arm(88, 82, 104, 56, 98 + (i % 3) * 5, 14 + (i % 5) * 3, p.c, p.s) }
    g.fillStyle = p.c; g.beginPath(); g.moveTo(28, 130); g.lineTo(31, 84); g.quadraticCurveTo(34, 68, 54, 65); g.lineTo(74, 65); g.quadraticCurveTo(94, 68, 97, 84); g.lineTo(100, 130); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(28, 104, 72, 26)
    head(x, y, p, up || i % 6 === 4); if (p.scarf) { g.fillStyle = p.d; g.beginPath(); g.ellipse(64, 66, 21, 8, 0, 0, TAU); g.fill(); g.fillRect(72, 66, 11, 34) } g.restore() }
    // hands around the lower corners of the card
    g.save(); g.translate((i % 8) * n, (4 + Math.floor(i / 8) * 0.5) * n); for (const k of [-1, 1]) { const x = 64 + k * 44; g.fillStyle = p.s; g.beginPath(); g.ellipse(x, 34, 9, 12, k * 0.3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(70,20,20,.35)'; g.lineWidth = 1.6; for (let f = 0; f < 3; f++) { g.beginPath(); g.moveTo(x - k * 9, 27 + f * 5); g.lineTo(x - k * 1, 27 + f * 5.4); g.stroke() } g.fillStyle = p.c; g.fillRect(x - 9, 46, 18, 16) } g.restore() })
  return cv
}

// ---- the pictures. red: the first colour, green: the second, blue: cream. a figure is a handful of round bones
const D = Math.PI / 180
const POSE = { // from the hip down and up: lean, right arm, left arm, right leg, left leg, height above the floor
  runA: [12, -38, 40, 44, 118, 52, -8, -26, -78, 0.02], runB: [12, 46, 116, -36, 42, -26, -78, 52, -8, 0.02], plant: [-8, -62, -28, 62, 104, -16, -62, 40, 16, -0.02], off: [-6, -100, -160, 108, 122, 92, 2, -10, -12, 0.16], peak: [-17, -106, -160, 98, 96, 62, -34, -40, -76, 0.44],
  shoot: [18, 116, 100, 6, 40, 22, -46, -26, -66, 0.40], after: [32, 74, 38, -34, 6, -14, -62, 8, -8, 0.12], land: [22, 36, 20, -34, 14, -30, -72, 30, -10, 0], stand: [3, 14, 34, -10, 22, -9, -13, 11, 5, 0], ready: [7, 52, 104, 34, 98, -16, -24, 20, -2, 0], wind: [-9, -96, -168, 66, 96, -22, -36, 26, 8, 0], pass: [13, 104, 92, -12, 30, -26, -50, 32, 6, 0], cheer: [-3, 158, 172, 200, 186, -10, -12, 10, 8, 0.05],
}
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
const play = (keys, t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [a, p] = keys[i], [b, q] = keys[i + 1]; return mix(POSE[p], POSE[q], E.ioS(clamp((t - a) / (b - a)))) }
const man = (g, x, y, h, P, col, dir = 1) => { // returns where the right hand is
  const [ln, ra, rf, la, lf, rt, rs, lt, ls, up] = P, U = h, hip = [x, y - (0.500 + up) * U], d = (p, a, l) => [p[0] + Math.sin(a * D) * l * U * dir, p[1] + Math.cos(a * D) * l * U], bone = (a, b, w0, w1) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, c = Math.cos(an), s = Math.sin(an), r0 = w0 * U / 2, r1 = w1 * U / 2; g.beginPath(); g.moveTo(a[0] + c * r0, a[1] + s * r0); g.lineTo(b[0] + c * r1, b[1] + s * r1); g.arc(b[0], b[1], r1, an, an + Math.PI, true); g.lineTo(a[0] - c * r0, a[1] - s * r0); g.arc(a[0], a[1], r0, an + Math.PI, an, true); g.fill() }
  g.fillStyle = col; const sh = d(hip, 180 - ln, 0.300), nk = d(hip, 180 - ln, 0.345), hd = d(nk, 180 - ln * 0.4, 0.078); const leg = (t, s) => { const k = d(hip, t, 0.255), f = d(k, s, 0.245); bone(hip, k, 0.118, 0.084); bone(k, f, 0.082, 0.052); bone(f, d(f, s + 78, 0.070), 0.052, 0.040) }, arm = (u, f) => { const e = d(sh, u, 0.165), w = d(e, f, 0.160); bone(sh, e, 0.082, 0.062); bone(e, w, 0.060, 0.046); return w }
  const lh = arm(la, lf); leg(lt, ls); leg(rt, rs); bone(hip, sh, 0.150, 0.190); bone(sh, nk, 0.10, 0.07); g.beginPath(); g.ellipse(hd[0], hd[1], 0.066 * U, 0.080 * U, ln * D * 0.5 * dir, 0, TAU); g.fill(); const rh = arm(ra, rf); return [rh[0], rh[1], lh[0], lh[1]] }
const mate = (g, x, y, h, up, wide, col) => { // from the front, arms around the others
  const U = h, Y = y - up * U; g.fillStyle = g.strokeStyle = col; g.lineCap = 'round'; const ln = (a, b, c, d, w) => { g.lineWidth = w * U; g.beginPath(); g.moveTo(x + a * U, Y - b * U); g.lineTo(x + c * U, Y - d * U); g.stroke() }; const b = up > 0.02 ? 0.05 : 0
  for (const k of [-1, 1]) { ln(k * 0.055, 0.50, k * (0.085 + b), 0.25, 0.105); ln(k * (0.085 + b), 0.25, k * (0.090 - b * 0.4), 0.03 - b * 0.6, 0.075); ln(k * 0.115, 0.775, k * wide / U / 2, 0.765, 0.070) } g.beginPath(); g.moveTo(x - 0.145 * U, Y - 0.80 * U); g.lineTo(x + 0.145 * U, Y - 0.80 * U); g.lineTo(x + 0.100 * U, Y - 0.47 * U); g.lineTo(x - 0.100 * U, Y - 0.47 * U); g.closePath(); g.fill(); g.lineWidth = 0.05 * U; g.lineJoin = 'round'; g.stroke(); g.beginPath(); g.ellipse(x, Y - 0.915 * U, 0.066 * U, 0.080 * U, 0, 0, TAU); g.fill() }
const ball = (g, x, y, r) => { g.fillStyle = '#00f'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
// where a thrown ball is: from, to, how high
const fly = (a, b, h, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(Math.PI * t) * h]
export const RELEASE = 1.8, shotAt = z => z.w * (z.w > z.h * 2.2 ? 0.52 : 0.62) // when the ball leaves the hand, and where he is then
const BEAT = 0.30, RATE = 0.84 // the clock of the pictures, and how fast it runs
const SHOWS = [
  { t: 5.0, go(g, t, z) { // one run, one jump. the ball leaves the picture: from here on it is the real one (see work.js)
    const h = z.h * 0.64, y = z.y + z.h * 0.985, U = z.w, x = z.x + shotAt(z) - U * 0.30 + E.ioS(seg(t, 0, 1.20)) * U * 0.22 + seg(t, 1.0, 1.75) * U * 0.08
    const P = t < 1.02 ? play([[0, 'runA'], [0.26, 'runB'], [0.52, 'runA'], [0.78, 'runB'], [1.02, 'plant']], t) : play([[1.02, 'plant'], [1.22, 'off'], [1.46, 'peak'], [1.62, 'peak'], [1.78, 'shoot'], [1.96, 'after'], [2.2, 'land'], [2.6, 'stand'], [2.9, 'cheer'], [5, 'cheer']], t), H = man(g, x, y - (t > 2.9 ? Math.abs(Math.sin(t * 5)) * h * 0.10 : 0), h, P, '#f00'); if (t < RELEASE - 1e-3) ball(g, H[0], H[1], h * 0.075) } },
  { t: 7.2, go(g, t, z) { // always to the one who is free
    const h = z.h * 0.70, y = z.y + z.h * 0.985, X = [0.10, 0.50, 0.90].map(k => z.x + z.w * k), T = [[0, 1], [1, 2], [2, 1], [1, 0]], one = 1.5, k = Math.min(3, Math.floor(t / one)), q = t - k * one, [a, b] = T[k], r = h * 0.080, dir = X[b] > X[a] ? 1 : -1; const hands = X.map((x, i) => { const me = i === a, him = i === b, P = me ? play([[0, 'ready'], [0.34, 'wind'], [0.60, 'wind'], [0.76, 'pass'], [1.1, 'stand'], [1.5, 'stand']], q) : him ? play([[0, 'stand'], [0.6, 'ready'], [1.5, 'ready']], q) : play([[0, 'stand'], [0.75, 'ready'], [1.5, 'stand']], q); const face = me ? dir : i === 0 ? 1 : i === 2 ? -1 : -dir * (him ? 1 : -1); return man(g, x, y, h, P, i === 1 ? '#0f0' : '#f00', face) })
    const p = q < 0.72 ? [hands[a][0], hands[a][1] - r * 0.3] : fly([X[a] + dir * h * 0.30, y - h * 0.94], [X[b] - dir * h * 0.32, y - h * 0.82], h * 0.16, clamp((q - 0.72) / 0.66)); ball(g, p[0], p[1], r) } },
  { t: 5.4, go(g, t, z) { // seven of them, one after the other
    const n = 7, w = Math.min(z.w / n, z.h * 0.40), h = Math.min(z.h * 0.76, w * 2.75), x0 = z.x + z.w / 2 - w * (n - 1) / 2, y = z.y + z.h * 0.985; for (let i = 0; i < n; i++) { const s = E.back(seg(t, 0.05 + i * 0.13, 0.75 + i * 0.13), 1.2), q = (t - 1.7 - i * 0.16) / 0.62, q2 = (t - 3.35 - (n - 1 - i) * 0.16) / 0.62, j = q > 0 && q < 1 ? Math.sin(q * Math.PI) : q2 > 0 && q2 < 1 ? Math.sin(q2 * Math.PI) : 0; if (s <= 0.01) continue; mate(g, x0 + i * w, y + (1 - s) * h * 1.15, h, j * 0.24, w, i % 2 ? '#0f0' : '#f00') } } },
]

export function stand(cv) {
  let W = 0, H = 0, dpr = 1, n = 0, seat = null, dyn = null, st = null, zone = null, words = [], gl = null, P = null, vao = null, bufs = null, tex = null, flags = null, nf = 0, OFF = 0, top0 = 0, foot = 0, t = 0, small = false
  const pic = document.createElement('canvas'), g = pic.getContext('2d', { willReadFrequently: true }), Q = 4, rings = [], X = new Float32Array(32), xt = [], rnd = rng(5); let show = -1, st0 = 0, up = 0, zoom = 1, touch = [-1e4, -1e4, 0], lit = [0, 0, 1, 0], old = [-1e4, -1e4], dead = false
  const sc = scene(cv, { alpha: true, premultipliedAlpha: true, antialias: true }, [[V, F], [LV, LF], [XV, XF], [GV, GF]], q => { gl = q.G.gl; P = q.P; vao = null }, () => { vao = null })
  const size = (w, h, d, o) => {
    W = w; H = h; small = w < 821; dpr = Math.min(d, small ? 2 : 1.6); OFF = small ? 84 : 150; const pw = Math.round(W * dpr), ph = Math.round((H + OFF) * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph } cv.style.cssText = `position:absolute;left:0;top:${-OFF}px;width:100%;height:calc(100% + ${OFF}px)`; zone = o.zone; words = o.words; foot = o.foot
    // rows go up and away, seats go around: the ends of a row are closer to us
    const s0 = small ? clamp(W / 58, 6.6, 11) : clamp(Math.min(W / 150, H / 84), 7, 14), s1 = s0 * (small ? 1.5 : 2.0), F = W * 1.12, A = [], R = rng(9); let y = top0 = -s0 * 0.42, row = 0; while (y < H + s1 * 2.2) { const k = Math.pow(clamp(y / H), 1.9), s = lerp(s0, s1, k), m = Math.ceil((W / 2 + s) / (s * 0.985)) + 1; for (let i = -m; i <= m; i++) { const th = (i + (row % 2) * 0.5) * s * 0.985 / F, x = W / 2 + F * Math.tan(th), c = 1 / Math.cos(th), yy = H * 1.02 - (H * 1.02 - y) * c; if (x < -s * 1.2 || x > W + s * 1.2 || yy < -s * 3) continue; A.push([x + (R() - 0.5) * s * 0.05, yy + (R() - 0.5) * s * 0.05, s * c, R()]) } y += s * 0.965; row++ }
    A.sort((a, b) => a[1] - b[1]); n = A.length; seat = new Float32Array(n * 6); dyn = new Uint8Array(n * 4); st = { cur: new Uint8Array(n), nxt: new Uint8Array(n), pr: new Float32Array(n), wait: new Float32Array(n), re: new Float32Array(n), sp: new Float32Array(n), lift: new Float32Array(n), hold: new Float32Array(n), px: new Int32Array(n), quiet: new Uint8Array(n), late: new Uint8Array(n), hit: new Float32Array(n), hc: new Uint8Array(n) }; pic.width = Math.ceil(W / Q); pic.height = Math.ceil(H / Q)
    A.forEach((a, i) => { const q = a[3], v = (q * 7919.13) % 1, u = (q * 1237.7) % 1; seat.set([a[0], a[1], a[2], q, Math.floor(v * 16), u], i * 6); st.re[i] = 0.005 + u * u * 0.085 + (v > 0.994 ? 0.7 : 0); st.sp[i] = 1 / (0.16 + v * 0.09); const X0 = clamp(Math.floor(a[0] / Q), 0, pic.width - 1), Y0 = clamp(Math.floor(a[1] / Q), 0, pic.height - 1); st.px[i] = (Y0 * pic.width + X0) * 4; st.quiet[i] = words.some(r => Math.hypot(Math.max(r[0] - a[0], 0, a[0] - r[2]), Math.max(r[1] - a[1], 0, a[1] - r[3]) * 1.15) < 11 + 40 * (q * 3571.3 % 1) ** 1.6) ? 1 : 0; st.late[i] = v > 0.996 ? 1 : 0 })
    const L = [], cols = [2.3, 3.2, 1.3, 0.3, 3.1, 2.3, 1.3]; const nfl = small ? 6 : 13; for (let i = 0; i < nfl; i++) { const h = OFF * (0.44 + R() * 0.24), x = W * (i + 0.25 + R() * 0.5) / nfl; L.push([x, 6 + s0, (R() - 0.5) * 0.24, 0, h * 1.05, h, cols[i % 7], R()]) } flags = new Float32Array(L.flat()); nf = L.length; vao = null
  }
  const build = () => {
    const p = P[0]; vao = gl.createVertexArray(); gl.bindVertexArray(vao); const buf = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use || gl.STATIC_DRAW); return b }, at = (pr, name, k, type, norm, str, off, div) => { const l = pr.a(name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, type, norm, str, off); gl.vertexAttribDivisor(l, div) }
    const q = []; for (let k = 0; k < 3; k++) q.push(-1, -1, k, 1, -1, k, -1, 1, k, -1, 1, k, 1, -1, k, 1, 1, k); buf(new Float32Array(q)); at(p, 'p', 3, gl.FLOAT, false, 0, 0, 0); buf(seat); at(p, 'a', 4, gl.FLOAT, false, 24, 0, 1); at(p, 'r', 2, gl.FLOAT, false, 24, 16, 1); bufs = buf(dyn, gl.DYNAMIC_DRAW); at(p, 'b', 4, gl.UNSIGNED_BYTE, true, 0, 0, 1)
    vao.f = gl.createVertexArray(); gl.bindVertexArray(vao.f); buf(flags); at(P[3], 'g', 4, gl.FLOAT, false, 32, 0, 1); at(P[3], 'h', 4, gl.FLOAT, false, 32, 16, 1); gl.bindVertexArray(null)
    if (!tex || !gl.isTexture(tex)) { tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, people()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE) }
  }
  const ring = (x, y, a, o = {}) => { rings.push({ x, y, a, t: 0, o: 0, v: o.v || Math.hypot(W, H) * 0.62, far: o.far || Math.hypot(W, H) * 0.95, c: o.c === undefined ? 3 : o.c, l: o.l === undefined ? 1 : o.l }); if (rings.length > 5) rings.shift() }
  const flash = k => { for (let i = 0; i < k; i++) xt.push({ t: -rnd() * 0.5, x: rnd() * W, y: rnd() * H * 0.52, s: (small ? 40 : 58) * (0.6 + rnd() * 0.8) }) }
  // every card: what should it show, has its owner noticed, how far has it turned
  const cards = dt => {
    const im = show >= 0 && up > 0.5 ? g.getImageData(0, 0, pic.width, pic.height).data : null, { cur, nxt, pr, wait, re, sp, lift, hold, px, quiet, late, hit, hc } = st, m = rings.length, tr = touch[2] * touch[2], mv = Math.hypot(touch[0] - old[0], touch[1] - old[1]) > 1.5; old = [touch[0], touch[1]]
    for (let i = 0; i < n; i++) {
      const x = seat[i * 6], y = seat[i * 6 + 1]; let w = 0
      if (im && !quiet[i]) { const k = px[i]; w = im[k + 2] > 118 ? 3 : im[k + 1] > 118 ? 2 : im[k] > 118 ? 1 : 0; if (late[i] && w) w = 0 }
      for (let j = 0; j < m; j++) { const r = rings[j], dx = x - r.x, dy = (y - r.y) * 1.12, d = Math.sqrt(dx * dx + dy * dy); if (d <= r.t * r.v && d > r.o * r.v) { const a = r.a * (1 - d / (r.a * r.far)); if (a > 0.10 + seat[i * 6 + 5] * 0.12) { hit[i] = 0.20 + 0.13 * seat[i * 6 + 5]; hc[i] = r.c < 0 ? 0 : quiet[i] ? 2 : r.c; lift[i] = Math.max(lift[i], Math.min(1, a * r.l)) } } }
      if (hit[i] > 0) { hit[i] -= dt; if (hc[i]) w = hit[i] > 0.05 ? hc[i] : 2 }
      if (mv && tr) { const dx = x - touch[0], dy = y - touch[1], d = dx * dx + dy * dy; if (d < tr * (0.55 + 0.45 * seat[i * 6 + 5])) hold[i] = 0.30 + seat[i * 6 + 5] * 0.95 } if (hold[i] > 0) { hold[i] -= dt; if (!w) w = 2 }
      if (pr[i] > 0) { pr[i] += dt * sp[i]; if (pr[i] >= 1) { cur[i] = nxt[i]; pr[i] = 0 } } else if (cur[i] !== w) { wait[i] += dt; if (wait[i] > re[i] * (hold[i] > 0 || hit[i] > 0 ? 0.25 : 1)) { nxt[i] = w; pr[i] = 1e-3; wait[i] = 0 } } else wait[i] = 0
      const l = lift[i] *= Math.exp(-dt * 5.5), k = i * 4; dyn[k] = cur[i]; dyn[k + 1] = pr[i] > 0 ? nxt[i] : cur[i]; dyn[k + 2] = pr[i] * 255; dyn[k + 3] = l > 1 ? 255 : l * 255
    }
  }
  return {
    size, sc, ring, flash, get show() { return show }, get up() { return up }, get clock() { return show < 0 ? -1 : (t - st0) * RATE }, set still(v) { dead = v },
    play(i) { if (i !== show) { show = i; st0 = t } },
    hit(x, y, a) { const k = Math.min(1.25, Math.abs(a) / 520); if (k > 0.18) ring(x, y, k, { c: 3 }); if (k > 0.8) flash(5) },
    // o: how far the cards are up, zoom, light of the ball, pointer, what comes next
    tick(dt, o) {
      t += dt; up = o.up; zoom = o.zoom; touch = o.touch; lit = o.lit; for (let i = rings.length - 1; i >= 0; i--) { rings[i].o = rings[i].t; rings[i].t += dt; if (rings[i].t * rings[i].v > Math.hypot(W, H) * 1.25) rings.splice(i, 1) }
      g.fillStyle = '#000'; g.fillRect(0, 0, pic.width, pic.height); let done = false; if (show >= 0) { const s = SHOWS[show], q = (t - st0) * RATE, f = Math.floor(q / BEAT + 1e-3) * BEAT, z = { x: zone[0] / Q, y: zone[1] / Q, w: zone[2] / Q, h: zone[3] / Q }; if (q < s.t) { s.go(g, f, z); } else done = true }
      if (!n) return done; cards(Math.min(dt, 0.05)); if (rnd() < dt * 0.55) flash(1); for (let i = xt.length - 1; i >= 0; i--) { xt[i].t += dt; if (xt[i].t > 0.34) xt.splice(i, 1) } X.fill(0); xt.slice(0, 8).forEach((f, i) => { if (f.t > 0) X.set([f.x, f.y, Math.exp(-f.t * 11), f.s], i * 4) })
      if (!sc.poll()) return done; if (!vao) build(); const fx = [W, H, dpr, S.reduced ? 3 : t], fc = PAL.flat()
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST)
      const back = P[1], over = w => { gl.useProgram(back.p); gl.bindVertexArray(null); gl.uniform4fv(back.u.uF, fx); gl.uniform1f(back.u.uOff, OFF); gl.uniform1f(back.u.uWhat, w); gl.uniform4f(back.u.uW, 2, up, o.beam, top0); gl.uniform4f(back.u.uZ, zoom, o.at[0], o.at[1], 0); gl.drawArrays(gl.TRIANGLES, 0, 3) }
      if (o.top > 1) { const f = P[3]; gl.useProgram(f.p); gl.bindVertexArray(vao.f); gl.uniform4fv(f.u.uF, fx); gl.uniform1f(f.u.uOff, OFF); gl.uniform1f(f.u.uY, top0); gl.uniform4f(f.u.uZ, zoom, o.at[0], o.at[1], 0); gl.uniform3fv(f.u.uC, fc); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nf) }
      over(0); const p = P[0]; gl.useProgram(p.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bufs); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(p.u.uA, 0); gl.uniform4fv(p.u.uF, fx); gl.uniform4f(p.u.uZ, zoom, o.at[0], o.at[1], 0); gl.uniform4f(p.u.uB, ...lit); gl.uniform4f(p.u.uP, touch[0], touch[1], small ? 110 : 190, touch[2] ? 0.55 : 0); gl.uniform1f(p.u.uUp, up); gl.uniform1f(p.u.uDim, o.dim); gl.uniform1f(p.u.uOff, OFF); gl.uniform3fv(p.u.uC, fc)
      const T = [0, 1].map(i => { const r = words[i]; return r ? [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2] : [-1e4, -1e4, 0, 0] }).flat(); gl.uniform4fv(p.u.uT, T); gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, n)
      over(1); const x = P[2]; gl.useProgram(x.p); gl.bindVertexArray(null); gl.uniform4fv(x.u.uF, fx); gl.uniform1f(x.u.uOff, OFF); gl.uniform4fv(x.u.uX, X); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, 8); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); void foot; void dead; void damp
      return done
    },
  }
}
