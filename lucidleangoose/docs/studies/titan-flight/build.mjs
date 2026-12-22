// Run from lucidleangoose after npm run verify:lean.
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
const dir = 'docs/studies/titan-flight'
const license = await readFile(new URL('../LICENSE', import.meta.resolve('three')), 'utf8')
const options = {
  entryPoints: [dir + '/main.js'],
  bundle: true,
  target: 'es2020',
  minify: true,
  banner: {
    js:
      '/*! Lucid Goose · Aster Vale. Source and checks at https://github.com/danbri/glitchcan-minigam/tree/graphics/sdf-verified/lucidleangoose/docs/studies/titan-flight\nVector3 from three.js\n' +
      license +
      '*/',
  },
  outfile: dir + '/titan.js',
}
if (process.argv.includes('--check')) {
  const result = await build({ ...options, write: false })
  if (!(await readFile(options.outfile)).equals(result.outputFiles[0].contents)) {
    throw Error('Stale Titan study. Run node ' + dir + '/build.mjs')
  }
} else await build(options)
