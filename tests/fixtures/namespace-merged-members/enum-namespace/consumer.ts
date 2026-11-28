import { Mode } from './entry.js'

const value: Mode.Mode = Mode.Mode.A
const text: string = Mode.Mode.A
const parsed: Mode.Mode = Mode.Mode.parse('a')
const fallback: Mode.Mode = Mode.Mode.Default
const enabled: boolean = Mode.Mode.Extra.enabled

export { enabled, fallback, parsed, text, value }
