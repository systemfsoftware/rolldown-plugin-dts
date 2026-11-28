import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build } from 'rolldown'
import ts from 'typescript'
import { afterAll, describe, expect, test } from 'vitest'
import { dts } from '../src/index.ts'
import { fixture } from './utils.ts'

const root = fixture('namespace-merged-members')

const consumerOptions: ts.CompilerOptions = {
  strict: true,
  declaration: true,
  skipLibCheck: false,
  noEmit: true,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  target: ts.ScriptTarget.ESNext,
  types: [],
}

function diagnostics(file: string): string[] {
  const program = ts.createProgram([file], consumerOptions)
  return ts.getPreEmitDiagnostics(program).map((diagnostic) => {
    const message = ts.flattenDiagnosticMessageText(
      diagnostic.messageText,
      '\n',
    )
    if (!diagnostic.file || diagnostic.start === undefined) {
      return `TS${diagnostic.code}: ${message}`
    }

    const { line } = diagnostic.file.getLineAndCharacterOfPosition(
      diagnostic.start,
    )
    return `${path.basename(diagnostic.file.fileName)}:${line + 1} TS${diagnostic.code}: ${message}`
  })
}

const workdirs: string[] = []

afterAll(async () => {
  await Promise.all(
    workdirs.map((dir) => rm(dir, { recursive: true, force: true })),
  )
})

const cases = (await readdir(root, { withFileTypes: true })).filter((entry) =>
  entry.isDirectory(),
)

const testTimeout = 120_000

describe('namespace re-exports keep every meaning of a merged member', () => {
  for (const { name } of cases) {
    test(
      name,
      async () => {
        const dir = path.join(root, name)

        expect(diagnostics(path.join(dir, 'consumer.ts'))).toEqual([])

        const { output } = await build({
          input: ['entry.ts'],
          cwd: dir,
          plugins: [dts({ dtsOnly: true, cwd: dir })],
          write: false,
        })
        const bundle = output
          .map((item) => (item.type === 'chunk' ? item.code : ''))
          .join('')

        expect(bundle).toMatchSnapshot()

        const workdir = await mkdtemp(
          path.join(tmpdir(), 'rolldown-plugin-dts-ns-'),
        )
        workdirs.push(workdir)
        await mkdir(workdir, { recursive: true })
        await Promise.all(
          output
            .filter((item) => item.type === 'chunk')
            .map((item) =>
              writeFile(path.join(workdir, item.fileName), item.code),
            ),
        )
        await copyFile(
          path.join(dir, 'consumer.ts'),
          path.join(workdir, 'consumer.ts'),
        )

        expect(diagnostics(path.join(workdir, 'consumer.ts'))).toEqual([])
      },
      testTimeout,
    )
  }
})
