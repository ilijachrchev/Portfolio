import { S, $, $$, clamp, E, seg, scene, fontsReady, whenOpen, vhs, clock, job, canGL } from './core.js'
import { band, SKY } from './band.js'

// The first screen of the page: the stage, the graphics, the small texts that come up, and the moment it takes the loading page over.
export const SCREEN = 'in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }'

// ---- pictures and small helpers for the graphics
export const raw = async u => createImageBitmap(await (await fetch(u)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
export const pre = async u => createImageBitmap(await (await fetch(u)).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })
const phone = S.coarse && Math.min(screen.width, screen.height) < 700; export const less = f => u => f(phone ? u.replace('.webp', '_s.webp') : u) // phones get smaller pictures, so there is less to wait for
export const all = (el, o) => Promise.all(Object.entries(o).map(async ([k, f]) => [k, await f(el.dataset[k])])).then(Object.fromEntries)
const settle = (gl, T) => { gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR) }
export const up = (gl, b, sharp) => { // a picture in colour
  const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(T, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); settle(gl, T)
  if (sharp) { const an = gl.getExtension('EXT_texture_filter_anisotropic'); an && gl.texParameterf(T, an.TEXTURE_MAX_ANISOTROPY_EXT, sharp) } return t }
export const one = (gl, b) => { const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(T, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); settle(gl, T); return t } // a picture of one number per point
export const square = gl => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); return pr => { gl.bindBuffer(gl.ARRAY_BUFFER, b); const l = pr.a('c'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) } }
export const over = gl => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }
export const NOI = `const vec3 navy = vec3(.0431,.0784,.2157);
float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x), mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x), f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.17; }
`
// a square somewhere on the page: uV page size, uB left, top, width, height. x: where on the page, q: where in the square
export const BOXV = `in vec2 c; uniform vec4 uV, uB; out vec2 x; out vec2 q; void main(){ q = c; x = uB.xy + c*uB.zw; gl_Position = vec4(x.x/uV.x*2.-1., 1.-x.y/uV.y*2., 0., 1.); }`

