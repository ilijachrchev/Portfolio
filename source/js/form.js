import { S, $, $$, clamp } from './core.js'

// The pop-up in which people leave a few words. One set of manners for all three designs: it opens over the page,
// keeps the keyboard inside, closes with Escape, says what is missing next to the field, and never loses what was typed.
// The look and the show belong to each design.
// o: enter(), leave(), input(field, value, before), pick(name, value), miss(fields), send(values) -> promise, again()
export function popup(el, o = {}) {
  const box = $('[data-form]', el); if (!box) return null
  const form = $('form', box), F = {}, live = $('[data-say]', box), count = $('[data-count]', box), stage = box.parentNode
  $$('input[name],textarea[name]', form).forEach(n => { (F[n.name] = F[n.name] || []).push(n) })
  const api = { box, form, F, state: 'shut', t: 0 }; let last = null, y0 = 0, was = {}
  const say = t => { if (live) live.textContent = t }
  const state = s => { api.state = s; api.t = S.t; box.dataset.state = s }
  const val = n => { const q = F[n]; if (!q) return ''; if (q[0].type === 'radio') { const c = q.find(x => x.checked); return c ? c.value : '' } return q[0].value.trim() }
  api.values = () => Object.fromEntries(Object.keys(F).map(n => [n, val(n)]))
  const mark = (n, text) => { const e = $(`[data-err="${n}"]`, box); if (e) { e.textContent = text || ''; e.classList.toggle('on', !!text) } F[n].forEach(q => text ? q.setAttribute('aria-invalid', 'true') : q.removeAttribute('aria-invalid')) }
  const tally = () => { const m = F.words && F.words[0]; if (count && m) { count.textContent = m.value.length; count.parentNode.classList.toggle('full', m.value.length >= m.maxLength) } }
  const others = () => [...stage.children].filter(n => n !== box && !n.contains(box))
  const lock = on => {
    const L = S.lenis; if (S.scroller) { if (on) { y0 = S.scroller.scrollTop; L && L.stop(); S.scroller.style.overflowY = 'hidden' } else { S.scroller.style.overflowY = 'auto'; L && L.start() } }
    others().forEach(n => { n.inert = on }); const root = $('[data-ic-root]'); root && root.classList.toggle('asking', on) // the outer one: in the full page every section still sits in the root of its own board
    if (S.scroller) $$('[data-ic-inner] section[data-ic]').forEach(n => { if (n !== el) n.inert = on })
  }
  // the stage may be on its way out already, with the next section pushing it up. the form only opens on a stage that fills the screen
  const settle = quick => {
    const s = S.scroller, it = el.__ic; if (!s || !it || S.reduced || !it.h) return; const r = s.getBoundingClientRect(), z = r.height / s.offsetHeight || 1, top = (el.getBoundingClientRect().top - r.top) / z + s.scrollTop, a = s.scrollTop, to = clamp(a, top, Math.max(top, top + el.offsetHeight - stage.offsetHeight)); if (Math.abs(to - a) < 0.5) return
    const t0 = performance.now(), go = () => { if (api.state === 'shut') return; const t = quick ? 1 : clamp((performance.now() - t0) / 480); s.scrollTop = a + (to - a) * (1 - (1 - t) ** 3); if (t < 1) requestAnimationFrame(go) }; go()
  }
  addEventListener('resize', () => { if (api.state !== 'shut') setTimeout(() => api.state !== 'shut' && settle(true), 120) })
  api.open = fast => {
    if (api.state !== 'shut') return; last = document.activeElement; if (S.reduced && S.scroller && el.__ic) S.scroller.scrollTop = el.__ic.top; lock(true); box.hidden = false; form.inert = false; state('open'); settle(fast); if (fast) box.classList.add('fast'); void box.offsetWidth; box.classList.add('on'); tally(); o.enter && o.enter(fast)
    if (!fast) setTimeout(() => { const f = $('[data-first]', box); f && !S.coarse && api.state === 'open' && f.focus({ preventScroll: true }) }, S.reduced ? 0 : 750)
  }
  api.close = () => {
    if (api.state === 'shut' || api.state === 'busy') return; state('shut'); box.classList.remove('on', 'fast', 'done'); lock(false); o.leave && o.leave(); setTimeout(() => { if (api.state === 'shut') box.hidden = true }, S.reduced ? 0 : 700)
    if (last && last.isConnected && last.focus) last.focus({ preventScroll: true })
  }
  api.reset = () => { form.reset(); Object.keys(F).forEach(n => mark(n)); was = {}; tally(); box.classList.remove('done', 'busy'); form.inert = false; state('open'); o.again && o.again(); const f = $('[data-first]', box); f && !S.coarse && f.focus({ preventScroll: true }) }
  $$('[data-open]', el).forEach(b => b.addEventListener('click', () => api.open()))
  $$('[data-close]', box).forEach(b => b.addEventListener('click', () => api.close()))
  $$('[data-again]', box).forEach(b => b.addEventListener('click', () => api.reset()))
  form.addEventListener('input', e => { const n = e.target.name; if (!n) return; if (e.target.type === 'radio') { o.pick && o.pick(n, e.target.value, e.target); return } if (e.target.getAttribute('aria-invalid')) mark(n); tally(); o.input && o.input(n, e.target.value, was[n] || '', e.target); was[n] = e.target.value })
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (api.state !== 'open') return
    const v = api.values(), bad = []; for (const n in F) { const q = F[n][0]; if (q.required && !v[n]) { bad.push(n); mark(n, q.dataset.miss || 'This one is needed.') } else if (n === 'link' && v[n] && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v[n])) { bad.push(n); mark(n, 'That does not look like a link.') } else mark(n) }
    if (bad.length) { say(bad.length > 1 ? 'Two things are missing.' : F[bad[0]][0].dataset.miss || 'Something is missing.'); F[bad[0]][0].focus({ preventScroll: true }); o.miss && o.miss(bad); return }
    state('busy'); if (!o.post) box.classList.add('busy'); form.inert = true; say('Sending.'); document.activeElement && document.activeElement.blur && document.activeElement.blur()
    const fail = $('[data-fail]', box), go_ = $('[type="submit"]', form), word = go_.textContent; if (fail) fail.hidden = true
    if (o.post) { // first it has to arrive. if it does not, the form stays open and every word is still there
      go_.textContent = 'Sending'; let bad = ''; try { await o.post(v) } catch (err) { bad = err.message || 'It did not go out.' } go_.textContent = word
      if (bad) { state('open'); form.inert = false; const t = bad + ' Your words are still here. Try again in a moment, or write to ilijachrchev@gmail.com.'; if (fail) { fail.textContent = t; fail.hidden = false; fail.scrollIntoView({ block: 'nearest' }) } say(t); go_.focus({ preventScroll: true }); return }
      box.classList.add('busy')
    }
    try { await (o.send && o.send(v)) } catch (err) { console.error(err) }
    state('done'); box.classList.remove('busy'); box.classList.add('done'); const t = $('[data-thanks]', box); say(t ? t.textContent : 'Thank you.'); const b = $('[data-done] [data-close]', box); b && b.focus({ preventScroll: true })
  })
  // once it is sent nothing holds anybody back: whoever scrolls on goes on
  let roll = 0, ty = null; const go = d => { if (api.state !== 'done' || S.t - api.t < 0.7) { roll = 0; return } roll += d; if (Math.abs(roll) > 90) { roll = 0; api.close() } }
  box.addEventListener('wheel', e => go(e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY), { passive: true }); box.addEventListener('touchstart', e => { ty = e.touches[0].clientY; roll = 0 }, { passive: true }); box.addEventListener('touchmove', e => { const y = e.touches[0].clientY; if (ty !== null) go(ty - y); ty = y }, { passive: true })
  box.addEventListener('keydown', e => {
    if (api.state === 'done' && /^(ArrowDown|ArrowUp|PageDown|PageUp|End|Home)$/.test(e.key)) { api.close(); return }
    if (e.key === 'Escape') { e.stopPropagation(); api.close(); return }
    if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA' && (e.ctrlKey || e.metaKey)) { form.requestSubmit(); return }
    if (e.key !== 'Tab') return
    const L = $$('button,input,textarea,a[href]', box).filter(n => !n.disabled && !n.closest('[inert]') && n.offsetParent && (n.type !== 'radio' || n.checked || !F[n.name].some(x => x.checked) && F[n.name][0] === n)); if (!L.length) return
    const a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
  })
  void clamp; return api
}

