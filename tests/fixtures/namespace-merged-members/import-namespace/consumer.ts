import { Ns, version } from './entry.js'

const config: Ns.Config = Ns.Config('a')
const value: string = config.value

export { value, version }
