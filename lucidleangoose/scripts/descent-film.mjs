// CHROMIUM=/usr/bin/chromium node scripts/descent-film.mjs [--proof]
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { drawDescent } from '../docs/studies/05-figures/descent-draw.js'
import { plateFilm } from './plate-film.mjs'

// The interactive plate also has a fourth case added after the cinema cut.
const data = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/descent.json',import.meta.url)))
const clips = [158,75,166].map(seed=>data.find(c=>c.seed===seed))
assert.ok(clips.every(Boolean))
const schedule = clips.flatMap(({hz},i)=>Array.from({length:240},(_,n)=>[i,Math.floor((n%120)*hz/120),n>=120]))
await plateFilm({name:'descent',draw:drawDescent,clips,schedule,width:1280,height:1000,
  proofs:[0,56,60,175,180,238,296,417,540,660],poster:56})
