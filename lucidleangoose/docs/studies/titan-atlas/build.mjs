// Run from lucidleangoose after npm run verify:lean.
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
const dir = 'docs/studies/titan-atlas'
const license = await readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8')
const options = {
  entryPoints: [dir + '/main.js'],
  bundle: true,
  define: { 'import.meta.env.BASE_URL': "'../../../'" },
  target: 'es2020',
  minify: true,
  // Escape newlines in imported shader strings, keeping their exact source.
  supported: { 'template-literal': false },
  banner: {
    js:
      '/*! Lucid Goose · Titan Atlas. Source and checks at https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/docs/studies/titan-atlas\nComponents from three.js\n' +
      license +
      '*/',
  },
  outfile: dir + '/atlas.js',
}
for (const entry of ['main', 'wharf']) {
  const target = entry === 'main' ? 'atlas' : 'thames'
  options.entryPoints = [dir + '/' + entry + '.js']
  options.outfile = dir + '/' + target + '.js'
  if (process.argv.includes('--check')) {
    const result = await build({ ...options, write: false })
    if (!(await readFile(options.outfile)).equals(result.outputFiles[0].contents)) {
      throw Error('Stale Titan study. Run node ' + dir + '/build.mjs')
    }
  } else await build(options)
}
