// The endorsements I accepted, kept in data/endorsements.json. They come from my database (supabase/migrations).
// If the database does not answer, the last saved ones stay. So the wall never goes empty by itself.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
// the public address and the public key of the database. they open nothing but the three functions of the wall
export const WALL = 'https://shwvnspuklpdfsvvavru.supabase.co/rest/v1/rpc/', OPEN = 'sb_publishable_WYaCGLPdpZy24A8ZaYp_FQ_TYde35YK'
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'endorsements.json')
export const hung = async () => {
  try {
    const r = await fetch(WALL + 'wall_list', { method: 'POST', headers: { apikey: OPEN, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('the database answered ' + r.status)
    const L = await r.json(); if (!Array.isArray(L) || L.some(q => !q.id || !q.words || !q.name)) throw new Error('that is not the wall')
    const F = ['id', 'date', 'words', 'name', 'role', 'link', 'how', 'emblem', 'thread'], next = JSON.stringify(L.map(q => Object.fromEntries(F.map(k => [k, q[k]]))), null, 2) + '\n'
    if (fs.readFileSync(file, 'utf8') !== next) fs.writeFileSync(file, next); console.log('Endorsements: ' + L.length)
  } catch (e) { console.log('Endorsements: kept the last saved ones. ' + e.message) }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await hung()
