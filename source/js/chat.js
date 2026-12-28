import { S, $, $$, clamp, damp, rng } from './core.js'

// A messenger like the ones everybody has open all day. The visitor of a shop writes, the assistant
// answers. The three example chats play by themselves until somebody writes something of their own.
const HI = /^\s*(hi|hey|hello|hola|ciao|zdravo|živjo|zivjo|good (morning|evening|afternoon))\b/i
const RULES = [
  [[/pric|cost|how much|€|euro|cheap/i, 'The blue one is 249 euros, delivery included.'], [/colou?r|red|green|yellow|pink|black|white|burgundy|cream/i, 'It comes in blue, burgundy and cream.'], [/deliver|ship|arriv|when|bring/i, 'Usually within three days. Which city are you in?'], [/size|big|wide|small|fit/i, 'It is 83 cm wide and 69 cm high, so it fits most corners.']],
  [[/pric|cost|how much|€|euro|cheap/i, 'A full service is 45 euros and takes a day.'], [/open|clos|hour|when|sunday|saturday/i, 'We open at nine and close at six. Saturdays until one.'], [/flat|puncture|tyre|tire|air/i, 'We fix flats while you wait, about fifteen minutes.'], [/rent|borrow/i, 'Yes, city bikes are 12 euros a day.']],
  [[/pric|cost|how much|€|euro|cheap/i, 'A double room is 89 euros tonight, breakfast included.'], [/wi.?fi|internet/i, 'Yes, it is free and fast enough for video calls.'], [/dog|cat|pet/i, 'Dogs are welcome. Just tell us how big yours is.'], [/park|car\b/i, 'You can park behind the house, no need to book.'], [/pool|beach|sea/i, 'No pool, but the beach is four minutes away on foot.']],
]
const ALL = [[/thank|thx|gracias|hvala|merci/i, 'Any time. Have a nice day!'], [/human|person|real|robot|\bbot\b|\bai\b|who are you/i, 'I am the assistant. The owner can take over this chat whenever it matters.'], [/ilija/i, 'He built me. His email is at the end of this page.'], [HI, 'Hi there! What can I do for you?'], [/bye|goodbye|adios/i, 'Bye! Come back any time.']]
const ELSE = ['That one I would pass on to the owner. This is only the demo, the real one is at sendwiseai.com.', 'Good question for the owner. He gets a notification and answers right here.']