// o: { srcs, load() -> pictures, *make(scene, pictures, state), *size(state), draw(state), secs, screens }
// make and size are written in steps. behind the loading screen they run through at once. later, when a phone gives the graphics card back and one scrolls up
// again, they are done bit by bit long before anybody sees the wall, so the page never stops
export function opening(el, it, o) {
  const cv = $('[data-hero-canvas]', el), img = $('[data-hero-img]', el), stage = $('[data-stage]', el), copy = $$('[data-rise]', el), alone = () => !$('[data-loader-slot]')
  let plain = S.reduced || !canGL() // no motion wanted: one screen, and the page scrolls on like any other. no graphics on this computer: the picture stands still and 8x comes over it
  if (it.live) el.style.height = vhs(S.reduced ? 100 : plain ? 200 : o.screens)
  const q = { W: 0, H: 0, k: 1, kd: 0, ent: 1, I: null, small: false, px: 0, py: 0, over: false, el, cv, idle: 9, cov: 0 }
  let pics = null, quad = null, first = true, t0 = -1, flat = false, began = false, came = false, turn = 0
  const run = g => { while (!g.next().done); }
  const sc = scene(cv, { alpha: false, antialias: true, depth: true }, o.srcs, s => {
    const n = ++turn, build = function* () {
      s.drawn = false; const { gl } = s.G; quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); q.gl = gl; q.P = s.P
      for (const g = o.make(s, pics, q); !g.next().done;) { yield; if (n !== turn || gl.isContextLost()) return }
      q.W = 0; if (room()) for (const g = o.size(q); !g.next().done;) { yield; if (n !== turn || gl.isContextLost()) return } q.made = true
    }
    S.loading && !S.started ? job(build(), 'wall', true) : !S.started || it.vis ? run(build()) : job(build(), 'wall') // behind the loading screen one picture after the other, and before everything else, so the graphics card has time for him too
  }, () => { turn++; q.made = false; it.ready = false; first = true })
  sc.onover = () => { img && (img.style.visibility = 'hidden') }
  q.quad = p => { const { gl } = q, l = p.a('a'); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  q.tex = (p, u, t, i) => { if (p.u[u] === undefined) return; const { gl } = q; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[u], i) }
  const room = () => { // true when the pictures have to be made again
    const W = stage.offsetWidth, H = stage.offsetHeight, kd = S.cap(W < 821 ? 2 : 1.5), k = kd * S.quality, w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)); if (w < 3) return false
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } q.k = k; if (q.W === W && q.H === H && q.kd === kd) return false // a slow moment changes only how fine it is drawn, never the pictures behind it
    q.W = W; q.H = H; q.kd = kd; q.small = W < 821 && W / H < 1.2 || W < 1101 && W / H < 0.9; return true
  }
  const size = () => { if (q.made && room()) run(o.size(q)) }
  const build = async () => { await fontsReady; try { pics = await o.load(el) } catch (e) { it.ready = true; return } if (it.near !== false) sc.warm(); if (sc.dead) { it.ready = true; img && (img.src = img.dataset.src, img.style.visibility = 'visible') } }
  // the pointer, in page pixels from the top left of the stage
  const at = e => { const r = stage.getBoundingClientRect(), z = r.width / (stage.offsetWidth || 1) || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z] }
  stage.addEventListener('pointermove', e => { [q.px, q.py] = at(e); q.over = true; q.idle = 0 }, { passive: true })
  stage.addEventListener('pointerleave', () => { q.over = false }); stage.addEventListener('pointerdown', e => { [q.px, q.py] = at(e); q.idle = 0; if (e.pointerType !== 'mouse') q.over = true; q.from = [e.clientX, e.clientY, S.y]; if (e.pointerType === 'mouse') o.down(q, q.px, q.py, false) })
  // a finger: only a tap opens something, not the beginning of a scroll
  stage.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') return; q.over = false; const f = q.from; q.from = null; if (f && Math.hypot(e.clientX - f[0], e.clientY - f[1]) < 12 && Math.abs(S.y - f[2]) < 4) o.down(q, ...at(e), true) }); stage.addEventListener('pointercancel', () => { q.over = false; q.from = null })
  if (S.gate) it.ready = true; whenOpen(build); const off = clock([[0.09, 0.42 + copy.length * 0.016, 0.6]])
  return {
    size, q, flow: () => S.reduced && S.y > 4, page: c => { if (q.made) o.page(q, c) },
    // a computer keeps the wall for good, so scrolling back up costs nothing. phones need the memory for what comes next
    near: n => { if (!pics) return; if (n) sc.warm(); else if (S.coarse) sc.sleep() },
    enter: I => { q.I = I; q.ent = 0; began = false; came = true; o.enter(q) },
    tick(it) {
      if (it.live && !S.started && !S.gate && alone()) S.started = true
      sc.poll(); if (sc.dead && img && !flat) { flat = plain = true; if (it.live && !S.reduced) el.style.height = vhs(200); el.classList.add('nogl'); img.src = img.dataset.src, img.style.visibility = 'visible'; cv.style.opacity = 0; it.ready = true }
      if (!it.vis) { if (q.I) { const I = q.I; q.I = null; q.ent = 1; o.landed(q); I.done() } return } // whoever is already further down does not wait for the wall
      if (flat && it.live && S.started && !S.loading && S.y + 40 < it.top + it.h - (S.reduced ? 0 : S.vh)) band(SKY)
      const p = it.live && !plain ? it.p : 0, dt = S.dt; q.idle += dt; q.p = p; q.live = it.live
      if (it.live && !S.started) { t0 = -1; came = false } if (it.live && S.started && t0 < 0) t0 = S.t
      if (q.made && q.W) {
        if (q.I) { if (S.reduced) q.ent = 1; else if (began) q.ent = Math.min(1, q.ent + Math.min(0.045, dt) / o.secs) }
        const under = it.live && S.loading && S.nearly === false && !q.I && sc.drawn && ++q.cov > 12 // the loading page lies over it: the graphics belong to that one
        if (!under && (it.live || S.t < 3 || S.t - S.moved < 6 || S.dirty || !sc.drawn)) { o.draw(q, dt); sc.drawn = true; it.ready = true }
        if (first) { first = false; cv.style.opacity = 1; img && (img.style.visibility = 'hidden') }
        if (q.I && !began) { began = true; q.I.hide() } else if (q.I && q.ent >= 1) { const I = q.I; q.I = null; o.landed(q); I.done() }
      }
      if (it.live) {
        const t = t0 < 0 ? 0 : S.t - t0, gone = off(Math.min(1, p * o.quick)), wait = came ? o.copyAt : 0.35
        copy.forEach((n, i) => { const k = S.gate ? (S.t > 0.5 ? 1 : 0) : S.reduced || S.still ? (t0 < 0 ? 0 : 1) : E.out4(clamp((t - wait - i * 0.045) / 0.9)), out = seg(gone, 0.10 + i * 0.012, 0.42 + i * 0.016, E.in2); n.style.transform = `translate3d(0,${((1 - k) * 105 - out * 60).toFixed(2)}%,0)`; n.style.opacity = (k > 0 ? 1 : 0) * (1 - out) })
      }
    },
  }
}
