// Where the data files of a person are. A study page takes them from beside its modules. The Lucid Goose app is one bundle, so it gives its own addresses
// here (src/engine/ana/files.js) before it loads a person.
export const files = {}
export const at = (name, base) => files[name.split('?')[0].split('/').pop()] ?? new URL(name, base)
