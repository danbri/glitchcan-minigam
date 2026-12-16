// Flags without a value must also work at the end of a command.
const flags = new Set([
  '--samples', '--no-build', '--compare', '--table', '--census', '--gate',
  '--no-profile', '--verbose', '--refresh-shadow', '--trace-fields', '--trace-anatomy',
])

export function benchArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) out._.push(a)
    else if (flags.has(a)) out[a.slice(2)] = true
    else out[a.slice(2)] = argv[++i]
  }
  return out
}