export function chatToy(card) {
  const q = s => $(s, card), tabs = $$('[data-tab]', card), inp = q('[data-cin]'), fld = inp.parentElement, mir = q('[data-mir]'), send = q('[data-send]'), state = q('[data-state]'), who = q('[data-who]'), face = q('[data-face]'), R = rng(5)
  const say = m => { const p = $('p', m); return p ? p.textContent : 'Photo' }
  const C = $$('[data-set]', card).map((set, i) => {
    const c = { set, i, list: $('[data-ls]', set), dots: $('[data-dots]', set), read: $('[data-read]', set), spare: $$('[data-spare]', set), msgs: $$('[data-m]', set), prev: $('[data-prev]', tabs[i]), time: $('[data-time]', tabs[i]), badge: $('[data-badge]', tabs[i]), steps: [], at: -1, t: 0, off: 0, done: false, seen: false }
    c.t0 = c.time.textContent
    c.msgs.forEach((m, k) => {
      m.__me = m.classList.contains('me'); const s = say(m); if (!k) return
      if (m.__me) { let a = 0; const T = [...s].map((ch, j) => (a += 0.030 + R() * 0.045 + (ch === ' ' ? 0.018 : 0) + (/[.,?!]/.test(s[j - 1] || '') ? 0.16 : 0))); c.steps.push({ k: 'wait', d: 0.95 }, { k: 'type', m, s, T, d: a + 0.38 }, { k: 'send', m, d: 0.75 }) } else {
        const follow = !c.msgs[k - 1].__me; c.steps.push({ k: 'dots', m, d: follow ? 1.15 : clamp(0.75 + s.length / 62, 0.9, 1.7) }, { k: 'show', m, d: m.hasAttribute('data-pic') ? 1.1 : 0.55 }); if (m.hasAttribute('data-pic')) c.steps.push({ k: 'like', m, d: 0.6 })
      }
    })
    return c
  })
  let cur = -1, live = false, wait = null, rest = 0, n = 0, typed = ''
  const type = s => { if (s === typed) return; typed = s; mir.textContent = s; fld.classList.toggle('typing', !!s); send.classList.toggle('go', !!s || !!inp.value) }
  const status = s => { if (state.textContent !== s) state.textContent = s }
  const grow = (c, fn) => { const a = c.list.offsetHeight; fn(); if (!S.reduced && c.i === cur) c.off += c.list.offsetHeight - a }
  const note = (c, s) => { c.prev.textContent = s; c.time.textContent = 'now' }
  const badge = (c, v) => c.badge.classList.toggle('in', v)
  const put = (c, m) => grow(c, () => { c.dots.hidden = true; m.hidden = false; if (m.__me) { c.read.textContent = 'Delivered'; c.read.hidden = false; m.after(c.read) } })
  const think = c => grow(c, () => { c.dots.hidden = false; if (!c.read.hidden) c.read.textContent = 'Read' })
  const reset = c => { c.at = -1; c.t = 0; c.off = 0; c.done = false; c.msgs.forEach((m, k) => { m.hidden = k > 0; m.classList.remove('liked') }); c.spare.forEach(m => { m.hidden = true }); c.read.hidden = c.dots.hidden = true; c.prev.textContent = say(c.msgs[0]); c.time.textContent = c.t0 }
  const finish = c => { c.at = c.steps.length; c.done = true; c.msgs.forEach(m => { m.hidden = false; if (m.hasAttribute('data-pic')) m.classList.add('liked') }); c.dots.hidden = true; const me = c.msgs.filter(m => m.__me).pop(); if (me) { c.read.textContent = 'Read'; c.read.hidden = false; me.after(c.read) } c.prev.textContent = say(c.msgs[c.msgs.length - 1]) }
  const open = i => {
    if (cur >= 0 && C[cur].at >= 0 && C[cur].steps[C[cur].at] && C[cur].steps[C[cur].at].k === 'type') { C[cur].at--; C[cur].t = 9 } // half written, start that line again next time
    type(''); cur = i; rest = 0; const c = C[i]; c.off = 0; badge(c, false); c.seen = true
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.classList.toggle('on', k === i) }); C.forEach((o, k) => { o.set.hidden = k !== i })
    who.textContent = $('[data-n]', tabs[i]).textContent; face.src = $('img', tabs[i]).src; status(c.dots.hidden ? 'Online' : 'typing'); inp.setAttribute('aria-label', 'Write to the ' + who.textContent.toLowerCase())
  }
  C.forEach(reset); C.forEach((c, i) => badge(c, i > 0))
  tabs.forEach((t, i) => t.addEventListener('click', () => { if (i === cur) return; live = false; wait = null; open(i) }))
  tabs.forEach((t, i) => t.addEventListener('keydown', e => { const d = /Down|Right/.test(e.key) ? 1 : /Up|Left/.test(e.key) ? -1 : 0; if (!d) return; e.preventDefault(); const k = (i + d + tabs.length) % tabs.length; tabs[k].focus(); tabs[k].click() }))
  // somebody writes for real
  const submit = () => {
    const s = inp.value.trim(); if (!s || cur < 0) return; const c = C[cur], me = c.spare.filter(m => m.classList.contains('me')), th = c.spare.filter(m => !m.classList.contains('me')), a = me[n % me.length], b = th[n % th.length]; n++
    a.hidden = b.hidden = true; $('p', a).textContent = s; a.__me = true; c.list.insertBefore(a, c.dots); inp.value = ''; send.classList.remove('go'); put(c, a); note(c, s)
    const hit = RULES[cur].concat(ALL).find(([re]) => re.test(s)), r = hit ? hit[1] : ELSE[n % 2]; $('p', b).textContent = r; wait = { c, b, r, t: 0, k: 0 }
  }
  inp.addEventListener('focus', () => { live = true; type('') }); inp.addEventListener('input', () => { live = true; send.classList.toggle('go', !!inp.value) }); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit() } }); send.addEventListener('click', () => { if (inp.value) submit(); else inp.focus() })
  return {
    size() {},
    tick(dt, ptr, lvl, hold) {
      if (cur < 0) { if (S.reduced) C.forEach(finish); open(0) }
      const c = C[cur]; if (S.reduced) return
      if (c.off) { c.off = Math.abs(c.off) < 0.3 ? 0 : damp(c.off, 0, 11, dt); c.list.style.transform = c.off ? `translate3d(0,${c.off.toFixed(2)}px,0)` : 'none' }
      if (wait) { const w = wait; w.t += dt; if (w.k === 0 && w.t > 0.8) { w.k = 1; think(w.c); if (w.c === c) status('typing') } if (w.k === 1 && w.t > 0.8 + clamp(0.8 + w.r.length / 60, 1, 2.1)) { w.c.list.insertBefore(w.b, w.c.dots); put(w.c, w.b); note(w.c, w.r); if (w.c === c) status('Online'); wait = null } return }
      if (live || !(hold > 0)) return
      if (c.done) { rest += dt; const nx = C.find(o => !o.done); if (nx && rest > 2.2) badge(nx, true); if (rest > (nx ? 4.2 : 11)) { if (!nx) C.forEach((o, i) => { reset(o); badge(o, i > 0) }); open(nx ? nx.i : 0) } return }
      c.t += dt; let s = c.steps[c.at]
      if (s && s.k === 'type') { let k = 0; while (k < s.T.length && s.T[k] < c.t) k++; type(s.s.slice(0, k)) }
      if (!s || c.t >= s.d) {
        c.at++; c.t = 0; s = c.steps[c.at]; if (!s) { c.done = true; rest = 0; return }
        if (s.k === 'send') { type(''); send.classList.add('hit'); setTimeout(() => send.classList.remove('hit'), 180); put(c, s.m); note(c, say(s.m)) } else if (s.k === 'dots') { think(c); status('typing') } else if (s.k === 'show') { put(c, s.m); note(c, say(s.m)); status('Online') } else if (s.k === 'like') s.m.classList.add('liked')
      }
    },
  }
}
