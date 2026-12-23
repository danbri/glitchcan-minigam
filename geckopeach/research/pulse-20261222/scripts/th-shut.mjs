// Share of the time of each /th/ in which the tract is shut (smallest area under 0.002 cm^2), for eight sentences and four voices.
import { VoiceCore } from '../../../src/tract-core.js'
import { renderText } from '../../../tools/render.mjs'
const T=['He went through the door.','Three men came.','He was thirsty.','I think both things are thin.','The path goes north.','Thank you for nothing, Kathy.','A healthy author gave thought to it.','She had a bath on the fourth.']
let L=[];const sc=VoiceCore.prototype.setControl
VoiceCore.prototype.setControl=function(c){sc.call(this,c);let m=9;for(let i=Math.round(this.n*this.pharynxAt);i<this.n;i++)m=Math.min(m,c.areas[i]);L.push(m);this._d=this.blockLen/this.fs;globalThis.dt=this._d}
for(const v of ['man','woman','boy','girl']){let o=[];for(const t of T){L=[];const s=renderText(t,v,48000,{seed:3}).score.segments;s.forEach((q,i)=>{if(q.p!=='TH')return;const a=Math.floor(q.t0/dt),b=Math.floor(q.t1/dt);let k=0;for(let j=a;j<b;j++)if(L[j]<.002)k++;o.push(`${s[i-1]?.p||'-'}_${s[i+1]?.p||'-'} ${Math.round(100*k/(b-a))}%`)})}console.log(v,o.join(', '))}
