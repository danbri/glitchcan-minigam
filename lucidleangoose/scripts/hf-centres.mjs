// Recipes from the log of hf-search.sh: the last centre of each search, and the mean of its last centres.
//   node scripts/hf-centres.mjs <log> <folder> <last n> "<seed> <start.json>"...
import {readFileSync,writeFileSync} from 'node:fs'
const [, ,log,folder,n,...searches]=process.argv,lines=readFileSync(log,'utf8').split('\n')
for(const s of searches){
  const [seed,start]=s.split(' '),{gains}=JSON.parse(readFileSync(start))
  const rows=lines.filter(l=>l.startsWith(seed+' gen ')&&l.endsWith('}')).map(l=>({g:+l.split(' ')[2],c:JSON.parse(l.slice(l.lastIndexOf('{')))}))
  const late=rows.slice(-n),keys=Object.keys(late[0].c),save=(name,from,c)=>writeFileSync(`${folder}/${name}.json`,JSON.stringify({from,gains:{...gains,...c}},null,1))
  save('last-'+seed,`centre of generation ${late.at(-1).g}`,late.at(-1).c)
  save('mean-'+seed,`mean of the centres of generations ${late[0].g} to ${late.at(-1).g}`,Object.fromEntries(keys.map(k=>[k,+(late.reduce((a,r)=>a+r.c[k],0)/late.length).toFixed(4)])))
  console.log(seed,late[0].g,late.at(-1).g)
}
