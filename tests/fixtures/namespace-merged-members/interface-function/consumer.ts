import { Workflow } from './entry.js'

const value: Workflow.Workflow = Workflow.Workflow(1)
value.run('a', 2)

const generic: Workflow.Workflow<number> = Workflow.Workflow(1, 1)
generic.run(1)

Workflow.Workflow(1, 'a', 'b')

export { generic, value }
