import {validateBundle} from '../_shared/knowledge.ts';
const url=Deno.env.get('SUPABASE_URL')||'',svc=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const reply=(s:number,status:string)=>Response.json({status},{status:s});
Deno.serve(async req=>{
 if(req.method!=='POST')return reply(405,'method');
 const secret=Deno.env.get('NEXUS_KNOWLEDGE_INGEST_SECRET')||'';
 if(secret.length<64||!url||!svc)return reply(503,'configuration');
 const stamp=req.headers.get('x-nexus-timestamp')||'',signature=req.headers.get('x-nexus-signature')||'';
 if(!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>300000||!/^[a-f0-9]{64}$/.test(signature))return reply(401,'unauthorized');
 try{
  const reader=req.body?.getReader();if(!reader)return reply(400,'body');
  const chunks=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>1500000){await reader.cancel();return reply(413,'size')}chunks.push(value)}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const sig=Uint8Array.from(signature.match(/../g)!,s=>parseInt(s,16));
  if(!await crypto.subtle.verify('HMAC',key,sig,enc.encode(stamp+'.'+raw)))return reply(401,'unauthorized');
  const x=validateBundle(JSON.parse(raw));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const r=await fetch(url+'/rest/v1/rpc/nexus_ingest_knowledge',{method:'POST',headers:{apikey:svc,Authorization:'Bearer '+svc,'Content-Type':'application/json'},body:JSON.stringify({p_id:hash,p_commit:x.commit,p_ref:x.ref,p_label:x.label,p_records:x.records})});
  if(!r.ok)return reply(503,'storage');
  return reply(200,'candidate_stored');
 }catch{return reply(400,'invalid_bundle')}
});
