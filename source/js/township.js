import { define } from './core.js'
import { boardsTown } from './town2.js'

// Projects: the year on GitHub is a town. One drives along its avenue, and the projects stand on big boards beside the road
define('town', (el, it) => boardsTown(el, it))
