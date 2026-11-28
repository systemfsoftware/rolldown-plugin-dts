import { First, Second } from './entry.js'

const first: First.Config = First.Config('a')
const second: Second.Config = Second.Config(1)
const firstValue: true = first.first
const secondValue: true = second.second

export { firstValue, secondValue }
