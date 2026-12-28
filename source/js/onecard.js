import { S, define, $, $$, clamp, E, whenOpen } from './core.js'
import { capRatio, ink } from './word.js'
import { caps } from './core.js'
import { caveToy, weekToy } from './dive.js'

// one project card on its own, for the test boards
export const EXTRA = { cave: caveToy, week: weekToy }
define('onecard', el => {
  const card = $('[data-card]', el), area = $('[data-area]', el), panel = $('[data-panel]', el), title = $('[data-fit]', el), ptr = { x: 0.5, y: 0.5, on: false, t: -9 }; let toy = null
  const mv = e => { const r = area.getBoundingClientRect(); ptr.x = clamp((e.clientX - r.left) / r.width); ptr.y = clamp((e.clientY - r.top) / r.height); ptr.on = true; ptr.t = S.t }
  card.addEventListener('pointermove', mv); card.addEventListener('pointerdown', mv); card.addEventListener('pointerleave', () => { ptr.on = false })
  const fit = () => {
    if (!title) return; const cap = capRatio(), box = panel.clientWidth - parseFloat(getComputedStyle(panel).paddingLeft) * 2; title.style.fontSize = '100px'; const txt = caps(title.textContent.trim()), lb = ink(txt[0])[0], w = title.firstElementChild.offsetWidth / 100 - lb - ink(txt[txt.length - 1])[1], fs = Math.min(box / w, S.vh * (S.vw < 821 ? 0.10 : 0.205) / cap)
    title.style.fontSize = fs.toFixed(1) + 'px'; title.style.height = fs * cap + 'px'; title.style.lineHeight = '1'; const m = document.createElement('canvas').getContext('2d'); m.font = '200px Tanker, Impact, sans-serif'; const f = m.measureText('H'), asc = (f.fontBoundingBoxAscent || 235) / 200, desc = (f.fontBoundingBoxDescent || 66) / 200
    title.firstElementChild.style.transform = `translate(${(-lb * fs).toFixed(1)}px,${(-(asc - cap - (asc + desc - 1) / 2) * fs).toFixed(1)}px)`
  }
  return {
    board: 0, tone: () => 'dark',
    size() { fit(); if (panel && getComputedStyle(panel).position === 'absolute') area.style.bottom = panel.offsetHeight + 'px'; else area.style.bottom = ''; if (!toy) { toy = EXTRA[el.dataset.toykind](card); whenOpen(() => toy.warm()) } toy.size(area.offsetWidth, area.offsetHeight) },
    tick() { if (!toy) return; if (S.coarse && S.t - ptr.t > 2.5) ptr.on = false; toy.tick(S.dt, ptr, 0.5, S.reduced ? 0.4 : 0.5 - 0.5 * Math.cos(S.t * 0.10)) },
  }
})
