// A short window (small laptop with toolbars, phone on its side, small phone) shows the page as it looks at a
// height where everything has its place, scaled down to fit. Otherwise text would run into the big titles.
// Up to 820 pixels of width the phone page is used, but not on a phone that lies on its side and not in a window that
// takes half of a laptop screen: those get the wide page, made to fit. A tablet held upright gets the phone page too, enlarged:
// larger words, larger margins, larger pictures, never a small page lost on a large screen. The same rules stand in the styles (build.mjs).
// The loading screen (boot.js) and the page (core.js) both ask here, so nothing changes its size when the page takes over.
export const fitRoot = (el, coarse, cov = 0) => {
  // turned back upright, a phone first shows the wide page from further away and calls that its window. the page itself knows better
  const de = document.documentElement, far = de.clientWidth > 100 && window.innerWidth > de.clientWidth + 20
  const iw = far ? de.clientWidth : window.innerWidth, ih = (far ? de.clientHeight : window.innerHeight) - cov, a = iw / ih, half = iw > 699 && iw <= 820 && a > 1, tall = a <= 0.9 && iw <= 1100, wide = half || (!tall && a > (iw > 820 ? 23 / 20 : 8 / 5)), side = coarse && ih < 500 && a > 1.45, L = side ? window.__L || 540 : wide ? 720 : 640, st = el.style
  let z = ih > 120 && ih < L ? ih / L : 1; if (side) z = ih / L; else if (half) z = Math.min(z, iw / 864); else if (tall && iw > 430) z = Math.max(z, Math.min(iw / (430 + (iw - 430) * 0.36), ih / 740)); else if (!wide) z = Math.min(1, Math.max(z, iw / 820))
  el.classList.toggle('mid', iw / z > 820 && iw / z < 1120); el.classList.toggle('low', ih / z < 800); el.classList.toggle('lying', side)
  if (cov || el.__c) { el.__c = cov; st.top = cov ? cov + 'px' : ''; document.body.style.background = cov ? st.backgroundColor : '' }
  if (z === 1 && !cov) { if (el.__z) { el.__z = ''; st.position = 'relative'; for (const p of ['width', 'transform', 'transform-origin', '--u', '--v']) st.removeProperty(p) } return [z, side] }
  const key = iw + 'x' + ih + 'x' + cov; if (el.__z === key) return [z, side]; el.__z = key
  st.setProperty('--u', iw / z / 100 + 'px'); st.setProperty('--v', ih / z / 100 + 'px')
  st.width = iw / z + 'px'; st.transformOrigin = '0 0'; st.transform = `scale(${z})`; st.position = 'absolute' // out of the flow, or the page behind would be taller than the window
  return [z, side]
}
