// Fetches my contributions from the public page of my GitHub profile and keeps them in data/github.json.
// No key needed. If GitHub does not answer, or answers with something odd, the last saved numbers stay.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'github.json'), USER = 'ilijachrchev'
export const saved = () => JSON.parse(fs.readFileSync(file, 'utf8'))
export const refresh = async () => {
  try {
    const r = await fetch(`https://github.com/users/${USER}/contributions`, { headers: { 'accept-language': 'en-US' }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('GitHub answered ' + r.status)
    const t = await r.text(), date = {}, days = []
    for (const [td] of t.matchAll(/<td[^>]*data-date[^>]*>/g)) date[td.match(/\bid="([^"]+)"/)[1]] = td.match(/data-date="([^"]+)"/)[1]
    for (const [, id, n] of t.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions?/g)) if (date[id]) days.push([date[id], n === 'No' ? 0 : +n.replaceAll(',', '')])
    days.sort((a, b) => (a[0] < b[0] ? -1 : 1)); const sum = days.reduce((a, d) => a + d[1], 0), head = t.match(/([\d,]+)\s+contributions?\s+in the last year/), total = head ? +head[1].replaceAll(',', '') : sum
    if (days.length < 365 || !sum) throw new Error('only ' + days.length + ' days came back')
    const next = JSON.stringify({ total, first: days[0][0], days: days.map(d => d[1]) }) + '\n'; if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== next) fs.writeFileSync(file, next)
    console.log(`GitHub: ${total.toLocaleString('en-US')} contributions, up to ${days[days.length - 1][0]}`)
  } catch (e) { console.log('GitHub: kept the last saved numbers. ' + e.message) }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await refresh()
