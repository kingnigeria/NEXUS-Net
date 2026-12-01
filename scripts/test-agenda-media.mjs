import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {metadata,sniff,trusted} from './import-community-media.mjs';
import {imageOutput} from './community-fanart.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const parse=s=>JSON.parse(s.trim().replace(/^const (?:assets|threads)\s*=\s*/,'').replace(/;$/,''));
const assets=parse(read('assets.js')),threads=parse(read('community.js'));
const window={},document={createElement:()=>({}),head:{appendChild(){}}};
const sandbox={window,document,console};
for(const f of ['meme-studio.js','ambient.js','account.js','cloud.js'])runInNewContext(read(f),sandbox);
const {NexusMemeStudio:studio}=window;
const recipe={kind:'layers',palette:'paper',items:[{art:'Renault',caption:'<img onerror=evil()>',x:50,y:50,w:60,h:70,fit:'circle',zoom:1.5}]};
test('layers escape text and enforce geometry',()=>{
 assert(studio.valid(recipe,assets));assert(studio.render(recipe,assets).includes('&lt;img onerror=evil()&gt;'));
 for(const [k,v] of [['x','0;position:fixed'],['zoom',Infinity],['w',101],['rotate',46],['fit','evil']])assert(!studio.valid({...recipe,items:[{...recipe.items[0],[k]:v}]},assets));
 assert(!studio.valid({...recipe,palette:'url(evil)'},assets));assert(!studio.valid({...recipe,items:[{...recipe.items[0],art:'https://example.invalid'}]},assets));
});
test('archive unique IDs and all visual recipes render',()=>{
 const seen=new Set();const check=x=>{if(x.memeRecipe){assert(studio.valid(x.memeRecipe,assets));assert(studio.render(x.memeRecipe,assets))}};
 function walk(cs){for(const c of cs||[]){assert(!seen.has(c.id));seen.add(c.id);check(c);walk(c.replies)}}
 for(const t of threads){check(t);walk(t.comments)}
});
test('ambient and private import retain layer recipes and prevent duplicate import',()=>{
 const ts=[{author:'Test',comments:[]}],row={id:111,created_at:'2026-12-01T06:42:00Z',content:{post:{title:'Test',body:'',memeRecipe:recipe,comments:[{user:'Test',body:'',memeRecipe:recipe,parent:-1},{user:'Other',body:'',memeRecipe:recipe,parent:0}]},followupRef:'0',followups:[{user:'Other',body:'',memeRecipe:recipe,parentId:null}]}};
 assert.equal(window.NexusAmbient.apply(ts,[row]),4);assert.equal(ts[1].comments[0].replies[0].memeRecipe.items[0].zoom,1.5);assert.equal(window.NexusAmbient.apply(ts,[row]),0);
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},acc=window.NexusLocalAccount.create({threads:ts,assets,storage,now:()=>1796107320000});
 const comment=acc.add(0,'owner comment',null),pack={format:'nexus-net-responses-v1',accountId:acc.state.accountId,responses:[{id:'test-layer',targetId:String(comment.id),user:'CasinoMain',main:'Renault',body:'',score:0,memeRecipe:recipe}]};
 assert.equal(acc.importResponses(pack),1);const reply=acc.state.comments.find(x=>x.comment.simulated).comment;
 assert.equal(reply.memeRecipe.items[0].zoom,1.5);assert.equal(reply.memeRecipe.palette,'paper');assert.equal(reply.score,0);assert.equal(acc.importResponses(pack),0);
});
test('cloud poll UI hides results before vote, rejects mismatched options, and restores cloud tally',async()=>{
 const html=read('index.html'),state=html.slice(html.indexOf('const pollState='),html.indexOf('const account=NexusLocalAccount.create')),panel=html.slice(html.indexOf('function pollPanel('),html.indexOf('function post(t,i,full'));
 const t={poll:['A','B']};let voted=false,mismatch=false,calls=0;
 const cloud={user:{id:'fixture'},poll:async(ref,opt)=>{calls++;assert.equal(ref,'local-ambient-1');if(opt!==null)voted=true;return {options:mismatch?['bad','wrong']:t.poll,selected:voted?1:null,...(voted?{counts:[3,7],simulated:9,accounts:1}:{})}}};
 const ctx={threads:[t],account:{ref:()=> 'local-ambient-1'},cloud,page:'feed',active:0,document:{querySelector:()=>null},queueMicrotask,esc:x=>String(x),console};
 runInNewContext(state+panel+'\nthis.panel=pollPanel;this.request=requestPoll;this.state=pollState;',ctx);
 await ctx.request(0);assert(!ctx.panel(t,0).includes('70%'));assert(ctx.panel(t,0).includes('Vote to reveal'));
 await ctx.request(0,1);assert(ctx.panel(t,0).includes('70%'));assert(ctx.panel(t,0).includes('9 fictional community votes'));
 ctx.state.clear();await ctx.request(0);assert(ctx.panel(t,0).includes('70%'));
 mismatch=true;await ctx.request(0);assert(ctx.panel(t,0).includes('options differ'));assert.equal(calls,4);
 cloud.user=null;assert(ctx.panel(t,0).includes('Sign in to vote'));
});
test('media importer rejects unsupported licenses and origins; generated output rejects fake/multiple images',()=>{
 const p={title:'File:Example.png',imageinfo:[{descriptionurl:'https://commons.wikimedia.org/wiki/File:Example.png',url:'https://upload.wikimedia.org/wikipedia/commons/a/a1/Example.png',mime:'image/png',size:1024,width:100,height:100,extmetadata:{LicenseShortName:{value:'CC BY 4.0'},Artist:{value:'Artist'},LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'}}}]};
 assert(metadata(p));assert(!trusted('https://upload.wikimedia.org.evil.example/image','upload.wikimedia.org'));p.imageinfo[0].extmetadata.LicenseShortName.value='All rights reserved';assert.equal(metadata(p),null);
 const png=Buffer.from([137,80,78,71,13,10,26,10]);assert.equal(sniff(png),'image/png');
 const item={type:'image',data:png.toString('base64'),mime_type:'image/png'};
 assert.equal(imageOutput({steps:[{type:'model_output',content:[item]}]}).m,'image/png');
 assert.throws(()=>imageOutput({steps:[{type:'model_output',content:[item,item]}]}));
 assert.throws(()=>imageOutput({steps:[{type:'model_output',content:[{...item,data:'dGVzdA=='}]}]}));
});
