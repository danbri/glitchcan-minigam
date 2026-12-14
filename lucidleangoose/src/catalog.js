import contents from './lucid-toc.json' with { type: 'json' }

// The source index includes a recent-changes section, with several duplicates.
// Keep its unique items, but group by the more specific categories.
const scenes = new Map()
const clean = (text) =>
  text
    .replace(/^[^a-zA-Z]+/u, '')
    .replace(/[^a-zA-Z0-9)]+$/u, '')
    .trim()
for (const section of contents.categories) {
  for (const item of section.scenes) {
    const category = section.id === 'recent' ? 'Physics' : clean(section.title)
    const { path } = item
    const slug = path.slice(0, -5)
    scenes.set(path, {
      path,
      slug,
      category,
      title: clean(item.title),
      subtitle: item.subtitle?.split(' [')[0] ?? '',
    })
  }
}
const featured = [
  'ablation/whale-parametric-v3',
  'nature/sunflower',
  'creatures/pink-elephant',
  'physics/chunky-walk',
  'creatures/draggo4',
  'ships/cobra-mk3',
  'nature/poppy-field',
  'creatures/wolf',
  'anim/expressions',
  'csg/chunky-parametric',
  'physics/bouncing-balls',
  'fx/alien-planet',
]
const rank = (item) => (featured.includes(item.slug) ? featured.indexOf(item.slug) : featured.length)
export const catalog = [...scenes.values()].sort((a, b) => rank(a) - rank(b))
export const byHash = new Map(
  catalog.flatMap((entry) => [
    ['#lucid/' + entry.slug, entry],
    ['#' + entry.slug.replace('/', '.'), entry],
  ]),
)
