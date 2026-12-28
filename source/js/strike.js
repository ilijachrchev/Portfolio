// The throw at the end of the handball chapter and the wall it hits. Two sections share these numbers.
export const WALL = { throw: 384, go: 392, hit: 402, end: 462 } // screen heights / 100, counted in the work section
export const LAG = 48 // the wall starts to listen this long before its own clock says zero
export const strike = (w, h, small) => (small ? [w * 0.5, h * 0.40] : [w * 0.5, h * 0.345])
