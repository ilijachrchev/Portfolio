import { person, next, lead } from './people.js'

// The page is built with the endorsements I had accepted by then. The page itself asks the database for the newest ones in its first moment (page.html),
// while the loading screen runs. Here they take their places, before the wall is measured. No answer in time: the ones in the page stay.
const WAIT = 1500
const hang = L => {
  const at = document.getElementById('endorsements'), you = at && at.querySelector('[data-you]'); if (!you || !Array.isArray(L) || L.some(q => !q.id || !q.words || !q.name)) return
  const old = [...at.querySelectorAll('[data-end]')]; if (old.map(n => n.dataset.id).join() === L.map(q => q.id).join()) return
  for (const n of old) n.remove(); you.insertAdjacentHTML('beforebegin', L.map(person).join('\n')); at.querySelector('[data-ask] .tk').textContent = next(L.length); at.querySelector('[data-lead]').textContent = lead(L.length)
}
export const latest = () => Promise.race([Promise.resolve(window.__people), new Promise(r => setTimeout(r, WAIT))]).then(hang).catch(() => {})
