// The sources of every world, in one registry: the Sources panel (src/sources-panel.js),
// the list_sources tool (webmcp-world.js) and the credit strip under a capture read it.
// A world declares the ids it uses at the current view with declareSources(world, ids);
// WORLD_SOURCES gives each world's base set. Place layers add their own source from
// their manifest (placeLayerSources). Licence checks and the clauses followed:
// docs/sources-and-credits-20261214.md.

const ODBL = { name: 'ODbL 1.0', url: 'https://opendatacommons.org/licenses/odbl/1-0/' }
const OGL3 = { name: 'Open Government Licence v3.0', url: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/' }
const CCBY4 = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }

/**
 * id -> { name, provides, licence: { name, url }, attribution, homepage, visible? }.
 * visible: the short text that must stay on screen without interaction (with its url),
 * only where a cited clause asks for it (docs/sources-and-credits-20261214.md, section 3).
 */
export const SOURCES = Object.freeze({
  'ict-facekit': {
    name: 'ICT-FaceKit light',
    provides: 'Head geometry, shape variation and teeth for Ana’s moving face.',
    licence: { name: 'MIT', url: './ICT-FaceKit-LICENSE.txt' },
    attribution: '© 2020 USC Institute for Creative Technologies',
    homepage: 'https://github.com/ICT-VGL/ICT-FaceKit',
  },
  bodyparts3d: {
    name: 'BodyParts3D 4.0',
    provides: 'Ana’s bones, joints, muscles and tendons, fitted to her body and face, and the thickness of the fat over them. The broad muscle of the back is made by us.',
    licence: CCBY4,
    attribution: 'BodyParts3D, © The Database Center for Life Science, licensed under CC Attribution 4.0 International. Selected, simplified, fitted to Ana and changed to a distance field.',
    homepage: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html',
  },
  'ana-kana': {
    name: 'Free 018 Kana Walk · ddd',
    provides: 'Ana’s base scan. New face treatment, pose and flight suit.',
    licence: CCBY4,
    attribution: 'Free 018 Kana Walk by ddd, adapted for Lucid Goose (CC BY 4.0).',
    homepage: 'https://sketchfab.com/3d-models/free-018-kana-walk-f465652729944a66aed790cd88fa0b0f',
  },
  osm: {
    name: 'OpenStreetMap',
    provides: 'Building outlines, roads, water, parks and place names',
    licence: ODBL,
    attribution: '© OpenStreetMap contributors',
    homepage: 'https://www.openstreetmap.org/copyright',
    visible: { text: '© OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' },
  },
  overture: {
    name: 'Overture Maps Foundation',
    provides: 'Building and road records outside the Docklands model',
    licence: ODBL,
    attribution: '© Overture Maps Foundation',
    homepage: 'https://docs.overturemaps.org/attribution/',
  },
  'microsoft-buildings': {
    name: 'Microsoft Global ML Building Footprints',
    provides: 'Building outlines and heights where OpenStreetMap has none',
    licence: ODBL,
    attribution: '© Microsoft (Global ML Building Footprints, ODbL 1.0)',
    homepage: 'https://github.com/microsoft/GlobalMLBuildingFootprints',
  },
  'ghs-built-h': {
    name: 'GHS-BUILT-H R2023A, Global Human Settlement Layer',
    provides: 'Average building heights where no other height is known',
    licence: CCBY4,
    attribution: 'GHS-BUILT-H R2023A © European Union, 1995-2026, JRC (Pesaresi M., Politis P. 2023). Heights resampled to buildings.',
    homepage: 'https://human-settlement.emergency.copernicus.eu/',
  },
  'ea-lidar': {
    name: 'Environment Agency LiDAR Composite DTM and First Return DSM, 1 m',
    provides: 'Building heights in the Docklands model',
    licence: OGL3,
    attribution: '© Environment Agency copyright and/or database right. Contains public sector information licensed under the Open Government Licence v3.0.',
    homepage: 'https://environment.data.gov.uk/survey',
  },
  'ea-aerial': {
    name: 'Environment Agency vertical aerial photography 2007-08',
    provides: 'The ground image of the Docklands model (3 m mosaic)',
    licence: OGL3,
    attribution: '© Environment Agency copyright and/or database right. Contains public sector information licensed under the Open Government Licence v3.0.',
    homepage: 'https://environment.data.gov.uk/survey',
  },
  'copernicus-glo90': {
    name: 'Copernicus DEM GLO-90',
    provides: 'Terrain heights round the testbeds, and Stromboli (public/terrain/stromboli/, built here by scripts/build-dem-region.mjs from the same COGs with the same method)',
    licence: { name: 'Copernicus DEM licence (GLO-90 public instance)', url: 'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM' },
    attribution: 'Copernicus DEM GLO-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved. Box means resampled by Moglob (Stromboli: by Lucid Goose).',
    homepage: 'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM',
  },
  egm96: {
    name: 'EGM96 geoid (NGA)',
    provides: 'The geoid that turns heights above sea level into heights on the globe',
    licence: { name: 'Public domain (US Government work)', url: null },
    attribution: 'EGM96 geoid, National Geospatial-Intelligence Agency.',
    homepage: 'https://cdn.proj.org/us_nga_egm96_15.tif',
  },
  etopo2022: {
    name: 'ETOPO 2022 (NOAA NCEI)',
    provides: 'World relief where no terrain tile is loaded',
    licence: { name: 'Public domain (US Government work)', url: null },
    attribution: 'NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. doi:10.25921/fd45-gt74',
    homepage: 'https://www.ncei.noaa.gov/products/etopo-global-relief-model',
  },
  moglob: {
    name: 'Moglob',
    provides: 'Building cells, roads and terrain tiles built from the sources listed here',
    licence: ODBL,
    attribution: 'Moglob cells (moglob-1.1, moglob-1.2): © OpenStreetMap contributors, Overture Maps Foundation, Microsoft (ODbL 1.0); heights GHS-BUILT-H © European Union, JRC (CC BY 4.0).',
    homepage: 'https://github.com/moglob',
  },
  londat: {
    name: 'londat Docklands model',
    provides: 'The Docklands buildings, water, quays and ground image',
    licence: ODBL,
    attribution: 'Docklands model by danbri/londat (3 October 2026 export), from © OpenStreetMap contributors (ODbL 1.0) and Environment Agency data (OGL v3.0).',
    homepage: 'https://github.com/danbri/londat/blob/main/cwplans/DATA-REGISTER.md',
  },
  'osm-building-use': {
    name: 'OpenStreetMap building use and floors (via londat)',
    provides:
      'Night windows: the use of each Docklands model building (building=*, a shop or amenity in or on the outline) and its floor count (building:levels), per building',
    licence: ODBL,
    attribution:
      '© OpenStreetMap contributors (ODbL 1.0): building, building:levels, shop and amenity tags, joined to the Docklands model by danbri/londat (building-keys.json, materials.json); public/london/night-use.json.',
    homepage: 'https://github.com/danbri/londat/blob/main/cwplans/DATA-REGISTER.md',
  },
  wikidata: {
    name: 'Wikidata',
    provides: 'Landmark facts',
    licence: { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
    attribution: 'Landmark facts and the floor counts of a few Canary Wharf towers (P1101) from Wikidata (CC0), via londat.',
    homepage: 'https://www.wikidata.org/',
  },
  ostn15: {
    name: 'OSTN15 transformation (Ordnance Survey)',
    provides: 'The grid to map coordinate transformation of the Docklands model',
    licence: { name: 'Free to use as published by OS; licence text not yet recorded', url: null },
    attribution: 'OSTN15 transformation © Ordnance Survey.',
    homepage: 'https://cdn.proj.org/uk_os_OSTN15_NTv2_OSGBtoETRS.tif',
  },
  'kiel-garden': {
    name: 'Botanical Garden Kiel, Victoria House (Simon Bethke)',
    provides: 'Fern, vine, hedge, canopy and pond splat stamps',
    licence: CCBY4,
    attribution: 'Botanical Garden Kiel, Victoria House · Simon Bethke · CC BY 4.0. Cropped, decimated and converted to .splat.',
    homepage: 'https://superspl.at/scene/6f697c4d',
  },
  lam: {
    name: 'aigc3d LAM',
    provides: 'Synthetic Gaussian faces',
    licence: { name: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0' },
    attribution: 'Synthetic faces made with aigc3d LAM (Apache 2.0) from synthetic StyleGAN2 faces.',
    homepage: 'https://github.com/aigc3d/LAM_WebRender',
  },
  'fox-calls': {
    name: 'Rufe nachts im Wald (Rabe19, Wikimedia Commons)',
    provides: 'Fox calls',
    licence: { name: 'Copyrighted free use', url: 'https://commons.wikimedia.org/w/index.php?title=File:Rufe_nachts_im_Wald.ogg&oldid=1161339592' },
    attribution: 'Rufe nachts im Wald, Rabe19, 2014, via Wikimedia Commons. Extracts filtered and levelled.',
    homepage: 'https://commons.wikimedia.org/wiki/File:Rufe_nachts_im_Wald.ogg',
  },
  'corvid-calls': {
    name: 'Crow and raven recordings (Wikimedia Commons)',
    provides: 'Rook flock voices',
    licence: { name: 'Public domain', url: 'https://commons.wikimedia.org/wiki/File:American_Crow.ogg' },
    attribution: 'American Crow, G McGrane, 2004; Common Raven, Grand Teton National Park, National Park Service, 2002. No endorsement implied.',
    homepage: 'https://commons.wikimedia.org/wiki/File:Common_Raven_Grand_Teton_National_Park.ogg',
  },
  'iau-titan': {
    name: 'IAU names of Titan features',
    provides: 'Region names on Titan; the region layout follows Cassini maps',
    licence: { name: 'Names used as facts; no data copied', url: null },
    attribution: 'Titan feature names: IAU Working Group for Planetary System Nomenclature. Coordinates IAU_2015:60600.',
    homepage: 'https://planetarynames.wr.usgs.gov/',
  },
  'drift-city': {
    name: 'Drift City',
    provides: 'The city and its landscape, procedural',
    licence: { name: 'Made in this project', url: null },
    attribution: 'Drift City, procedural, from drift-city/ in danbri/glitchcan-minigam.',
    homepage: 'https://github.com/danbri/glitchcan-minigam/tree/master/drift-city',
  },
  'lucid-goose': {
    name: 'Lucid Goose',
    provides: 'Procedural scene, models and animation',
    licence: { name: 'Made in this project', url: null },
    attribution: 'Made in Lucid Goose (danbri/glitchcan-minigam).',
    homepage: 'https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose',
  },
  'goose-vehicles': {
    name: 'Cab and robotaxi models (Lucid Goose)',
    provides: 'The yellow cabs in Moglob and the robotaxis of Titan, built in code',
    licence: { name: 'Made in this project', url: null },
    attribution: 'Cab and robotaxi models built in code in Lucid Goose (engine/vehicle-model.js): generic shapes, no maker\'s design, badge, wordmark or licence number.',
    homepage: 'https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/vehicles-20261215.md',
  },
  software: {
    name: 'three.js, cannon-es, Lucide and other software',
    provides: 'Rendering, physics and icons',
    licence: { name: 'MIT, ISC and others (third-party notices)', url: './third-party.txt' },
    attribution: 'Notices for the software in this page: third-party notices.',
    homepage: './third-party.txt',
  },
})

/** The base sources of each world (its id in worlds/index.js). */
export const WORLD_SOURCES = Object.freeze({
  titan: ['lucid-goose'],
  atlas: ['drift-city', 'iau-titan', 'lucid-goose'],
  orchard: ['lucid-goose', 'ana-kana', 'ict-facekit'],
  ana: ['lucid-goose', 'ana-kana', 'ict-facekit', 'bodyparts3d'],
  orchid: ['drift-city', 'lucid-goose', 'ana-kana'],
  thames: ['londat', 'osm', 'osm-building-use', 'lucid-goose'],
  london: ['londat', 'osm', 'osm-building-use', 'ea-lidar', 'ea-aerial', 'ostn15', 'wikidata'],
  moglob: ['moglob', 'osm', 'osm-building-use', 'overture', 'microsoft-buildings', 'ghs-built-h', 'londat', 'ea-lidar', 'ea-aerial'],
  titancity: ['drift-city', 'iau-titan'],
  rig: ['lucid-goose'],
  dragon: ['lucid-goose'],
  donkey: ['lucid-goose'],
  loris: ['lucid-goose'],
  frontier: ['lucid-goose'],
  splats: ['kiel-garden', 'lam', 'lucid-goose'],
  drift: ['lucid-goose'],
  rookstorm: ['londat', 'osm', 'corvid-calls'],
  expedition: ['drift-city', 'iau-titan', 'lam'],
})

/** Add source ids that a world uses at the current view (terrain, trees and the like). */
export function declareSources(world, ids) {
  world.sourceIds ??= new Set()
  for (const id of ids) {
    if (!SOURCES[id]) throw Error('unknown source ' + id)
    world.sourceIds.add(id)
  }
  world.revision = (world.revision ?? 0) + 1
}

/**
 * A place layer as a source, from its manifest: its own name, credit and licence.
 * No licence recorded -> "licence to be confirmed by the owner" (never invented).
 */
export function placeLayerSource(layer) {
  const statuses = [...new Set((layer.items ?? []).map((i) => i.status).filter((s) => s && s !== 'existing'))]
  return {
    id: 'place:' + layer.id,
    name: layer.label ?? layer.id,
    provides: 'Models and places in this layer' + (statuses.length ? ' (' + statuses.join(', ') + ')' : ''),
    status: statuses,
    note: layer.note ?? null,
    licence: { name: layer.licence ?? 'Licence to be confirmed by the owner', url: /^https?:/.test(layer.licence ?? '') ? layer.licence : null },
    attribution: layer.credit ?? null,
    homepage: layer.source ?? layer.url ?? null,
  }
}

/** The sources of a world at its current view, in registry order, then its place layers. */
export function sourcesOf(world, presetId = world?.worldId ?? world?.preset?.id) {
  const ids = new Set([...(WORLD_SOURCES[presetId] ?? ['lucid-goose']), ...(world?.sourceIds ?? [])])
  ids.add('software')
  const list = Object.keys(SOURCES)
    .filter((id) => ids.has(id))
    .map((id) => ({ id, ...SOURCES[id] }))
  for (const layer of world?.placeLayers?.list?.() ?? [])
    if (layer.on && !layer.error)
      list.push(
        placeLayerSource({
          id: layer.id,
          label: layer.label,
          note: layer.note,
          licence: layer.licence,
          source: layer.source,
          url: layer.url,
          credit: layer.credit_text,
          items: (layer.statuses ?? []).map((status) => ({ status })),
        }),
      )
  return list
}

/** The minimum text that a cited clause asks to keep on screen, with its link. */
export function visibleCredits(list) {
  return list.filter((s) => s.visible).map((s) => s.visible)
}

/** One short line for a capture or print margin: the attribution of each source. */
export function creditStrip(list) {
  return list
    .filter((s) => s.id !== 'software' && s.id !== 'lucid-goose')
    .map((s) => s.attribution ?? s.name)
    .join(' · ')
}
