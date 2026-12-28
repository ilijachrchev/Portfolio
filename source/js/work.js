import { S, define, clock, beside, flag, $, $$, clamp, lerp, damp, inv, seg, E, goTo, fontsReady, remeasure, vhs, scene } from './core.js'
import { makeBall } from './ball.js'
import { EIGHT, eight } from './eight.js'
import { capRatio, edges } from './word.js'
import { GLOSS, tube, lathe } from './solid.js'
import { WALL, strike } from './strike.js'
import { stand, shotAt, RELEASE } from './stand.js'
import { HALL, NAVY as DEEP } from './band.js'

// Work, newest first. The 8 of 8x is one bent pipe, and the pipe goes on: down the page, once around itself, until it
// ends above a handball court. Something round is on its way through it, and at the end it pops out: the ball. So reading
// down is going back, from the code to the court.
const AT = { go: 104, court: 279, throw: 384, end: 431 } // screen heights / 100
const COURT = 1.73 // where the court starts, in screens
const SWAP = [72, 46] // phones and tablets held upright: where the list takes the place of the numbers, and how much scrolling it gets
const PIPE = 0.165
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
const INK = { blue: ['#1D3BFF', '#8FA8FF', '#0A1A9A'], cream: ['#EADDC8', '#FFFFFF', '#A97B77'] }
for (const k in INK) INK[k] = INK[k].map(hex)

const DV = `in vec4 a; uniform vec4 uF,uK,uP; uniform vec3 uS; uniform float uCam,uTop; out vec4 c; out float e; // uS: fallen into one line, where it is, how thick
// a: place in the grid x,y, order of joining, random.  uK: gathered, lit, dot radius, fade.  uF: width, height, density, time
void main(){ vec2 g=vec2(fract(a.w*917.13)*1.16-.08,fract(a.w*313.7+.37)*1.1-.05)*uF.xy; float k=clamp(uK.x*1.7-a.w*.7,0.,1.); k=k*k*(3.-2.*k); vec2 q=mix(g,a.xy,k); float fl=clamp(uS.x*1.45-fract(a.w*73.7)*.45,0.,1.); fl=fl*fl*fl; q.y=mix(q.y,uS.y+fract(a.w*57.3)*uS.z,fl*k);
  float o=a.z,at=uK.y*1.013,lit=smoothstep(0.,.012,at-o),front=lit*smoothstep(.05,.0,at-o)*step(uK.y,.999);
  // the first ones are blue like the 8 they come from, the newest are the biggest and nearly white. every now and then a light runs through all of them
  vec3 on=o<.5?mix(vec3(.114,.231,1.),vec3(.56,.66,1.),o*2.):mix(vec3(.56,.66,1.),vec3(.957,.922,.863),o*2.-1.); float w=(fract(uF.w/7.)*1.7-.25-o)/.07,run=exp(-w*w)*step(.999,uK.y);
  float r=mix(.55+a.w*.9,uK.z*mix(.86,1.,smoothstep(0.,.9,o)),k),d=length(q-uP.xy),up=uP.z*k*exp(-d*d/(2.*uP.w*uP.w)); r*=1.+max(front*.35,max(up*.45,run*.22));
  on=mix(mix(on,vec3(1.),max(up*.8,run*.30)),vec3(.36,.45,1.),front); float tw=.5+.5*sin(uF.w*(.7+a.w*1.9)+a.w*91.); q.y-=uCam*mix(.55+a.w*.3,1.,k);
  c=vec4(mix(vec3(1.,.93,.84),mix(vec3(.125,.18,.42),on,lit),k),mix(.25+.5*tw*a.w,1.,k)*uK.w); if(uTop>0.) c.a*=mix(smoothstep(-.05,1.,q.y/uTop),1.,k);
  e=1./(r*uF.z+1.); gl_PointSize=(r*uF.z+1.)*2.; gl_Position=vec4(q.x/uF.x*2.-1.,1.-q.y/uF.y*2.,0.,1.); }`
const DF = `in vec4 c; in float e; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,1.-e*1.6,d)*c.a; o=vec4(c.rgb*a,a); }`
// somebody new: one dot pops up, and a ring goes out from it.  uJ: place x,y, how far (0 to 1).  uR: radius of a dot
const JV = `uniform vec4 uF; uniform vec3 uJ[3]; uniform vec2 uR; out float t,R; void main(){ vec3 j=uJ[gl_VertexID]; t=j.z; R=uR.x*9.*uF.z; gl_PointSize=t>0.&&t<1.?R*2.:0.; gl_Position=t>0.&&t<1.?vec4(j.x/uF.x*2.-1.,1.-(j.y-uR.y)/uF.y*2.,0.,1.):vec4(9.,9.,0.,1.); }`
const JF = `in float t,R; out vec4 o; void main(){ float d=length(gl_PointCoord*2.-1.)*R,u=R/9.,q=1.-t,b=sin(3.14159*min(t*1.6,1.)),r=u*(1.+1.9*b)*step(t,.63),w=max(1.,u*.42),g=r+u*7.*(1.-q*q*q)*step(.01,t); float a=max(smoothstep(r+.6,r-.6,d),smoothstep(w+.6,w-.6,abs(d-min(g,u*8.2)))*q*q*.9); o=vec4(vec3(.949,.647,.733)*a,a); }`
const MV = `in vec3 a,n,g; in float s; uniform mat4 uM; uniform vec4 uF; uniform vec3 uB; out vec3 N,lp; out float sv; void main(){ float d=(s-uB.x)/uB.y,b=uB.z*exp(-d*d*d*d*.9-d*d*.6); vec3 q=a+n*b,m=normalize(n+g*b*(3.6*d*d*d+1.2*d)/uB.y); vec3 p=(uM*vec4(q,1.)).xyz; N=normalize(mat3(uM)*m); N.y=-N.y; lp=a; sv=s; float w=1.-p.z/uF.z; vec2 c=p.xy-uF.xy*.5; gl_Position=vec4(c.x/uF.x*2.,-c.y/uF.y*2.,-p.z/uF.z*.9*w,w); }`
const MF = `in vec3 N,lp; in float sv; ${GLOSS}
uniform vec3 uA,uH,uD; uniform vec4 uG; out vec4 o; // uG: grown until, pulse place, pulse strength, pulse length
void main(){ if(sv>uG.x) discard; vec3 c=gloss(normalize(N),uA,uH,uD); float q=sv-uG.y; float head=exp(-pow(max(q,0.)/uG.w*3.,2.))*exp(min(q,0.)/uG.w); c+=(uH*.55+vec3(.35))*head*uG.z*(.35+.65*max(0.,normalize(N).z)); o=vec4(min(c,1.),1.); }`

