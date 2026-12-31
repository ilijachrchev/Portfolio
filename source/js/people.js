// One person on the wall, as a piece of the page. build.mjs writes everybody into the page with it, latest.js adds the ones who came later
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const FROM = { Work: 'work', University: 'university', Hackathon: 'a hackathon', Volunteering: 'volunteering', Elsewhere: 'elsewhere' }
const by = q => esc(q.role || (FROM[q.how] ? 'We know each other from ' + FROM[q.how] : ''))
export const person = q => `<li data-end data-id="${esc(q.id)}" data-emblem="${esc(q.emblem)}" data-dye="${esc(q.thread)}"><blockquote>${esc(q.words)}</blockquote><div data-sig class="ot-sig" aria-hidden="true"></div><div class="by"><h3 class="vh">${esc(q.name)}</h3><p>${/^https?:\/\//i.test(q.link || '') ? `<a href="${esc(q.link)}" target="_blank" rel="noopener nofollow">${by(q) || esc(q.name)}</a>` : by(q)}</p></div></li>`
export const next = n => (n ? 'The next one is yours.' : 'The first one is yours.')
export const lead = n => (n ? 'What people say about working with me.' : 'An empty wall, a needle and a lot of thread.')
