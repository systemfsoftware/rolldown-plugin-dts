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
import { build, type RolldownOutput } from 'rolldown'
import ts from 'typescript'
import { afterAll, describe, expect, test } from 'vitest'
import { dts } from '../src/index.ts'
import { fixture } from './utils.ts'

const root = fixture('namespace-merged-members')
const externalPackage = 'ext-pkg'
const externalPackageDir = path.join(root, 'external-package', externalPackage)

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

const workdirs: string[] = []

afterAll(async () => {
  await Promise.all(
    workdirs.map((dir) => rm(dir, { recursive: true, force: true })),
  )
})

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

async function createWorkdir(): Promise<string> {
  const workdir = await mkdtemp(path.join(tmpdir(), 'rolldown-plugin-dts-ns-'))
  workdirs.push(workdir)
  return workdir
}

async function writeExternalPackage(workdir: string): Promise<void> {
  const target = path.join(workdir, 'node_modules', externalPackage)
  await mkdir(target, { recursive: true })
  await Promise.all(
    ['package.json', 'index.d.ts'].map((file) =>
      copyFile(path.join(externalPackageDir, file), path.join(target, file)),
    ),
  )
}

function bundleOf(output: RolldownOutput['output']): string {
  return output.map((item) => (item.type === 'chunk' ? item.code : '')).join('')
}

async function writeBundle(
  workdir: string,
  output: RolldownOutput['output'],
): Promise<void> {
  await Promise.all(
    output
      .filter((item) => item.type === 'chunk')
      .map((item) => writeFile(path.join(workdir, item.fileName), item.code)),
  )
}

const testTimeout = 120_000

const cases = (await readdir(root, { withFileTypes: true })).filter((entry) =>
  entry.isDirectory(),
)

const memberCases: string[] = []
for (const { name } of cases) {
  const files = await readdir(path.join(root, name))
  if (files.includes('entry.ts')) memberCases.push(name)
}

describe('namespace re-exports keep every meaning of a merged member', () => {
  for (const name of memberCases) {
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

        expect(bundleOf(output)).toMatchSnapshot()

        const workdir = await createWorkdir()
        await writeBundle(workdir, output)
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

describe('a namespace re-export of an external package', () => {
  for (const name of ['star', 'import-reexport', 'barrel']) {
    test(
      name,
      async () => {
        const dir = path.join(root, 'external-package', name)

        const sourceWorkdir = await createWorkdir()
        const sources = (await readdir(dir)).filter((file) =>
          file.endsWith('.ts'),
        )
        await Promise.all(
          sources.map((file) =>
            copyFile(path.join(dir, file), path.join(sourceWorkdir, file)),
          ),
        )
        await writeExternalPackage(sourceWorkdir)
        expect(diagnostics(path.join(sourceWorkdir, 'consumer.ts'))).toEqual([])

        const { output } = await build({
          input: ['entry.ts'],
          cwd: dir,
          external: [externalPackage],
          plugins: [dts({ dtsOnly: true, cwd: dir })],
          write: false,
        })

        expect(bundleOf(output)).toMatchSnapshot()

        const workdir = await createWorkdir()
        await writeBundle(workdir, output)
        await copyFile(
          path.join(dir, 'consumer.ts'),
          path.join(workdir, 'consumer.ts'),
        )
        await writeExternalPackage(workdir)

        expect(diagnostics(path.join(workdir, 'consumer.ts'))).toEqual([])
      },
      testTimeout,
    )
  }
})
