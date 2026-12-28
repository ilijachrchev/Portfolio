import { S, define, clamp } from './core.js'
import { band, CREAM } from './band.js'

// The loading screen runs on its own, from the first moment (boot.js). Here the website says when it is ready, gives the first screen a picture of the
// loading page while he drinks, and at 100 lets it turn that picture around tile by tile (wall.js).
define('load', (el, it) => {
  const L = window.__load; let done = false, out = -1, mate = null, given = -1, quiet = 0
  const finish = () => { done = true; el.style.display = 'none'; L.end(); S.loading = false; if (S.lenis) S.lenis.start() }
  if (!L || !it.live || S.gate || S.y > 4) { S.started = true; if (L) L.end(); el.style.display = 'none'; done = true; return {} }
  band(CREAM); S.loading = true; S.started = S.nearly = false
  const hand = { get geo() { return L.geo }, get given() { return given === L.stamp }, page: () => L.page(S.cap(1.75)), hide() { el.style.visibility = 'hidden' }, done() { mate = null; finish() } }
  return {
    tick() {
      if (done) return; if (S.lenis) S.lenis.stop(); if (mate) return // the opening plays the rest itself
      const others = S.items.filter(x => /^hero/.test(x.kind)), all = S.fonts && others.every(x => x.ready), m = others.find(x => x.api && x.api.page && x.ready); S.nearly = L.left < 1.1
      if (out < 0) {
        if ((all || L.late > 30) && L.can && ++quiet > 2) { if (m && !S.reduced && given !== L.stamp) { given = L.stamp; m.api.page(L.page(S.cap(1.75))); return } L.go() } // first the picture, then the word. so nothing is left to do in the moment it all begins to move
        if (L.over) { out = 0; S.started = true; mate = S.reduced ? null : others.find(x => x.api && x.api.enter && x.ready) || null; if (mate) mate.api.enter(hand) } return
      }
      out += Math.min(0.05, S.dt); el.style.opacity = 1 - clamp(out / 0.35); if (out > 0.35) finish()
    },
  }
})