// where something stands once every entrance is over: transforms do not count, scrolling does not either
export const where = (n, root) => { let x = 0, y = 0, e = n; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent } return [x, y, n.offsetWidth, n.offsetHeight] }

// where the caret is, in pixels inside the field's own box
let twin = null
export function caret(f) {
  if (!twin) { twin = document.createElement('div'); twin.setAttribute('aria-hidden', 'true'); twin.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;pointer-events:none' }
  const cs = getComputedStyle(f), area = f.tagName === 'TEXTAREA'; f.parentNode.appendChild(twin); for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textTransform', 'paddingLeft', 'paddingRight', 'paddingTop', 'boxSizing', 'textAlign']) twin.style[k] = cs[k]
  twin.style.width = area ? f.clientWidth + 'px' : 'auto'; twin.style.whiteSpace = area ? 'pre-wrap' : 'pre'; twin.style.overflowWrap = 'break-word'; const i = f.selectionStart ?? f.value.length; twin.textContent = f.value.slice(0, i); const m = document.createElement('span'); m.textContent = '\u200b'; twin.appendChild(m)
  const r = { x: Math.min(m.offsetLeft - f.scrollLeft, f.clientWidth), y: m.offsetTop + m.offsetHeight / 2 - f.scrollTop }; twin.remove(); if (!area) r.y = f.clientHeight / 2; return r
}
