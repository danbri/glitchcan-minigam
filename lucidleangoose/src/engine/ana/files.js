/** The files of Ana's inside, by name: 'ana-layers.bin', 'ana-flesh.bin', 'ana-head-sdf.bin'. A file that is not in public/characters/ is not in the table, and its layers say "no data". */
const found = import.meta.glob?.('../../../public/characters/ana-*.bin', { query: '?url&no-inline', import: 'default', eager: true }) ?? {}
export const ANA_FILES = Object.freeze(Object.fromEntries(Object.entries(found).map(([path, url]) => [path.split('/').pop(), url])))
