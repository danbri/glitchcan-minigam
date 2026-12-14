import { defineConfig } from 'vite'
import { titanPlugin } from './scripts/expedition.mjs'

export default defineConfig({ base: './', plugins: [titanPlugin()] })
