export interface Workflow<A = string, B = number> {
  run(input: A, count?: B): void
}

export declare function Workflow(steps: number): Workflow

export declare function Workflow<A>(steps: number, input: A): Workflow<A>

export declare function Workflow(steps: number, ...rest: string[]): Workflow
