// Node 20+. Editorial-only Wikimedia search/import. No runtime fetch of arbitrary URLs.
import {readFile,writeFile,mkdir,rename,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const LIMIT=5*1024*1024;
const META_LIMIT=1024*1024;
export const trusted=(raw,host)=>{try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname===host&&!u.port&&!u.username&&!u.password}catch{return false}};
const plain=x=>String(x??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,400);
export function metadata(p){
 const i=p?.imageinfo?.[0],m=i?.extmetadata||{},license=plain(m.LicenseShortName?.value);
 if(!i||!['Public domain','CC0','CC0 1.0','CC BY 4.0'].includes(license)||!trusted(i.descriptionurl,'commons.wikimedia.org')||!trusted(i.url,'upload.wikimedia.org'))return null;
 const artist=plain(m.Artist?.value),licenseUrl=m.LicenseUrl?.value||'';
 if(license==='CC BY 4.0'&&(!artist||licenseUrl!=='https://creativecommons.org/licenses/by/4.0/'))return null;
 if(!['image/jpeg','image/png','image/webp'].includes(i.mime)||!Number.isFinite(i.size)||i.size>LIMIT||!Number.isFinite(i.width)||!Number.isFinite(i.height)||i.width<64||i.height<64||i.width*i.height>16000000)return null;
 return {title:p.title,source:i.descriptionurl,url:i.url,artist,license,licenseUrl:trusted(licenseUrl,'creativecommons.org')?licenseUrl:'',mime:i.mime,bytes:i.size,width:i.width,height:i.height};
}
export function sniff(b){if(b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'image/webp';return ''}
async function bytes(url,host,limit){
 if(!trusted(url,host))throw Error('Unapproved source origin');
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'NEXUS-Net-Editorial/1.0 (https://github.com/kingnigeria/NEXUS-Net)'}});
 if(!r.ok||Number(r.headers.get('content-length')||0)>limit)throw Error('Source unavailable or oversized');
 const reader=r.body.getReader(),chunks=[];let n=0;try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>limit)throw Error('Source exceeds byte limit');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}
 return {buffer:Buffer.concat(chunks),type:r.headers.get('content-type')?.split(';')[0]};
}
async function query(params){
 const u=new URL('https://commons.wikimedia.org/w/api.php');for(const [k,v] of Object.entries({action:'query',format:'json',formatversion:'2',prop:'imageinfo',iiprop:'url|size|mime|extmetadata',...params}))u.searchParams.set(k,v);
 const {buffer}=await bytes(u.href,'commons.wikimedia.org',META_LIMIT);return (JSON.parse(buffer.toString('utf8')).query?.pages||[]).map(metadata).filter(Boolean)
}
async function main(){
 const [mode,arg,approval]=process.argv.slice(2);if(!arg||arg.length>180)throw Error('Usage: search "query" | import "File:exact title.jpg" --approve');
 if(mode==='search'){console.log(JSON.stringify(await query({generator:'search',gsrsearch:arg,gsrnamespace:'6',gsrlimit:'12'}),null,2));return}
 if(mode!=='import'||approval!=='--approve'||!arg.startsWith('File:'))throw Error('Review the exact file page and license first; import requires --approve.');
 const result=await query({titles:arg});if(result.length!==1)throw Error('No eligible exact file.');
 const m=result[0],{buffer,type}=await bytes(m.url,'upload.wikimedia.org',LIMIT);
 if(type!==m.mime||sniff(buffer)!==m.mime||buffer.length!==m.bytes)throw Error('Downloaded type/length differs from source metadata');
 const hash=createHash('sha256').update(buffer).digest('hex'),key='ext_'+hash.slice(0,20),ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[m.mime];
 const path='assets/media/external/'+key+'.'+ext,manifestPath=resolve(ROOT,'assets.js'),raw=await readFile(manifestPath,'utf8'),manifest=JSON.parse(raw.trim().replace(/^const assets\s*=\s*/, '').replace(/;$/,''));
 if(manifest.media[key]){console.log('Already imported: '+key);return}
 if(Object.keys(manifest.provenance||{}).length>=200)throw Error('Editorial catalog limit reached');
 manifest.provenance??={};manifest.media[key]=path;manifest.provenance[key]={title:m.title,source:m.source,artist:m.artist,license:m.license,licenseUrl:m.licenseUrl,sha256:hash,importedAt:new Date().toISOString(),modifications:'none; composites may crop or overlay'};
 await mkdir(resolve(ROOT,'assets/media/external'),{recursive:true});
 const tmp=manifestPath+'.external-tmp';await writeFile(resolve(ROOT,path),buffer,{flag:'wx'});
 try{await writeFile(tmp,'const assets = '+JSON.stringify(manifest,null,2)+';\n',{flag:'wx'});await rename(tmp,manifestPath)}catch(e){await unlink(resolve(ROOT,path)).catch(()=>{});await unlink(tmp).catch(()=>{});throw e}
 console.log(JSON.stringify({key,path,provenance:manifest.provenance[key]},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
