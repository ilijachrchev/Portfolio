import { S, $, $$, clamp, seg, E, damp } from './core.js'

// Open source as a wall: one brick for every pull request that was merged. They come down in the order of the calendar, each one is a link.
// Nobody touches them: then one after the other tells what it was.
export function wallToy(card) {
  const box = $('[data-wall]', card), B = $$('[data-b]', box), name = $('[data-bt]', card), when = $('[data-bd]', card), sum = $('[data-bn]', card), note = $('[data-note]', card), n = B.length
  let link = null; if (S.coarse) { link = document.createElement('a'); link.className = 'opl'; link.target = '_blank'; link.rel = 'noopener'; link.tabIndex = -1 } // with a finger: a tap on a brick only tells what it was, its title opens it
  let near = 0, seen = -1, hot = -1, auto = -1, t0 = 0, count = -1, over = false, w = 0
  const tell = i => { if (i === hot) return; if (hot >= 0) B[hot].classList.remove('on'); hot = i; if (i < 0) return; const b = B[i]; b.classList.add('on'); if (link) { link.href = b.href; link.textContent = b.dataset.t; if (link.parentNode !== name) name.replaceChildren(link) } else name.textContent = b.dataset.t; when.textContent = (b.dataset.c === 'P' ? 'Pane, ' : 'Craft Anything, ') + b.dataset.d; note.dataset.c = b.dataset.c }
  let held = -1; if (S.coarse) B.forEach((b, i) => b.addEventListener('click', e => { if (held === i || !e.detail) return; e.preventDefault(); held = i; over = true; tell(i) }))
  B.forEach((b, i) => { b.addEventListener('pointerenter', () => { over = true; tell(i) }); b.addEventListener('focus', () => { over = true; tell(i) }); b.addEventListener('blur', () => { over = false }) }); box.addEventListener('pointerleave', () => { over = false; t0 = S.t })
  return {
    tone: () => 'dark', set near(v) { near = v }, size(a) { w = a }, warm() {}, sleep() {},
    tick() {
      const k = S.reduced ? 1 : clamp(near)
      if (Math.abs(k - seen) > 1e-4) { seen = k; B.forEach((b, i) => { const e = seg(k, i / n * 0.78, i / n * 0.78 + 0.16), y = 1 - E.out3(e); b.style.opacity = clamp(e * 4); b.style.transform = y > 0.001 ? `translate3d(0,${(-y * 260).toFixed(1)}%,0) rotate(${(y * (i % 2 ? 9 : -9)).toFixed(2)}deg)` : '' }); const c = Math.round(n * clamp(k / 0.94)); if (c !== count) { count = c; sum.textContent = c } }
      if (k > 0.97 && !over && S.t - t0 > 2.4) { t0 = S.t; auto = (auto + 11) % n; tell(auto) }
    },
  }
}
void damp
