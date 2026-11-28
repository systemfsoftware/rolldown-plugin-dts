import { area, type Shape } from './entry.js'

const square: Shape = { sides: 4 }
const size: number = area(square)

export { size }
