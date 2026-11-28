import { Merged, TypeOnly, ValueOnly } from './entry.js'

const merged: Merged.Workflow = Merged.Workflow(1)
merged.run()

const tagged: TypeOnly.Workflow = { tagged: true }
const size: number = ValueOnly.Workflow

export { merged, size, tagged }
