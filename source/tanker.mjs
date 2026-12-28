// Tanker, the big letters. Its licence lets my own site use the file but not pass it on, and this repository is public.
// So it is not kept here: the first build on a computer gets it from Fontshare, the people who make it. If that fails nothing is built, and the site that is online simply stays.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'website', 'fonts', 'Tanker.woff2')
const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('Fontshare answered ' + r.status); return r }
export const tanker = async () => {
  if (fs.existsSync(file)) return
  for (let k = 0; ; k++) try {
    const css = await (await get('https://api.fontshare.com/v2/css?f[]=tanker@400')).text(), url = css.match(/url\(['"]?([^'")]+\.woff2)/); if (!url) throw new Error('Fontshare sent no font')
    const b = Buffer.from(await (await get(new URL(url[1], 'https://cdn.fontshare.com').href)).arrayBuffer()); if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('that is not a font')
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, b); console.log('Tanker: ' + b.length + ' bytes'); return
  } catch (e) { if (k > 2) throw e; await new Promise(r => setTimeout(r, 2000)) }
}
