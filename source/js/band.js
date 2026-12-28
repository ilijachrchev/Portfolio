import { S, $ } from './core.js'

// What shows around the page, for example behind the bars of a phone, takes the colour of the section that is under it.
export const CREAM = '#F4EBDC', NAVY = '#0B1437', SKY = '#D9E2F6', WINE = '#6E1028', HALL = '#3B0E19' // hall: under the roof of the arena
export const band = c => {
  if (S.gate) return
  const r = $('[data-ic-root]'); if (!r || r.__band === c) return // the outermost one: every section brings a root of its own
  r.__band = c; r.style.background = c; if (window.top !== window) return
  document.documentElement.style.background = document.body.style.background = c; const m = $('meta[name=theme-color]'); m && m.setAttribute('content', c)
}
