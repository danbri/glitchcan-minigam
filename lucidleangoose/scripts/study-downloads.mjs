// Run with Node. The archive uses Python 3's standard library.
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const studies = new URL('../docs/studies/', import.meta.url)
export const films = [
  { page: '02-metal/index.html', file: 'lamp.mp4', name: 'metal-moving-light.mp4' },
  { page: '02-metal/index.html', file: 'turn.mp4', name: 'metal-enamel-turntable.mp4' },
  { page: '03-hand/index.html', file: 'rolling/plant.mp4', name: 'crumble-hand-plant.mp4' },
  { page: '05-figures/index.html', file: 'lift.mp4', name: 'figures-arm-lift.mp4' },
  { page: '05-figures/shadows.html', file: 'reply.mp4', name: 'figures-reply.mp4' },
]

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  execFileSync('python3', ['-c', `
import io
import json
from pathlib import Path
import sys
from zipfile import ZIP_STORED, ZipFile, ZipInfo

studies = Path(sys.argv[1])
output = studies / 'picture-house' / 'lucid-goose-films.zip'
archive_bytes = io.BytesIO()
with ZipFile(archive_bytes, 'w') as archive:
    for film in json.loads(sys.argv[2]):
        source = studies / Path(film['page']).parent / film['file']
        entry = ZipInfo(film['name'], date_time=(1980, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, source.read_bytes(), compress_type=ZIP_STORED)

with ZipFile(archive_bytes) as archive:
    for film in json.loads(sys.argv[2]):
        source = studies / Path(film['page']).parent / film['file']
        if archive.read(film['name']) != source.read_bytes():
            raise ValueError(f"Archive bytes differ from {source}")
        print(f"Verified {film['name']}")

output.parent.mkdir(parents=True, exist_ok=True)
output.write_bytes(archive_bytes.getvalue())
print(f"Wrote {output.relative_to(studies)} ({output.stat().st_size:,} bytes)")
`, fileURLToPath(studies), JSON.stringify(films)], { stdio: 'inherit' })
}