define('work', (el, it) => {
  const stage = $('[data-stage]', el), cv = $('[data-gl]', el), panel = $('[data-panel]', el), cvn = $('[data-net]', el), ballEl = $('[data-ball]', el), cvb = $('canvas', ballEl), goal = $('[data-goal]', el), tl = $('[data-tl]', el), stops = $$('[data-stop]', el), bar = $('[data-bar]', el), jobs = $$('[data-job]', el), live = it.live, pre = +(el.dataset.preview || 0)
  // the last thing here is a throw. with a wall behind it, the ball hits that wall and the wall answers (see studies)
  const wall = live && !S.reduced && el.dataset.next === 'wall', END = wall ? WALL.end : AT.end, shade = $('[data-shade]', el), home = $('[data-ball]', el).parentNode; let guest = null, bounce = 0, nx = null; const next = () => nx || (nx = beside(el, 1)) || el
  // opened on its own there is nothing above it to scroll from, so it starts where it is complete and plays its entrance by itself
  const LEAD = live && !S.reduced && !flag(el, 'over') && !beside(el, -1) ? 70 : 0; let t0 = 0
  if (live && S.reduced) el.style.height = vhs(200); if (live && !S.reduced) { el.style.height = vhs(END + 100 - LEAD); if (flag(el, 'over')) { el.style.marginTop = vhs(-100); el.style.zIndex = 2 } }
  // what is behind HANDBALL: the lines of a net, or a stand full of people
  const back = el.dataset.back === 'stand' ? stand(cvn) : null, bk = { up: 0, zoom: 1, show: 0, rest: 0, hov: -1, li: 0, lx: 0, ly: 0, d: false }, notes = $$('.notes li', el); if (back) { panel.style.background = 'none'; notes.forEach((n, i) => { n.addEventListener('pointerenter', () => { bk.hov = i }); n.addEventListener('pointerleave', () => { bk.hov = -1 }) }) }
  const B = makeBall(cvb, 720), mk = p => ({ el: p, word: $('[data-word]', p), L: $$('[data-l]', p).map((n, j) => ({ el: n, j, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, hx: 0, hy: 0, w: 1, h: 1 })), O: $$('[data-o]', p).map(n => ({ el: n, x: 0, y: 0, r: 10 })), T: $$('[data-in]', p), fs: 100 })
  const EI = mk($('[data-ch="0"]', el)), ML = mk($('[data-ch="1"]', el)), J = jobs.map(p => ({ el: p, T: $$('[data-in]', p), L: $$('[data-l]', p), ck: clock([[0, 1, 0.8]]) }))
  const tE = LEAD ? t => t : clock([[-60, 48, 1.6, 0.16]]), tM = LEAD ? t => t : clock([[AT.court - 42, AT.court + 36, 1.0, 0.3]]), tS = clock([[0, 20, 0.75, 0.3]]), NUMS = $$('.nums [data-in]', EI.el), KIND = $$('.kinds [data-in]', EI.el), HEAD = EI.T.filter(n => !NUMS.includes(n) && !KIND.includes(n)); let now = 0 // the words and the dots have a clock that never stops half way
  let W = 1440, H = 900, tau = 0, cam = 0, small = false, gl = null, P = null, oct = null, geo = {}, dots = null, dvao = null, dbuf = null, nDots = 0, path = null, dirty = true, head = 0, prev = null, counted = -1, ctx = null, cur = -1, hot = false, once = false, pT = 0, ring = 0, held = 0, two = 0, floor = 0, YP = COURT
  const bare = flag(el, 'clear')
  const kick = { y: 0, v: 0 }, at = { x: -999, y: -999 }
  const sc = scene(cv, { alpha: true, premultipliedAlpha: true, antialias: true }, [[DV, DF], [MV, MF], ...EIGHT, [JV, JF]], q => { gl = q.G.gl; P = q.P; oct = eight(gl, P.slice(2)); geo = {}; dvao = null; dirty = true }, () => { geo = {}; dvao = null })
  // ---- layout ---------------------------------------------------------------------
  // on the phone the numbers and the three columns start where the words above them end, however many lines those take
  const under = () => { const tx = $('.tx', EI.el), two = [$('.nums', EI.el), $('.kinds', EI.el)]; two.forEach(n => { n.style.top = '' }); if (two[0].offsetLeft > 40) return; const y = tx.offsetTop + tx.offsetHeight + 20; two.forEach(n => { n.style.top = y + 'px' }) }
  const fit = q => { const w = q.word, pad = small ? 20 : 32, side = q === EI && !small ? $('[data-plot]', EI.el).offsetLeft - pad - 30 : 1e9, // the 8X never runs into the dots next to it
       cap = capRatio(); w.style.fontSize = '100px'; w.style.setProperty('--cap', cap); const l = $('[data-line]', w), e = edges(l), ww = l.scrollWidth - (e[0] + e[1]) * 100, room = small && q === EI ? (() => { const b = q.el.getBoundingClientRect(), z = b.width / q.el.offsetWidth || 1, end = n => ($(n, q.el).getBoundingClientRect().bottom - b.top) / z; return H - 34 - Math.max(end('.nums') + 96, end('.kinds') + 46) })() : 0, free = room ? clamp(room, H * 0.18, H * 0.40) : parseFloat(w.dataset.cap || 48) / 100 * H * (small ? +w.dataset.phone || 0.74 : S.side ? +w.dataset.low || 0.94 : W / H > 2.15 ? +w.dataset.wide || 1 : 1), fs = Math.min((W - pad * 2) / ww * 100, free / cap, side / ww * 100); w.style.fontSize = fs.toFixed(2) + 'px'; l.style.marginLeft = (-e[0] * fs).toFixed(2) + 'px'; q.fs = fs; if (q === EI) { w.style.bottom = ''
    if (!small) { const o = $('[data-o]', w).getBoundingClientRect(), b = q.el.getBoundingClientRect(), z = b.width / q.el.offsetWidth || 1, tx = $('.tx', q.el), over = tx.offsetTop + tx.offsetHeight + 18 - (o.top - b.top) / z; if (over > 0) { q.fs = fs * Math.max(0.5, 1 - over * z / o.height); w.style.fontSize = q.fs.toFixed(2) + 'px'; l.style.marginLeft = (-e[0] * q.fs).toFixed(2) + 'px' } } // on a phone on its side the 8X stays below the words
    if (small) { const b = q.el.getBoundingClientRect(), z = b.width / q.el.offsetWidth || 1, o = $('[data-o]', w).getBoundingClientRect(); w.style.bottom = (parseFloat(getComputedStyle(w).bottom) + 34 - (b.bottom - o.bottom) / z).toFixed(1) + 'px' } } }
  const size = () => {
    if (!stage.offsetWidth || !stage.offsetHeight) return // not laid out right now, for example on the way to the full window
    const r0 = stage.getBoundingClientRect(), z = r0.width / stage.offsetWidth || 1; W = stage.offsetWidth; H = S.reduced && live ? S.vh : stage.offsetHeight; small = W < 821; { const x = small && live ? S.reduced ? 45 : SWAP[1] : 0; if (x !== held) { held = x; el.style.height = vhs(S.reduced ? 200 + held : END + 100 - LEAD + held) } }
    const d0 = S.cap(small ? 2 : 1.6), d = S.shown < 1 ? d0 * Math.min(1, S.shown * 2) : Math.max(d0 * S.quality, Math.min(d0, 1)), pw = Math.round(W * d), ph = Math.round(H * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph }
    for (const n of [EI.el, ML.el, panel, ballEl, ...jobs]) n.__v = null
    for (const q of J) for (const l of q.L) if (l.__w) { l.__w = 0; l.__n = null; l.style.width = '' } // measured again at the new size
    under()
    for (const q of [EI, ML]) { q.el.style.transform = 'none'; q.el.style.visibility = 'visible'; q.L.forEach(l => { l.el.style.transform = 'none' }); fit(q); const b = q.el.getBoundingClientRect(), rel = n => { const r = n.getBoundingClientRect(); return [(r.left - b.left) / z, (r.top - b.top) / z, (r.right - b.left) / z, (r.bottom - b.top) / z] }; q.L.forEach(l => { const a = rel(l.el); l.hx = (a[0] + a[2]) / 2; l.hy = (a[1] + a[3]) / 2; l.w = a[2] - a[0]; l.h = a[3] - a[1] }); q.O.forEach(o => { if (!o.el) return; const a = rel(o.el); o.x = (a[0] + a[2]) / 2; o.y = (a[1] + a[3]) / 2; o.r = (a[3] - a[1]) / 2 }) }
    net2.size(); ML.R = Math.max(ML.O[0].r, ML.fs * capRatio() * 0.36) // in the hand and on the way to the wall it is as big as a ball should be
    // the field of users
    const pl = $('[data-plot]', EI.el), eb = EI.el.getBoundingClientRect(), t0 = ($('.nums', EI.el).getBoundingClientRect().bottom - eb.top) / z + (small ? 12 : 22), t1 = small ? EI.O[0].y - EI.O[0].r - 24 : ($('.kinds', EI.el).getBoundingClientRect().top - eb.top) / z - 24; floor = t1; pl.style.top = t0.toFixed(1) + 'px'; pl.style.height = Math.max(36, t1 - t0).toFixed(1) + 'px'
    // one dot for each of them, in a full block. every dot sits on whole pixels, so they all look alike and nothing flickers
    const pr = pl.getBoundingClientRect(), x0 = (pr.left - eb.left) / z, y0 = (pr.top - eb.top) / z, w = pr.width / z, h = Math.max(40, pr.height / z), n = 6500, o = EI.O[0]; let best = null; dots = []
    for (let a = 2; a < 80; a += a < 12 ? 1 : 2) for (let b = Math.ceil(a * (a < 12 ? 0.66 : 0.76)); b <= a; b++) { // 6,500+: a few rows more are fine, a hole or half a row is not
      const c = Math.floor(w * d / a - 0.5), r0 = Math.ceil(n / Math.max(1, c)), r = Math.max(r0, Math.min(Math.floor((h + 4) * d / b), Math.floor(6900 / Math.max(1, c)))), fill = r * b / (h * d), q = fill * (1 - Math.abs(b / a - 0.866) * 0.35) * (a % 2 ? 0.985 : 1); if (c > 0 && r * b <= (h + 4) * d && fill > (d < 1 ? 0.9 : 0.78) && (!best || q > best.q)) best = { q, a: a / d, b: b / d, c, r } }
    if (!best) { const c = Math.max(1, Math.round(Math.sqrt(n * Math.max(1, w) / h * 0.866))), r = Math.ceil(n / c); best = { a: w / (c + 0.5), b: h / r, c, r } }
    { const { a, b, c, r } = best, f = best.q ? Math.floor(a * d / 2 + 0.01) / d : a / 2, X = (Math.round(x0 * d) + 0.5) / d + a / 2 - 0.5 / d, Y = Math.round(y0 * d) / d + b / 2; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const x = X + i * a + (j % 2) * f, y = Y + j * b; dots.push([x, y, Math.hypot(x - o.x, (y - o.y) * 1.2) * (0.94 + 0.12 * Math.abs(Math.sin((j * c + i) * 12.9898) * 43758.5453 % 1))]) } dots.r = Math.min(a, Math.hypot(a / 2, b)) * 0.43; dots.block = [X, Y, c, r, a, b] } dots.sort((a, b) => a[2] - b[2])
    if (back) { const bx = n => { const q = $(n, ML.el).getBoundingClientRect(), b = ML.el.getBoundingClientRect(); return [(q.left - b.left) / z, (q.top - b.top) / z, (q.right - b.left) / z, (q.bottom - b.top) / z] }, a = bx('.tx'), b = bx('.gr'), top = Math.min(...ML.L.map(l => l.hy - l.h / 2)); const zn = small ? [W * 0.05, b[3] + 16, W * 0.90, Math.max(70, top - b[3] - 30)] : (x0 => [x0, H * 0.065, Math.max(W * 0.20, b[0] - 14 - x0), top - H * 0.065 - 12])(Math.max(W * 0.20, a[2] + 14)); back.size(W, H, S.cap(2) * Math.max(0.75, S.quality), { words: [a, b], foot: H, zone: zn }); const h = zn[3] * 0.64, x = zn[0] + shotAt({ w: zn[2], h: zn[3] }), y = zn[1] + zn[3] * 0.985; ML.hand = { x: x - zn[2] * 0.30 + h * 0.10, y: y - h * 0.62, r: h * 0.075 }; ML.shot = { x: x + h * 0.36, y: y - h * 1.08, r: h * 0.085 } } else { cvn.width = W; cvn.height = H; ctx = cvn.getContext('2d'); net.make() } prev = null; once = false; plan(); dirty = true
    el.__court = { W, H, fs: ML.fs, net: net.s, L: ML.L.map(l => [l.el.textContent, l.hx, l.hy]) }
  }
  // ---- the pipe: straight runs and clean bends, like real plumbing ---------------------
  const turtle = (x, y, a) => { const p = []; let z = 0, len = 0; const add = () => p.push([x, y, z, len]); add()
    const t = { p, get x() { return x }, get y() { return y }, get s() { return len }, fwd(d, z1 = z) { if (d <= 0) return t; const n = Math.max(2, Math.ceil(d / 9)), z0 = z; for (let i = 1; i <= n; i++) { x += Math.cos(a) * d / n; y += Math.sin(a) * d / n; len += d / n; const k = i / n; z = z0 + (z1 - z0) * k * k * (3 - 2 * k); add() } return t }, turn(r, deg, z1 = z) { const A = deg * Math.PI / 180, L = Math.abs(A) * r, n = Math.max(6, Math.ceil(L / 7)), z0 = z; for (let i = 1; i <= n; i++) { const da = A / n, m = a + da / 2, c = 2 * r * Math.sin(Math.abs(da) / 2); x += Math.cos(m) * c; y += Math.sin(m) * c; a += da; len += L / n; const k = i / n; z = z0 + (z1 - z0) * k * k * (3 - 2 * k); add() } return t } }
    return t }
  const plan = () => {
    const o = EI.O[0], r = o.r * 0.862, ex = o.x, ey = o.y - r * 0.055, R = PIPE * r, by = ey + 1.05 * r, xL = small ? 12 + R : Math.max(24 + R, W * 0.042), xR = W - xL, c = small ? 34 : Math.max(54, R * 2.1), O = ML.hand || ML.O[0], M = {}
    M.R = R; M.e = { x: ex, y: ey, r }; const l = small ? { x: W * 0.60, r: W * 0.25 } : { x: W * 0.735, r: Math.min(H * 0.225, W * 0.165) }
    // on a phone the words stand between the 8 and the loop: everything below them moves down by as much as they need
    let y1 = H * 1.515; YP = COURT; for (const q of J) { q.el.style.left = q.el.style.marginTop = '' } if (small && J[0]) { const n = J[0].el; n.style.left = Math.max(58, xL + R * 1.9 + 16).toFixed(1) + 'px'; const h = n.offsetHeight; n.style.marginTop = (-l.r - R - 22 - h).toFixed(1) + 'px'; l.up = (l.r + R + 22 + h) * 0.88; y1 = H + 40 + h + 22 + R + l.r * 2; YP = Math.max(COURT, (y1 + R * 1.5 + c * 2 + H * 0.08) / H) }
    const yT = H * YP - R * 1.5; l.y = y1 - l.r; M.l1 = l
    const t = turtle(ex, by, Math.PI), k = Math.max(20, ex - xL), zb = R * 1.12, xE = Math.min(xR, l.x + l.r + c)
    t.turn(k, -90, -R * 0.2); t.fwd(y1 - c - t.y, 0).turn(c, -90); t.fwd(l.x - t.x - l.r * 0.25, -zb); M.s1 = t.s; t.fwd(l.x - t.x).turn(l.r, -360, zb); M.s2 = t.s; t.fwd(l.r * 0.25, zb).fwd(xE - c - t.x, 0).turn(c, 90); t.fwd(yT - c - t.y).turn(c, 90); t.fwd(t.x - O.x - c).turn(c, -90); t.fwd(small ? R * 0.6 : H * YP + H * 0.075 - t.y); M.len = t.s; M.p = t.p; M.mouth = t.y
    // at which camera height is each point drawn: about when it comes into view, but never in a hurry
    const when = (q, slow) => { let T = -1e9; return t.p.map((p, i) => { const v = p[1] - H * q; T = i ? Math.max(T + (p[3] - t.p[i - 1][3]) * slow, v) : v; return T }) }; M.t = when(small ? 0.80 : 0.84, 0.055); const a0 = M.t[0], a1 = M.t[M.t.length - 1], want = H * YP - H * 0.05, k0 = H * 0.015; void a1; const sh = k0 - a0; M.t = M.t.map(v => v + sh * Math.max(0, 1 - (v - a0) / (H * 1.0))); const over = M.t[M.t.length - 1] - want; if (over > 0) { const m = M.t.length; M.t = M.t.map((v, i) => v - over * Math.max(0, (i / m - 0.6) / 0.4)) }
    // and the ball inside follows, about the middle of the screen, and has to be at the end in time
    { const b = when(0.52, 0.085), b0 = b[0], b1 = b[b.length - 1], e0 = H * 0.10, e1 = H * YP * 0.995; M.b = b.map(v => e0 + (v - b0) / (b1 - b0) * (e1 - e0)) } path = M
  }
  const reach = (c, t = path.t) => { const M = path; if (c <= t[0]) return 0; let a = 0, b = t.length - 1; if (c >= t[b]) return M.len + 1; while (b - a > 1) { const m = (a + b) >> 1; t[m] < c ? (a = m) : (b = m) } return lerp(M.p[a][3], M.p[b][3], inv(t[a], t[b], c)) }
  const point = s => { const p = path.p, n = p.length - 1; let a = 0, b = n; s = clamp(s, 0, path.len); while (b - a > 1) { const m = (a + b) >> 1; p[m][3] < s ? (a = m) : (b = m) } const f = inv(p[a][3], p[b][3], s), q = [0, 1, 2].map(i => lerp(p[a][i], p[b][i], f)), d = [0, 1, 2].map(i => p[b][i] - p[a][i]), l = Math.hypot(...d) || 1; return { p: q, d: d.map(v => v / l) } }
  // ---- court and net, as before -----------------------------------------------------------
  const net = {
    make() { const s = Math.max(26, W / 44); this.s = s; this.nx = Math.ceil(W / s) + 3; this.ny = Math.ceil(H / s) + 3; this.z = new Float32Array(this.nx * this.ny); this.v = new Float32Array(this.nx * this.ny); this.e = 0 },
    hit(x, y, a) { const { s, nx, ny, v } = this; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const d = Math.hypot((i - 1) * s - x, (j - 1) * s - y) / (s * 5); v[j * nx + i] += a * Math.exp(-d * d) } this.e = 1 },
    step(dt) { const { nx, ny, z, v } = this; let e = 0; const h = dt / 2; for (let k = 0; k < 2; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i, l = z[q - 1] + z[q + 1] + z[q - nx] + z[q + nx] - 4 * z[q]; v[q] += (l * 420 - z[q] * 26 - v[q] * 2.4) * h } for (let q = 0; q < z.length; q++) { z[q] += v[q] * dt; e = Math.max(e, Math.abs(z[q])) } this.e = e },
    draw(c, bx, by) { c.clearRect(0, 0, W, H); const { s, nx, ny, z } = this; c.strokeStyle = 'rgba(244,235,220,.20)'; c.lineWidth = 1.5; const X = (i, j) => { const q = z[j * nx + i]; return (i - 1) * s + ((i - 1) * s - bx) * q * 0.010 }, Y = (i, j) => { const q = z[j * nx + i]; return (j - 1) * s + ((j - 1) * s - by) * q * 0.010 + q }; c.beginPath(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if ((i + j) % 2) continue; const x = X(i, j), y = Y(i, j); if (i < nx - 1 && j < ny - 1) { c.moveTo(x, y); c.lineTo(X(i + 1, j + 1), Y(i + 1, j + 1)) } if (i > 0 && j < ny - 1) { c.moveTo(x, y); c.lineTo(X(i - 1, j + 1), Y(i - 1, j + 1)) } } c.stroke() },
  }
  // On the way back the ball has a clock of its own: it comes back to the wall, waits there until the wave has come home, and then it flies into its letter.
  // And a ball in the air does not hang there because somebody stopped scrolling: it falls into its letter, or flies on to the wall.
  let bt = null, struck = false; const hang = [AT.court - 14.5, AT.court + 42]
  const flight = dt => {
    if (!live || S.reduced || S.still || S.gate || LEAD) return tau
    const go = AT.throw, hit = WALL.hit, [h0, h1] = hang, n = wall ? next() : null, calm = S.calm > 0.12, down = S.way > 0
    if (bt === null || tau < h0 - 40 || tau > hit + 26 || Math.abs(tau - bt) > 150) { bt = tau; el.__hit = struck = !!wall && tau >= hit; el.__fly = false; return bt }
    let to = tau; const air = tau > h0 && tau < h1, thrown = !!wall && tau > go && tau < hit
    if (air) to = calm ? (tau > h0 + 13 ? h1 : h0) : down ? Math.max(tau, Math.min(bt, h1)) : tau > h0 + 13 ? clamp(bt, h0, h1) : Math.min(tau, Math.max(bt, h0))
    if (thrown) to = calm ? (tau > go + 5 ? hit + 0.01 : go) : down ? Math.max(tau, bt) : Math.min(tau, bt)
    if (struck && tau < go + 5 && !down) struck = false; if (struck) to = Math.max(to, hit + 0.01)
    if (!struck && wall && tau < hit && n.__busy) bt = hit - 0.001 // it waits on the wall
    else {
      const sit = q => q >= h1 && q <= go; if (sit(bt)) bt = clamp(to, h1, go) // seated: nothing to see on the way from here to there
      else if (bt > go && to < go) to = Math.max(to, sit(to) ? go : h1)
      const far = Math.abs(to - bt), v = dt * (to < bt && bt > go ? 46 : to < bt ? Math.max(70, far * 9) : bt < AT.court + 5 ? Math.max(46, far * 14) : Math.max(46, (far - 12) * 8)); bt += clamp(to - bt, -v, v)
    }
    if (wall && bt >= hit) struck = true
    el.__hit = struck; el.__fly = !!wall && !struck && bt > go && tau < hit; return bt
  }
  const ballAt = tau => { // in the pipe, out of it, down, seated, thrown
    if (tau < AT.court - 14 || tau > (wall ? WALL.hit + 27 : AT.throw + 30)) return null; const o = ML.O[0], from = ML.hand, y0 = path.mouth - H * YP, f = seg(tau, AT.court, AT.court + 42), t = inv(AT.throw, AT.throw + 28, tau), s = { x: 0, y: 0, r: 0, ax: 0, az: 0, sq: 0, seat: -1, h: 0, big: 0 }, k = seg(tau, AT.court - 12, AT.court + 5, E.out3)
    // a ball that is bigger than the pipe squeezes out of it and pops to full size
    // and then it falls away from us, down into the stand, where somebody is waiting for it
    { const R1 = ML.R * lerp(small ? 0.5 : 0.30, 1, k), g = seg(f, 0.18, 0.86), d = 1 / lerp(1 / R1, 1 / from.r, g * g); s.r = d; s.x = from.x; s.y = lerp(Math.min(y0 - R1 * 0.4, small ? -R1 * 1.2 : 1e9), from.y, f < 0.86 ? (f / 0.86) ** 2 * 1.06 - Math.sin(f / 0.86 * Math.PI) * 0.06 : 1); s.az = f * 5; s.ax = f * -6; s.seat = f >= 0.86 ? 0 : -1; if (s.seat === 0) { s.x = o.x; s.y = o.y; s.r = o.r; s.az = s.ax = 0 } } s.sq -= Math.sin(Math.PI * clamp(k)) * 0.10
    if (t > 0 && wall) { // taken out of the letter, thrown at the wall, and back over our heads. sizes and places follow real perspective: one over the size changes evenly
      const [ix, iy] = strike(W, H, small), w = seg(tau, AT.throw, WALL.go, E.ioS), f = seg(tau, WALL.go, WALL.hit), g = Math.max(bounce, seg(tau, WALL.hit, WALL.hit + 27)), hx = o.x + (o.x - ix) * 0.16 + W * 0.015, hy = o.y + o.r * 0.20, r1 = ML.R * 1.2, r2 = ML.R * (small ? 0.62 : 0.46), far = (ax, ay, ar, bx, by, br, k) => { const p = (1 - k) / ar, q = k / br; return [(ax * p + bx * q) / (p + q), (ay * p + by * q) / (p + q), 1 / (p + q)] }
      s.seat = -1; if (f <= 0) { s.x = lerp(o.x, hx, w); s.y = lerp(o.y, hy, w) - Math.sin(Math.PI * w) * o.r * 0.10; s.r = lerp(o.r, r1, w); s.az = -w * 0.7; s.h = w } else if (g <= 0) { const q = far(hx, hy, r1, ix, iy, r2, f); s.x = q[0]; s.y = q[1] - Math.sin(Math.PI * f) * H * 0.035; s.r = q[2]; s.az = -0.7 + f * 4.2; s.ax = -f * 5; s.h = 1 - f } else { const q = far(ix, iy, r2, ix + W * (small ? 0.16 : 0.09), iy, ML.R * 1.5, g); s.x = q[0]; s.y = iy + H * (-0.34 * g + 1.40 * g * g); s.r = q[2]; s.az = 3.5 - g * 2.6; s.ax = -5 + g * 6; s.h = g * 1.7 }
      { const k = g > 0 ? g / 0.07 : (1 - f) / 0.2; s.big = 0.13 * Math.exp(-k * k) } } else
    if (t > 0) { const w = seg(t, 0, 0.26, E.ioS), g = seg(t, 0.22, 1); s.seat = -1; s.sq = w * (1 - seg(t, 0.2, 0.34)) * 0.20; s.x = o.x - w * o.r * 0.22 * (1 - g) + g * (W * 1.16 - o.x); s.y = o.y + w * o.r * 0.10 * (1 - g) - g * H * 1.30 + g * g * H * 0.62; s.r = o.r * lerp(1, 0.52, E.out3(g)); s.az = g * 7; s.ax = g * 3 }
    return s }
  const letters = (q, push, a0, dt) => q.L.forEach((l, j) => {
    let tx = 0, ty = 0, tr = 0; if (push) { const dx = l.hx + l.x * 0.35 - push.x, dy = l.hy + l.y * 0.35 - push.y, nx = Math.abs(dx) - l.w * 0.42, ny = Math.abs(dy) - l.h * 0.40, over = push.r - Math.hypot(Math.max(nx, 0), Math.max(ny, 0)); if (over > 0) { const m = Math.hypot(dx, dy) || 1, amt = Math.min(over, H * 1.2); tx = dx / m * amt; ty = dy / m * amt; tr = clamp(dx / (l.w + 1), -1, 1) * Math.min(amt / 9, 38) } }
    if (S.reduced || !live && !hot) { l.x = tx; l.y = ty; l.r = tr } else { l.vx += ((tx - l.x) * 230 - l.vx * 17) * dt; l.vy += ((ty - l.y) * 230 - l.vy * 17) * dt; l.vr += ((tr - l.r) * 230 - l.vr * 13) * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt }
    const a = a0(j), y = l.y + (1 - a) * (H - l.hy + l.h * 0.75), r = l.r + (1 - a) * (j % 2 ? 14 : -11); l.el.style.transform = `translate3d(${l.x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(2)}deg)` })
  const shock = (q, x, a) => q.L.forEach(l => { const d = Math.abs(l.hx - x) / (l.w + 1), k = a * Math.exp(-d * 0.55), s = l.hx < x ? -1 : 1; l.vy -= k * 620; l.vr += s * k * 210; l.vx += s * k * 120 })
  for (const q of [EI, ML]) q.L.forEach(l => l.el.addEventListener('pointerenter', () => { hot = true; l.vy -= 420; l.vr += (Math.random() - 0.5) * 260 }))
  for (const n of [ballEl]) n.addEventListener('pointerdown', e => { hot = true; kick.v = Math.max(kick.v, 0) + H * 1.9; kick.s = (kick.s || 0) + 5; e.preventDefault() })
  // ---- drawing solids ----------------------------------------------------------------------------
  const mesh = m => { const v = gl.createVertexArray(), p = P[1]; gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); for (const [n, z, o] of [['a', 3, 0], ['n', 3, 12], ['s', 1, 24]]) { const l = p.a(n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 28, o) } } if (m.g) { const l = p.a('g'), q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, m.g, gl.STATIC_DRAW); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0) } } const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: m.i.length } }
  const put = (m, ink, M, o = {}) => { const p = P[1], u = p.u; gl.bindVertexArray(m.v); gl.uniformMatrix4fv(u.uM, false, M); gl.uniform3f(u.uA, ...ink[0]); gl.uniform3f(u.uH, ...ink[1]); gl.uniform3f(u.uD, ...ink[2]); gl.uniform4f(u.uG, o.grow === undefined ? 1e9 : o.grow, o.pulse || 0, o.ps || 0, o.pl || 1); gl.uniform3f(u.uB, ...(o.ball || [-1e6, 1, 0])); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0) }
  const build = () => {
    if (!geo.ring) { geo.cap = mesh(lathe(Array.from({ length: 13 }, (_, i) => [Math.sin(i / 12 * Math.PI), Math.cos(i / 12 * Math.PI)]), 28)); geo.ring = mesh(lathe([[0.96, -0.42], [1.22, -0.42], [1.30, -0.36], [1.32, -0.26], [1.32, 0.26], [1.30, 0.36], [1.22, 0.42], [0.96, 0.42]], 36)); geo.mouth = mesh(lathe([[0.96, -0.1], [1.28, -0.1], [1.40, 0.0], [1.42, 0.12], [1.42, 0.62], [1.38, 0.72], [1.28, 0.76], [1.12, 0.74], [1.02, 0.66], [0.98, 0.2]], 40)) }
    if (geo.pipe && gl.isVertexArray(geo.pipe.v)) gl.deleteVertexArray(geo.pipe.v); geo.pipe = mesh(tube(path.p, path.R, 20, true))
    if (!dvao) { dvao = gl.createVertexArray(); dbuf = gl.createBuffer(); gl.bindVertexArray(dvao); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); const l = P[0].a('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null) }
    const f = new Float32Array(dots.length * 4); let r = 11; dots.forEach((p, i) => { r = (r * 16807) % 2147483647; f.set([p[0], p[1], i / dots.length, r / 2147483647], i * 4) }); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); nDots = dots.length; dirty = false
  }
  // the letters of CODE are found, not placed
  const GL = 'ABCDEFGHKLNOPQRSTUVXYZ0123456789'.split(''); const crack = (q, p) => { q.k = p < 0.02 ? 0 : Math.min(1, (q.k || 0) + S.dt / 1.3); p = Math.max(p, q.k); const L = q.L.slice(-4); // whoever stops scrolling half way still gets to read it
    L.forEach((l, k) => { if (!l.__c) { l.__c = l.textContent; l.addEventListener('pointerenter', () => { l.__s = 1 }) } let c = l.__c; const d = 0.40 + k * 0.13; if (l.__s > 0) { l.__s -= S.dt * 2.2; if (l.__s > 0) c = GL[Math.floor(S.t * 22 + k * 7) % GL.length] } else if (!S.reduced && p < d) c = GL[Math.floor(p * 70 + k * 11) % GL.length]; if (c !== l.__n) { if (!l.__w) { if (l.textContent !== l.__c) l.textContent = l.__c; l.__w = l.offsetWidth; l.style.width = l.__w + 'px'; l.style.textAlign = 'center' } l.__n = c; l.textContent = c } }) }
  const show = (n, v) => { if (n.__v !== v) { n.__v = v; n.style.visibility = v ? 'visible' : 'hidden' } }
  const text = (T, p, out = 0) => T.forEach((n, k) => { const st = 0.38 * k / T.length, a = seg(p, st, 0.62 + st, E.out4); n.style.transform = `translate3d(0,${((1 - a) * 110 - out * 40).toFixed(1)}%,0)`; n.style.opacity = clamp(a * 3) * (1 - out) })
  const REST = [70, 0, 339]
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(), z = r.width / W || 1; at.x = (e.clientX - r.left) / z; at.y = (e.clientY - r.top) / z })
  stops.forEach((b, i) => b.addEventListener('click', () => { goTo(it.top + ((i ? REST[2] : REST[0]) - LEAD) * S.vh / 100, { duration: 1.7 }) }))
  const camAt = t => { const a = AT.go, b = AT.court - 6, full = YP * H, x = clamp((t - a) / (b - a)), r = 0.09; const v = x < r ? x * x / (2 * r) : x > 1 - r ? (1 - r) - (1 - x) ** 2 / (2 * r) : x - r / 2; return v / (1 - r) * full }

  const draw = () => {
    if (!path) return; const dt = S.dt; cam = camAt(tau); const bT = flight(dt); if (wall) bounce = bT >= WALL.hit ? Math.min(1, bounce + dt / 0.95) : bT < WALL.go + 1 ? 0 : Math.max(0, bounce - dt / 0.35)
    // (gravity does not wait for the scroll wheel)
    const e8 = path.e, s = shoot(ballAt(bT), bT, dt), pulseOn = S.reduced ? 0 : 1
    // ---- words
    const te = tE(tau), tm = tM(tau), lit = Math.round(seg(te, -22, 48, E.io2) * 6500) / 6500, up = -cam; now = te
    show(EI.el, cam < H * 1.05); if (EI.el.__v) { EI.el.style.transform = `translate3d(0,${up.toFixed(2)}px,0)`; letters(EI, null, j => live ? seg(te, -46 + j * 1.5, -12 + j * 1.5, t => E.back(t, 1.1)) : 1, dt); if (small) { const a = live ? seg(te, -40, 14) : 1; text(HEAD, a); text(NUMS, a, E.in2(seg(two, 0, 0.5))); text(KIND, two <= 0.30 ? 0 : seg(two, 0.30, 1)) } else text(EI.T, live ? seg(te, -40, 14) : 1); if (lit !== counted) { counted = lit; const f = (n, x) => { const e = $(n, EI.el); if (e) e.textContent = x }; f('[data-users]', Math.round(lit * 6500).toLocaleString('en-US') + (lit >= 1 ? '+' : '')) } }
    J.forEach((q, i) => { const c = path.l1, y = c.y - cam, w = y - (c.up || 0), on = y > -H * 0.55 && w < H * 1.45; show(q.el, on); if (!on) return; q.el.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`; const p = live ? q.ck(seg(w, H * 0.98, H * 0.56)) : 1; text(q.T, p); q.L.forEach((l, k) => { const a = seg(p, 0.04 + k * 0.022, 0.52 + k * 0.022, t => E.back(t, 1.4)); l.style.transform = `translate3d(0,${((1 - a) * 115).toFixed(1)}%,0) rotate(${((1 - a) * (k % 2 ? 12 : -10)).toFixed(1)}deg)` }); crack(q, live ? seg(w, H * 0.86, H * 0.40) : 1) })
    const py = el.__py = YP * H - cam; show(panel, py < H); if (panel.__v) panel.style.transform = `translate3d(0,${py.toFixed(2)}px,0)`
    show(ML.el, py < H * 0.9 && tau < (wall ? WALL.end : AT.throw + 34)); if (ML.el.__v) { ML.el.style.transform = `translate3d(0,${py.toFixed(2)}px,0)`; letters(ML, null, j => live ? seg(tm, AT.court - 42 + j * 1.5, AT.court - 14 + j * 1.5, t => E.back(t, 1.1)) : 1, dt); text(ML.T, live ? seg(tm, AT.court - 4, AT.court + 34) : 1, live ? seg(bT, AT.throw + (wall ? 0 : 2), AT.throw + (wall ? 15 : 16), E.in2) : 0) }
    // ---- the ball
    if (kick.y > 0 || kick.v !== 0) { kick.v -= H * 6.2 * dt; kick.y += kick.v * dt; if (kick.y <= 0) { const v = -kick.v; kick.y = 0; if (v > H * 0.35 && s) { const a = clamp(v / (H * 2.4)); shock(ML, s.x, a); (back || net).hit(s.x, s.y, 520 * a); kick.v = v * 0.52; s.sq += 0.1 } else kick.v = 0 } } kick.a = damp(kick.a || 0, kick.s || 0, 4, dt)
    if (prev !== null && live) { const hit = a => (prev < a) !== (bT < a); if (hit(AT.court + 36)) (back || net).hit(ML.hand.x, ML.hand.y, 340); if (hit(AT.throw + (wall ? 3 : 7))) { shock(ML, ML.O[0].x, wall ? 0.5 : 0.8); (back || net).hit(ML.O[0].x, ML.O[0].y, -420) } if (wall && hit(WALL.hit)) { const [ix, iy] = strike(W, H, small); shock(ML, ix, 0.9); (back || net).hit(ix, iy, 900) } } prev = bT
    if (wall) { const to = (bT >= AT.throw || el.__fly || el.__hit) && s ? $('[data-guest]', next()) || home : home; if (guest !== to) { guest = to; if (ballEl.parentNode !== to) { if (shade) to.append(shade); to.append(ballEl) } } if (shade) { const v = !!s && s.h > 0.01 && s.h < 1.6; show(shade, v); if (v) { const a = s.r * (1.02 + s.h * 0.16), d = s.h * (small ? 1.2 : 1); shade.style.opacity = (0.62 * Math.max(0, 1 - s.h * 0.62)).toFixed(3); shade.style.transform = `translate3d(${(s.x + d * ML.O[0].r * 0.34 - 160).toFixed(1)}px,${(s.y + d * ML.O[0].r * 0.46 - 160).toFixed(1)}px,0) scale(${(a / 118).toFixed(4)})` } } }
    show(ballEl, !!s && s.r > 2); if (s) { const sq = clamp(s.sq, -0.12, 0.3); B.draw({ skin: 0, c: ['#F4EBDC', '#FFFFFF', '#6E1028', '#CDB99C'], ax: s.ax + kick.a, ay: 0, az: s.az, flat: 0, to: '#6E1028', clk: [0, 0, 0], hole: 0, holeCol: '#6E1028', px: 1 / Math.max(40, s.r * S.cap(2)) }); ballEl.style.transform = `translate3d(${(s.x - 160).toFixed(2)}px,${(s.y + (guest && guest !== home ? 0 : py) - kick.y - 160 + sq * s.r).toFixed(2)}px,0) scale(${(s.r / 160 * (1 + sq + s.big)).toFixed(4)},${(s.r / 160 * (1 - sq + s.big)).toFixed(4)})` }
    if (ML.el.__v) net2.draw(dt, tm)
    if (panel.__v && back) crowd(dt, bT, s, py)
    if (panel.__v && ctx && (net.e > 0.02 || !once)) { if (!S.reduced) net.step(Math.min(dt, 0.02)); net.draw(ctx, ML.O[0].x, ML.O[0].y); once = true }
    // ---- pipe, dots, things
    const want = live ? reach(cam) : path.len + 1; head = S.reduced || !live ? want : damp(head, want, 9, dt); solids(lit, dt, pulseOn)
    if (tl) tl.style.opacity = live ? seg(tau, -8, 8) * (1 - seg(tau, AT.throw, AT.throw + 14)) : 1
  }
  // the goal: the stems of the two L are the posts, the foot of the first one is the ground. a bar across the top and a net behind
  const net2 = {
    k: 0, v: 0, on: 0, last: '',
    size() { // where the stem of an L begins and ends, read from the letter itself
      const [a, b] = ML.L.slice(-2), c = document.createElement('canvas'), n = 200, g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n * 1.4; g.font = n + 'px Tanker, Impact, sans-serif'; g.fillText('L', 20, n); const up = n - Math.round(n * capRatio() * 0.6), d = g.getImageData(0, up, c.width, 1).data; let i = 0, j = c.width - 1; while (i < j && d[i * 4 + 3] < 128) i++; while (j > i && d[j * 4 + 3] < 128) j--
      const px = d[i * 4 + 3] < 128 ? [0.03, 0.2] : [(i - 20) / n, (j + 1 - 20) / n], low = g.getImageData(Math.round((j + 6)), 0, 1, c.height).data; let foot = 0; for (let y = 0; y < c.height; y++) if (low[y * 4 + 3] > 128) foot++; foot = foot / n || 0.13
      const fs = ML.fs, cap = fs * capRatio(), base = a.hy + cap / 2, x0 = a.hx - a.w / 2 + px[1] * fs, x1 = b.hx - b.w / 2 + px[0] * fs; Object.assign(this, { x0, x1, s0: x0 - (px[1] - px[0]) * fs, s1: x1 + (px[1] - px[0]) * fs, top: base - cap, floor: base - foot * fs, bar: fs * 0.062, last: '' })
      const r = Math.min((x1 - x0) * 0.40, (this.floor - this.top) * 0.30); ML.O = [{ x: x1 - r * 1.12, y: this.floor - r, r }] },
    hit(v) { this.v += v },
    draw(dt, tm) {
      const { x0, x1, top, floor, bar } = this, [a, b] = ML.L.slice(-2), to = live && !S.reduced ? seg(tm, AT.court - 2, AT.court + 24) : 1; this.on = to; const h = Math.min(dt, 0.03); this.v += (-this.k * 260 - this.v * 5.5) * h; this.k += this.v * h; if (S.reduced) this.k = this.v = 0
      const key = [to.toFixed(3), this.k.toFixed(3), a.x.toFixed(1), a.y.toFixed(1), b.x.toFixed(1), b.y.toFixed(1)].join(); if (key === this.last) return; this.last = key
      const w = x1 - x0, t = top + bar, H0 = floor - t, k = this.k, P = (u, v) => { const l = 1 - u; const q = Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.92 + 0.12); return [x0 + u * w + a.x * l + b.x * u + q * k * w * 0.30, t + v * H0 + a.y * l + b.y * u + q * k * H0 * 0.10 + Math.sin(u * Math.PI) * H0 * 0.02 * (1 - v)] }
      const nx = 6, ny = Math.max(6, Math.round(nx * H0 / w)), dn = E.out3(seg(to, 0.4, 1)); let d = ''; const line = (f, n) => { for (let i = 0; i <= n; i++) { const p = f(i / n); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) } }
      if (dn > 0.01) { for (let i = 1; i < nx; i++) line(q => P(i / nx, q * dn), 10); for (let j = 1; j < ny; j++) if (j / ny <= dn) line(q => P(q, j / ny), 8) }
      const [net, red, white] = goal.children, W1 = this.s1 - this.s0, e = E.out3(seg(to, 0, 0.55)), xa = this.s0 + a.x, ya = top + bar / 2 + a.y, xb = xa + (this.s1 + b.x - xa) * e, yb = lerp(ya, top + bar / 2 + b.y, e); net.setAttribute('d', d); const L = `M${xa.toFixed(1)} ${ya.toFixed(1)}L${xb.toFixed(1)} ${yb.toFixed(1)}`, on = e > 0.01; red.setAttribute('d', on ? L : ''); white.setAttribute('d', on ? L : '')
      net.setAttribute('stroke', 'rgba(244,235,220,.62)'); net.setAttribute('stroke-width', Math.max(1, ML.fs * 0.0065).toFixed(2)); red.setAttribute('stroke', '#1D3BFF'); white.setAttribute('stroke', '#F4EBDC'); for (const q of [red, white]) q.setAttribute('stroke-width', bar.toFixed(2)); const st = W1 / 9; white.setAttribute('stroke-dasharray', `0 ${st.toFixed(2)} ${st.toFixed(2)} 0`)
    },
  }
  // the shot. the ball waits with the man in the picture; when he throws, it comes out of the crowd at us, swings across the word and ends in the goal.
  // when he runs again, it goes back to him first. held: he has it, out: it flies, in: it lies in the goal, back: on its way to him
  const shot = { m: 'held', p: 0, k: 0, x: 0, y: 0, r: 0, seen: false, n: 0 }
  const shoot = (s, bT, dt) => {
    const calm = S.reduced || !live, set = (m, p = 0) => { shot.m = m; shot.p = p }, inside = bT >= AT.court + 36 && bT <= AT.throw; if (calm || !back) return s
    if (bT < AT.court + 36) { if (shot.m !== 'held') { if (shot.seen) shot.k = 1; set('held') } }
    else if (bT > AT.throw) { if (shot.m !== 'in') { shot.k = 1; if (!shot.seen) shot.r = 0; set('in') } }
    else if (s) {
      const c = back.show === 0 ? back.clock : -1, o = ML.O[0], h = ML.shot, H0 = ML.hand; let hide = false
      if (shot.m === 'held' && c >= RELEASE && c < RELEASE + 0.6) { set('out'); shot.n = 0 } else if (shot.m === 'in' && c > 0 && c < 0.4) set('back')
      if (shot.m === 'held') hide = true
      if (shot.m === 'out') {
        shot.p = Math.min(1, shot.p + dt / 1.05); const p = shot.p, q = p < 0.8 ? p * 1.06 : lerp(0.848, 1, E.out3((p - 0.8) / 0.2)), i = 1 - q, w = ML.L[0].hy, cx = small ? W * 0.10 : W * 0.24, cy = w + ML.fs * 0.30, gx = o.x, gy = o.y - (o.y - net2.top) * 0.34 * Math.sin(Math.PI * clamp(q * 1.0)); s.x = i * i * h.x + 2 * i * q * cx + q * q * gx; s.y = i * i * h.y + 2 * i * q * cy + q * q * gy; const big = ML.R * (small ? 1.25 : 1.10), up = Math.sin(Math.PI * Math.pow(q, 0.85)); s.r = lerp(h.r, o.r, q) + (big - o.r * 0.5) * up * up; s.az = q * 9; s.ax = -q * 7
        const wd = ML.L; while (shot.n < wd.length && q > 0.42 && s.x > wd[shot.n].hx) { const l = wd[shot.n++]; l.vy += 240; l.vr += 70 * (shot.n % 2 ? 1 : -1) } if (q <= 0.42) shot.n = wd.findIndex(l => l.hx > s.x)
        if (shot.p >= 1) { set('in'); net2.hit(9); shock(ML, o.x, 0.55); back.ring(o.x, net2.top, 1.25, { c: 3 }); back.ring(o.x, net2.top, 1.0, { c: 1, v: Math.hypot(W, H) * 0.40 }); back.flash(8); kick.v = H * 0.42 }
      } else if (shot.m === 'back') {
        shot.p = Math.min(1, shot.p + dt / 0.85); const q = E.io2(shot.p); s.x = lerp(o.x, H0.x, q); s.y = lerp(o.y, H0.y, q) - Math.sin(Math.PI * q) * H * 0.20; s.r = lerp(o.r, H0.r, q); s.az = -q * 8; if (shot.p >= 1) { set('held'); hide = true; back.ring(H0.x, H0.y, 0.35, { c: 3 }) }
      }
      if (hide) s = null
    }
    if (shot.k > 0) { shot.k = Math.max(0, shot.k - dt / 0.35); const k = shot.k * shot.k * (3 - 2 * shot.k); if (s) { s.x = lerp(s.x, shot.r ? shot.x : s.x, k); s.y = lerp(s.y, shot.r ? shot.y : s.y, k); s.r = lerp(s.r, shot.r, k) } } else if (s) { shot.x = s.x; shot.y = s.y; shot.r = s.r }
    void inside; shot.seen = !!s; return s
  }
  // the people on the stand: we come from close by, the ball falls, they lift their cards, and then they tell the three things on the right
  const crowd = (dt, bT, s, py) => {
    const calm = S.reduced || !live, seated = calm || bT >= AT.court + 41 && bT <= AT.throw, z0 = small ? 2.5 : 2.9; const want = calm || bT > AT.court + 14 ? 1 : 0; bk.up = calm || S.still ? want : clamp(bk.up + (want ? dt / 1.15 : -dt / 0.7)); const zq = calm ? 1 : lerp(z0, 1, seg(bT, AT.court - 13, AT.court + 34, E.io3)); bk.zoom = calm || S.still ? zq : damp(bk.zoom, zq, 9, dt)
    if (seated && bk.up > 0.97) { if (bk.hov >= 0 && bk.hov !== bk.show) { bk.show = bk.hov; bk.rest = 0.25; back.play(-1) } if (bk.rest > 0) { bk.rest -= dt; if (bk.rest <= 0) back.play(bk.show) } else if (back.show < 0) back.play(bk.show) } else { back.play(-1); bk.rest = 0.15 }
    const on = seated ? bk.show : -1; if (on !== bk.on) { bk.on = on; notes.forEach((n, i) => { n.classList.toggle('now', i === on); n.classList.toggle('later', on >= 0 && i !== on) }) }
    const o = ML.hand, bx = s ? s.x : o.x, by = s ? s.y : o.y; bk.li = damp(bk.li, s && bT < AT.throw + 20 ? 1 : 0, 5, dt); bk.lx = s ? damp(bk.lx || bx, bx, 14, dt) : bk.lx; bk.ly = s ? damp(bk.ly || by, by, 14, dt) : bk.ly
    const done = back.tick(Math.min(dt, 0.05), { up: bk.up, zoom: bk.zoom, at: [ML.hand.x, 0], top: py, beam: 1, dim: calm ? 1 : seg(bT, AT.court - 4, AT.court + 20) * (1 - seg(bT, AT.throw + 2, AT.throw + 16)), lit: [bk.lx, bk.ly, ML.R * (small ? 3.4 : 2.7), bk.li * 0.75], touch: [S.coarse ? -1e4 : at.x, at.y - py, S.coarse || S.t - S.moved > 5 ? 0 : small ? 44 : clamp(W * 0.040, 44, 78)] }); if (done && !S.reduced) { back.play(-1); bk.show = bk.hov >= 0 ? bk.hov : (bk.show + 1) % 3; bk.rest = 1.1 }
  }
  if (back) stage.addEventListener('click', e => { const y = at.y - (el.__py || 0); if (y > 0 && panel.__v && !e.target.closest('a,button,[data-ball]')) { back.ring(at.x, y, 1.15, { c: 1 }); back.flash(4) } })
  // people keep joining: three at a time, each with a little pause in between
  const J3 = new Float32Array(9), JT = [0.3, 0.9, 1.6]; let jr = 7; const rnd = () => (jr = (jr * 16807) % 2147483647) / 2147483647
  const joins = () => { for (let i = 0; i < 3; i++) { let q = (S.t - JT[i]) / 1.5; if (q > 1 || !J3[i * 3]) { if (q > 1) { JT[i] = S.t + rnd() * 1.4; q = 0 } const [X, Y, c, r, a, b] = dots.block, m = Math.floor(3 + rnd() * (r - 6)); J3[i * 3] = X + (3 + Math.floor(rnd() * (c - 6)) + (m % 2) * 0.5) * a; J3[i * 3 + 1] = Y + m * b } J3[i * 3 + 2] = clamp(q) } return J3 }
  const solids = (lit, dt, pulseOn) => {
    if (sc.dead) { if (!el.__nogl) { el.__nogl = true; el.classList.add('nogl'); const o8 = $('.o8', el); if (o8) o8.textContent = '8'; remeasure() } return } if (!sc.poll() || !gl) return; if (dirty) build()
    const d = cv.width / W, t = S.reduced ? 1 : S.t, M = path; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE)
    if (cam < H * 1.6) { const p = P[0]; gl.useProgram(p.p); gl.bindVertexArray(dvao); gl.uniform4f(p.u.uF, W, H, d, S.reduced ? 6.3 : t); gl.uniform4f(p.u.uK, live && !S.reduced ? seg(now, -34, 26) : 1, lit, dots.r, live && !S.reduced ? seg(tau, -70, -30) * (1 - seg(cam, H * 1.0, H * 1.5)) : 1); gl.uniform4f(p.u.uP, S.coarse ? -999 : at.x, at.y + cam, S.t - S.moved < 6 ? 1 : 0.25, 46); gl.uniform1f(p.u.uCam, cam); gl.uniform3f(p.u.uS, small ? E.io2(seg(two, 0.08, 0.95)) : 0, floor - 3, 3); gl.uniform1f(p.u.uTop, bare ? H * 0.55 : 0); gl.drawArrays(gl.POINTS, 0, nDots)
      if (lit >= 1 && !S.reduced && live && !two) { const j = P[P.length - 1]; gl.useProgram(j.p); gl.bindVertexArray(null); gl.uniform4f(j.u.uF, W, H, d, 0); gl.uniform2f(j.u.uR, dots.r, cam); gl.uniform3fv(j.u.uJ, joins()); gl.drawArrays(gl.POINTS, 0, 3) } }
    // solids, front to back sorted by the depth buffer
    const p = P[1]; gl.useProgram(p.p); gl.uniform4f(p.u.uF, W, H, 2600, 0); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND)
    const run = M.len + H * 0.8, pl = pulseOn ? (t * H * 0.95) % run : -1e5, C = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -cam, 0, 1], see = y => y - cam > -H * 0.5 && y - cam < H * 1.5
    if (head > 1) { const b0 = reach(cam, M.b), bs = head < M.len ? Math.min(b0, head - M.R * 3.6) : b0, bk = E.ioS(seg(cam, H * 0.10, H * 0.24)) * (1 - seg(bs, M.len - M.R, M.len + 1)), ball = [Math.min(bs, M.len + M.R), M.R * 1.9, M.R * 0.98 * bk]; put(geo.pipe, INK.blue, C, { ball, grow: head, pulse: pl, ps: 0.9, pl: M.R * 5 }); if (head < M.len) { const q = point(head); put(geo.cap, INK.blue, [...[1, 0, 0].map(v => v * M.R), 0, ...[0, 1, 0].map(v => v * M.R), 0, ...[0, 0, 1].map(v => v * M.R), 0, q.p[0], q.p[1] - cam, q.p[2], 1], { pulse: head - pl, ps: 0.9, pl: M.R * 5 }) }
      const along = (s0, m, ink, k = 1) => { if (s0 > head) return; const q = point(s0); if (!see(q.p[1])) return; const Y = q.d, X = Math.abs(Y[2]) > 0.9 ? [1, 0, 0] : [Y[1], -Y[0], 0], lx = Math.hypot(...X), x = X.map(v => v / lx), z = [x[1] * Y[2] - x[2] * Y[1], x[2] * Y[0] - x[0] * Y[2], x[0] * Y[1] - x[1] * Y[0]], a = k * M.R * E.back(seg(head, s0, s0 + H * 0.10), 1.8); put(m, ink, [...x.map(v => v * a), 0, ...Y.map(v => v * a), 0, ...z.map(v => v * a), 0, q.p[0], q.p[1] - cam, q.p[2], 1]) }
      along(M.R * 3.4, geo.ring, INK.cream); along(M.s1 - M.R * 1.2, geo.ring, INK.cream); along(M.s2 + M.l1.r * 0.25 + M.R * 1.2, geo.ring, INK.cream); if (!small) along(M.len - M.R * 0.7, geo.mouth, INK.cream) }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND)
    // the 8 itself
    if (cam < H * 1.1) { const g = live && !S.reduced ? seg(now, -58, 0, E.io2) : 1; oct.draw({ x: M.e.x, y: M.e.y - cam, r: M.e.r, turn: -Math.PI / 2, grow: g, z: 0, inside: 0, s1: 0.94, s2: 1.05, pulse: 1, tx: 0, ty: 0 }, W, H, d, t) }
    gl.bindVertexArray(null)
  }
  // passed in one jump while the ball was on the wall: take it home, or it stays there over everything that comes next
  const clear = () => { if (!wall || !guest || guest === home) return; guest = home; for (const n of [shade, ballEl]) if (n) { home.append(n); show(n, false) } bt = null }
  fontsReady.then(() => { it.ready = true })
  return {
    size, fine: true, board: 0, at: n => (S.reduced ? (n ? (small ? 1.2 : 1) : 0) : ((n ? REST[2] + held : REST[0]) - LEAD) / 100) * S.vh, tone: () => 'light', plate: () => (cam > H * (YP - 0.05) ? '#6E1028' : ''), paper: () => (cam > H * (YP - 0.05) ? HALL : DEEP), flow: () => live && !S.reduced && tau > AT.go + 3 && tau < AT.court - 8, near: n => { if (n) { B.warm(); sc.warm(); back && back.sc.warm() } else { B.sleep(); sc.sleep(); back && back.sc.sleep() } }, anchor: () => (S.reduced || LEAD ? 0 : S.vh * 0.62),
    tick(q) {
      if (bare) { const b = live && !S.reduced && q.rel < -1 ? 'transparent' : '#0B1437'; if (b !== el.__bg) { el.__bg = b; el.style.background = b } } // the opening above turns navy by itself, so nothing slides over it
      if (!q.vis) return clear(); const r = stage.getBoundingClientRect(); S.ox = r.left; S.oy = r.top; if (S.reduced && live) { tau = q.rel < S.vh * (small ? 0.85 : 0.5) ? REST[0] : REST[2]; two = small && q.rel > S.vh * 0.35 ? 1 : 0; draw(); return }
      if (LEAD && !t0 && S.fonts && (sc.ok || sc.dead || S.gate)) t0 = S.t || 1e-6
      tau = live ? q.rel / S.vh * 100 + LEAD - (!LEAD || S.still ? 0 : 130 * (t0 ? (1 - E.ioS(clamp((S.t - t0) / (+el.dataset.enter || 2.6)))) : 1)) : [REST[0], AT.go + ((path ? path.l1.y : H * 1.3) / H - 0.47) * 100, REST[2]][pre]; if (held) { const x = clamp(tau - SWAP[0], 0, held); tau -= x; two = seg(tS(x), 0, 20) } else if (live || !small) two = 0; if (live && tau > END + 100) return clear(); if (live) tau = clamp(tau, -100, END)
      if (wall && tau > WALL.hit + 27 && next().__full) { if (!el.__under) { el.__under = true; for (const n of [ballEl, shade]) n && show(n, false) } prev = tau; return } el.__under = false // the wall is closed, nothing of this can be seen
      const over = live && flag(el, 'over') && q.rel < 0; if (over !== el.__over) { el.__over = over; el.style.opacity = over ? 0.999 : 1 }
      draw()
    },
  }
})
