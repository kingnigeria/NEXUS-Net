const assert=(x:unknown,m='assertion')=>{if(!x)throw Error(m)};
let handler:any;const serve=Deno.serve,realFetch=globalThis.fetch;
Deno.serve=((h:any)=>{handler=h;return {} as any}) as any;
Deno.env.set('SUPABASE_URL','https://example.supabase.co');Deno.env.set('SUPABASE_SERVICE_ROLE_KEY','test-service');Deno.env.set('GEMINI_API_KEY','test-gemini');
await import('../supabase/functions/nexus-ambient/index.ts');const ambient=handler;
await import('../supabase/functions/nexus-ai-replies/index.ts');const replies=handler;
Deno.serve=serve;
const uid='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const fact={id:'gremory_basic',category:'combat',title:'Gremory Basic',text:'APPROVED_MECHANICS_SENTINEL Gremory Basic is Physical.',tags:['gremory','combat'],sourcePath:'src/content/characters/gremory/kit.js',sourceHash:'a'.repeat(64),spoiler:0};
async function scenario(isPublic:boolean){
 const calls:string[]=[],prompts:any[]=[],reservations:string[]=[],writes:any[]=[];let personas:any[]=[];
 const state={accountId:'private-account',posts:[{localId:'local-test',localMine:true,title:'Gremory Basic',body:'PRIVATE_ACCOUNT_SENTINEL: Gremory mechanics question',createdAt:Date.now()}],comments:[]};
 globalThis.fetch=(async(input:any,opts:any={})=>{
  const url=String(input),path=url.split('/rest/v1/')[1];calls.push(url);
  if(url.includes('generativelanguage.googleapis.com')){
   const payload=JSON.parse(opts.body);prompts.push(payload);const supplied=JSON.parse(payload.contents[0].parts[0].text);
   const persona=isPublic?supplied.cast[0][0]:supplied.cast[0].user;
   const value=isPublic?{post:{author:persona,title:'Gremory grounded discussion',body:'A discussion of the supplied facts.',comments:[]},followups:[]}:{replies:[{user:persona,body:'Gremory mechanics deserve a careful reading.',score:1,voteDelta:0}]};
   return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(value)}]}}]});
  }
  if(url.includes('raw.githubusercontent.com'))return new Response(url.includes('editorial.js')?'window.NEXUS_EDITORIAL = '+JSON.stringify({gremory:{role:'Gremory',review:'Gremory basic',comments:[]}})+';':'const threads = '+JSON.stringify([{sub:'NexusFandom',title:'Gremory mechanics',body:'Public Gremory question',comments:[]}])+';');
  if(url.endsWith('/auth/v1/user'))return Response.json({id:uid});
  if(path?.startsWith('rpc/nexus_reserve_')){reservations.push(path);return Response.json('reserved')}
  if(path?.startsWith('nexus_community_intelligence')){
   if(opts.method==='POST'){personas=JSON.parse(opts.body);return new Response('',{status:201})}
   assert(path.includes('scope=eq.'+(isPublic?'public':uid)),'scope isolation');return Response.json(personas);
  }
  if(path?.startsWith('nexus_knowledge_versions'))return Response.json([{state:'release',approved_by:uid,approved_at:'2026-12-01',label:'Owner approved baseline',source_commit:'b'.repeat(40),records:[fact,{...fact,id:'spoiler',spoiler:10,text:'FORBIDDEN_SPOILER_SENTINEL'}]}]);
  if(path?.startsWith('nexus_accounts')){assert(!isPublic,'ambient read private account');return Response.json([{state}])}
  if(path?.startsWith('nexus_ai_allowlist'))return Response.json([{user_id:uid}]);
  if(path?.startsWith('nexus_developer_verifications')||path?.startsWith('nexus_editorial_packs')&&!opts.method||path?.startsWith('nexus_ambient_batches')&&!opts.method)return Response.json([]);
  if(opts.method){writes.push({path,body:JSON.parse(opts.body||'{}')});return new Response('',{status:201})}
  throw Error('Unexpected request '+url);
 }) as any;
 try{
  const request=new Request('https://local/',{method:'POST',headers:isPublic?{'x-nexus-scheduler':'a'.repeat(64)}:{authorization:'Bearer valid'},body:isPublic?'{}':JSON.stringify({targetId:'local-test'})});
  const response=await (isPublic?ambient:replies)(request),result=await response.json();assert(result.status==='completed',JSON.stringify(result));
  assert(prompts.length===1&&reservations.length===1,'one existing provider call and budget reservation');
  const text=JSON.stringify(prompts);assert(text.includes('APPROVED_MECHANICS_SENTINEL'));assert(!text.includes('FORBIDDEN_SPOILER_SENTINEL'));
  if(isPublic){assert(!text.includes('PRIVATE_ACCOUNT_SENTINEL'));assert(!calls.some(p=>p.includes('/nexus_accounts')))}
  else assert(writes.some(x=>x.path==='nexus_editorial_packs'&&x.body.user_id===uid),'reply stays private');
 }finally{globalThis.fetch=realFetch}
}
Deno.test('ambient retrieves approved facts with public personas, no account access and one quota reservation',()=>scenario(true));
Deno.test('private replies retrieve approved facts while preserving owner isolation and one quota reservation',()=>scenario(false));
