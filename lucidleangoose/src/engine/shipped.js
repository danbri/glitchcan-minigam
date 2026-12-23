// Is this a shipped app? SHIPPED=1 at build time: a site for users (production, early access, alpha or beta).
// Not set: development by the owner. Every rule that is only for users asks this file, never the environment itself.
// What depends on it: docs/one-platform.md, "Shipped or in development".
/* global __SHIPPED__ */
export const readShipped = (v) => v === '1' || v === 1 || v === true || v === 'true'
export const SHIPPED = readShipped(typeof __SHIPPED__ !== 'undefined' ? __SHIPPED__ : globalThis.process?.env?.SHIPPED)
