import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { registerHooks } from 'node:module'

const root=fileURLToPath(new URL('../../',import.meta.url))
const script=join(root,'lucidleangoose/scripts/ana-stance-sync.sh')
const run=(cwd,cmd,args,env={})=>execFileSync(cmd,args,{cwd,encoding:'utf8',stdio:'pipe',env:{...process.env,...env}}).trim()
const git=(cwd,...args)=>run(cwd,'git',args)
const policy='lucidleangoose/src/engine/ana/muscle-policy.json'
const viewer='lucidleangoose/src/holosuite/app.js'
const record='lucidleangoose/docs/people-body/proprioception/round-2.json'

test('the trainer pin covers the motor dependency graph and WASM seed',async()=>{
  const paths=new Set(['lucidleangoose/src/engine/ana/controller.wasm'])
  const hooks=registerHooks({resolve(id,ctx,next){
    const result=next(id,ctx)
    if(result.url.startsWith('file:'))paths.add(relative(root,fileURLToPath(result.url)))
    return result
  }})
  try{await import('../src/engine/ana/motor-gpu.js')}finally{hooks.deregister()}
  paths.delete(policy)
  const pinned=run(root,'bash',[script,'engine']).split('\n').map(line=>line.split('\t')[1])
  assert.deepEqual(pinned,[...paths].sort())
})

test('a shallow publisher crosses unrelated commits but stops for stale evidence or bundles',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ana-sync-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const peer=join(dir,'master')
  git(dir,'init','-b','master',peer)
  const configure=cwd=>{
    git(cwd,'config','user.name','Test')
    git(cwd,'config','user.email','ana@example.invalid')
  }
  function commit(cwd,files,msg){
    for(const name of files){
      const path=join(cwd,name)
      mkdirSync(dirname(path),{recursive:true})
      writeFileSync(path,msg)
    }
    git(cwd,'add','.')
    git(cwd,'commit','-m',msg)
  }
  configure(peer)
  commit(peer,[policy,viewer],'initial')
  const remote=join(dir,'origin.git')
  git(dir,'clone','--bare',peer,remote)
  git(peer,'remote','add','origin',remote)
  function publish(changes,winner=false){
    const work=mkdtempSync(join(dir,'runner-'))
    git(dir,'clone','--depth=1','--no-local',remote,work)
    configure(work)
    const sha=git(work,'rev-parse','HEAD')
    const manifest=join(dir,'inputs')
    writeFileSync(manifest,viewer+'\0')
    const output=winner?[record,policy,'ana-preview/holosuite/index.html']:[record]
    commit(work,output,'publish '+sha)
    for(const change of changes)commit(peer,[change],'edit '+change+' '+sha)
    git(peer,'push','origin','master')
    run(work,'bash',[script,'push'],{GITHUB_SHA:sha,ANA_BUILD_INPUTS:manifest})
    assert.equal(git(remote,'rev-parse','master^'),git(peer,'rev-parse','HEAD'))
    assert.equal(git(remote,'show','master:'+record),'publish '+sha)
    git(peer,'pull','--ff-only','origin','master')
  }
  publish(['geckopeach/index.html','lucidleangoose/docs/notes.md',viewer])
  publish(['lucidleangoose/src/worlds/unrelated.js'],true)
  for(const [change,winner] of [[viewer,true],[policy,false],[record,false],
    ['lucidleangoose/src/engine/ana/ctrnn-gpu.js',false],
    ['lucidleangoose/docs/people-body/proprioception/deployed.json',false],
    ['lucidleangoose/docs/people-body/proprioception/round-3.json',false]]){
    assert.throws(()=>publish([change],winner),/Ana inputs or publication files changed/)
    assert.equal(git(remote,'rev-parse','master'),git(peer,'rev-parse','HEAD'))
  }
})
