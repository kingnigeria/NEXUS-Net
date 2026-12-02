function assert(x:unknown,message='assertion'){if(!x)throw Error(message)}
const originalServe=Deno.serve,originalFetch=globalThis.fetch;
let handler:any;
Deno.serve=((h:any)=>{handler=h;return {} as any}) as any;
Deno.env.set('SUPABASE_URL','https://example.supabase.co');Deno.env.set('SUPABASE_SERVICE_ROLE_KEY','test-service');Deno.env.set('NEXUS_KNOWLEDGE_INGEST_SECRET','a'.repeat(64));
await import('../supabase/functions/nexus-knowledge-ingest/index.ts');const ingest=handler;
await import('../supabase/functions/nexus-knowledge-admin/index.ts');const admin=handler;
Deno.serve=originalServe;
const bundle={format:'nexus-knowledge-v1',repository:'kingnigeria/The-Nexus',commit:'b'.repeat(40),ref:'main',label:'Beta 0.2.5 owner review',records:[]};
async function signed(x:any,stamp=String(Date.now())){const body=JSON.stringify(x),enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode('a'.repeat(64)),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(stamp+'.'+body))),b=>b.toString(16).padStart(2,'0')).join('');return new Request('https://local/',{method:'POST',headers:{'x-nexus-timestamp':stamp,'x-nexus-signature':sig},body})}
Deno.test('ingestion authenticates full body, rejects expired/tampered signatures and cannot approve',async()=>{
 const writes:any[]=[];
 globalThis.fetch=(async(url:any,opts:any)=>{assert(String(url).endsWith('/rpc/nexus_ingest_knowledge'));writes.push(JSON.parse(opts.body));return Response.json('stored')}) as any;
 try{
  assert((await ingest(new Request('https://local/',{method:'POST',body:'{}'}))).status===401);
  assert((await ingest(await signed(bundle,String(Date.now()-600000)))).status===401);
  const req=await signed(bundle);assert((await ingest(new Request(req,{body:JSON.stringify({...bundle,label:'tamper'})}))).status===401);
  const r=await ingest(await signed({...bundle,state:'release',approved_by:'attacker'}));assert(r.status===200);
  assert(writes.length===1&&!('state' in writes[0])&&!('approved_by' in writes[0]));
 }finally{globalThis.fetch=originalFetch}
});
Deno.test('admin validates server auth and developer entitlement before querying knowledge',async()=>{
 let entitled=false;const paths:string[]=[];
 globalThis.fetch=(async(url:any,opts:any)=>{paths.push(String(url));if(String(url).endsWith('/auth/v1/user'))return opts.headers.Authorization==='Bearer valid'?Response.json({id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}):new Response('',{status:401});if(String(url).includes('nexus_developer_verifications'))return Response.json(entitled?[{user_id:'owner'}]:[]);return Response.json([])}) as any;
 const req=(body:any,token='valid')=>new Request('https://local/',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify(body)});
 try{
  assert((await admin(req({action:'inspect'},'invalid'))).status===401);
  assert((await admin(req({action:'inspect'}))).status===403);assert(!paths.some(p=>p.includes('nexus_knowledge_versions')));
  entitled=true;
  assert((await admin(req({action:'persona',scope:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',handle:'Reader',profile:{}}))).status===400);
  assert((await admin(req({action:'review',id:'a'.repeat(64),state:'release',confirm:'wrong'}))).status===400);
  assert((await admin(req({action:'inspect'}))).status===200);
 }finally{globalThis.fetch=originalFetch}
});
