import { start } from './core.js'
import { latest } from './latest.js' // the endorsements I accepted since the page was built
import './load.js' // the loading screen
import './nav.js' // the bar and the menu
import './wall.js' // the first screen: the tiles and the doors
import './work.js' // 8x and handball
import './studies.js' // Bachelor and Erasmus+
import './hack.js' // hackathons
import './township.js' // projects: the drive through the town
import './orgs.js' // organizations
import './onethread.js' // endorsements
import './contact2.js' // the face made of dots
import './foots.js' // the footer and its change button
import './trek.js' // footer 1
import './bay.js' // footer 2
import './planet.js' // footer 3
latest().then(start)
