// Node 20+. Manual editorial fanart adapter; never called by scheduled generation.
import {readFile,writeFile,mkdir,rename,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {sniff} from './import-community-media.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..'), LIMIT=5*1024*1024;
const hash=b=>createHash('sha256').update(b).digest('hex');
const ext=m=>({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[m];
const readImage=async path=>{if((await stat(path)).size>LIMIT)throw Error('Image exceeds 5 MiB');const b=await readFile(path);const m=sniff(b);if(!ext(m))throw Error('Unsupported raster');return {b,m}};
const manifestPath=resolve(ROOT,'assets.js');
const readManifest=async()=>JSON.parse((await readFile(manifestPath,'utf8')).trim().replace(/^const assets\s*=\s*/,'').replace(/;$/,''));
export function imageOutput(j){
 const images=(j.steps||[]).filter(s=>s.type==='model_output').flatMap(s=>s.content||[]).filter(p=>p.type==='image'&&typeof p.data==='string');
 if(images.length!==1)throw Error('Expected exactly one final image; no retry performed');
 const i=images[0];if(i.data.length>Math.ceil(LIMIT*4/3)+16)throw Error('Image exceeds byte limit');
 const b=Buffer.from(i.data,'base64'),m=sniff(b);if(!ext(m)||b.length>LIMIT||(i.mime_type&&i.mime_type!==m))throw Error('Invalid image output');return {b,m};
}
async function generate(promptPath,outputDir,keys){
 if(process.env.NEXUS_IMAGE_ALLOW_PAID!=='yes'||!process.env.NEXUS_IMAGE_API_KEY)throw Error('Paid generation is disabled; explicit paid permission and dedicated image key required');
 const prompt=(await readFile(promptPath,'utf8')).trim();if(!prompt||prompt.length>2400||keys.length>2)throw Error('Invalid prompt or too many references');
 const out=resolve(outputDir);if(out===ROOT||out.startsWith(ROOT+'\\')||out.startsWith(ROOT+'/'))throw Error('Stage generated files outside public repository');
 const a=await readManifest(),input=[{type:'text',text:'Create exactly one original fictional NEXUS fan illustration or meme edit. '+prompt}];
 for(const k of keys){const p=Object.hasOwn(a.media,k)?a.media[k]:Object.hasOwn(a.avatars,k)?a.avatars[k]:null;if(!p||!/^assets\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp)$/.test(p)||p.includes('..')||/^ext_/.test(k))throw Error('Only approved original NEXUS raster references');const {b,m}=await readImage(resolve(ROOT,p));input.push({type:'image',mime_type:m,data:b.toString('base64')})}
 await mkdir(out,{recursive:true});
 // Exclusive attempt marker: prevent accidental retry or duplicate billable call for the same staging folder.
 const attempt=resolve(out,'attempt.json');const model='gemini-3.1-flash-lite-image';
 await writeFile(attempt,JSON.stringify({model,at:new Date().toISOString(),promptHash:hash(prompt),references:keys,paid:true},null,2),{flag:'wx'});
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',redirect:'error',headers:{'x-goog-api-key':process.env.NEXUS_IMAGE_API_KEY,'Content-Type':'application/json','Api-Revision':'2026-05-20'},body:JSON.stringify({model,input,response_format:{type:'image',aspect_ratio:'1:1',image_size:'1K'}}),signal:AbortSignal.timeout(120000)});
 if(!response.ok)throw Error('Image provider HTTP '+response.status+'; no retry performed');
 const j=await response.json(),{b,m}=imageOutput(j),file='fanart.'+ext(m);
 await writeFile(resolve(out,file),b,{flag:'wx'});await writeFile(resolve(out,'result.json'),JSON.stringify({model,sha256:hash(b),file,review:'pending'},null,2),{flag:'wx'});
 console.log('Staged '+file+'; visual and rights review required before import.');
}
async function approve(file,title,provider){
 if(!title||title.length>160||!provider||provider.length>80)throw Error('Supply public title and actual provider name');
 const {b,m}=await readImage(resolve(file)),sha=hash(b),key='gen_'+sha.slice(0,20),path='assets/media/generated/'+key+'.'+ext(m),a=await readManifest();
 if(a.media[key]){console.log('Already imported: '+key);return}
 a.provenance??={};if(Object.keys(a.provenance).length>=200)throw Error('Catalog limit reached');
 a.media[key]=path;a.provenance[key]={sourceType:'generated',title,provider,sha256:sha,importedAt:new Date().toISOString(),review:'owner-approved'};
 await mkdir(resolve(ROOT,'assets/media/generated'),{recursive:true});
 const tmp=manifestPath+'.generated-tmp';await writeFile(resolve(ROOT,path),b,{flag:'wx'});
 try{await writeFile(tmp,'const assets = '+JSON.stringify(a,null,2)+';\n',{flag:'wx'});await rename(tmp,manifestPath)}catch(e){await unlink(resolve(ROOT,path)).catch(()=>{});await unlink(tmp).catch(()=>{});throw e}
 console.log('Approved generated-art key: '+key);
}
async function main(){const [mode,arg,third,fourth,...rest]=process.argv.slice(2);
 if(mode==='generate'&&arg&&third&&fourth==='--allow-paid')return generate(arg,third,rest);
 if(mode==='import'&&arg&&third&&fourth&&rest[0]==='--approve')return approve(arg,third,fourth);
 throw Error('Usage: generate prompt.txt external-stage-dir --allow-paid [reference keys]; import image.png "Public title" "Actual provider" --approve');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
