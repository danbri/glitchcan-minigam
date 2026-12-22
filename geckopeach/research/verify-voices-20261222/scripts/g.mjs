import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const S=JSON.parse(readFileSync('conf.json'))
const r=(root,v,k,t)=>{spawnSync('node',[root+'/geckopeach/research/loss-20261221/scripts/worker.mjs'],{input:JSON.stringify({cmd:'render',out:'/dev/shm/advg.f32',text:t,voice:v,seed:7,knobs:k})+'\n'});return createHash('sha1').update(readFileSync('/dev/shm/advg.f32')).digest('hex')}
for(const v of['woman','boy','girl']){const G=JSON.parse(readFileSync(`wip/geckopeach/research/voices-20261222/confirm-${v}.json`)).G;let e=0;for(const i of[3,20,40,60])e+=r('wip',v,G,S[i])===r('old',v,{},S[i]);console.log(v,'judged G = landed G',e,'/4')}
