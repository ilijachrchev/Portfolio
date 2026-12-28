import { thought } from './thought.js'
let tell = null
onmessage = e => { if (e.data.cv) { tell = thought(e.data.cv, b => (b === undefined ? postMessage({ up: true }) : postMessage({ rest: b }, b ? [b] : []))); if (!tell) postMessage({ none: true }) } else if (tell) tell(e.data) }
