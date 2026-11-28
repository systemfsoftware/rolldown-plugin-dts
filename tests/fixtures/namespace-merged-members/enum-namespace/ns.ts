export declare enum Mode {
  A = 'a',
  B = 'b',
}

export declare namespace Mode {
  const Default: Mode

  function parse(input: string): Mode

  namespace Extra {
    const enabled: boolean
  }
}
