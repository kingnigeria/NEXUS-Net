const origin='https://kingnigeria.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'};
const out=(status:number,x:unknown)=>Response.json(x,{status,headers});
const url=Deno.env.get('SUPABASE_URL')||'',svc=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
async function db(path:string,opts:RequestInit={}){const r=await fetch(url+'/rest/v1/'+path,{...opts,headers:{apikey:svc,Authorization:'Bearer '+svc,'Content-Type':'application/json',...opts.headers}});if(!r.ok)throw Error('database');const text=await r.text();return text?JSON.parse(text):null}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return out(200,{});
 if(req.method!=='POST')return out(405,{status:'method'});
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return out(403,{status:'origin'});
 try{
  const auth=await fetch(url+'/auth/v1/user',{headers:{apikey:svc,Authorization:req.headers.get('authorization')||''}});
  if(!auth.ok)return out(401,{status:'sign_in'});const user=await auth.json();
  if(!/^[a-f0-9-]{36}$/.test(user.id))return out(401,{status:'sign_in'});
  const access=await db('nexus_developer_verifications?select=user_id&user_id=eq.'+user.id);
  if(access.length!==1)return out(403,{status:'developer_only'});
  const raw=await req.text();if(raw.length>12000)return out(413,{status:'size'});const x=JSON.parse(raw);
  if(x.action==='review'){
   if(!/^[a-f0-9]{64}$/.test(x.id)||!['release','historical','candidate','proposal'].includes(x.state)||x.confirm!==x.id)return out(400,{status:'review'});
   // Approval belongs to this authenticated developer, never ingestion or client flair.
   await db('rpc/nexus_review_knowledge',{method:'POST',body:JSON.stringify({p_id:x.id,p_user:user.id,p_state:x.state})});
  }else if(x.action==='persona'){
   if(typeof x.handle!=='string'||!/^[-A-Za-z0-9_.]{1,60}$/.test(x.handle)||!['public',user.id].includes(x.scope))return out(400,{status:'persona'});
   const p=x.profile;if(!p||!['casual','enthusiast','expert'].includes(p.expertise)||!Number.isInteger(p.storyProgress)||p.storyProgress<0||p.storyProgress>10||!Number.isInteger(p.spoilerTolerance)||p.spoilerTolerance<0||p.spoilerTolerance>10||!['mains','ownership','regions','opinions'].every(k=>Array.isArray(p[k])&&p[k].length<=20&&p[k].every((v:any)=>typeof v==='string'&&v.length<=300))||typeof p.investment!=='string'||p.investment.length>100)return out(400,{status:'profile'});
   await db('nexus_community_intelligence?on_conflict=scope,handle',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({scope:x.scope,handle:x.handle,profile:p,updated_at:new Date().toISOString()})});
  }else if(x.action!=='inspect')return out(400,{status:'action'});
  const versions=await db('nexus_knowledge_versions?select=*&order=received_at.desc&limit=20');
  const profiles=await db('nexus_community_intelligence?select=*&scope=in.(public,'+user.id+')&limit=200');
  const reviews=await db('nexus_knowledge_reviews?select=version_id,state,created_at&order=created_at.desc&limit=40');
  return out(200,{versions,profiles,reviews,ingestionConfigured:(Deno.env.get('NEXUS_KNOWLEDGE_INGEST_SECRET')||'').length>=64,checkedAt:new Date().toISOString()});
 }catch{return out(503,{status:'unavailable'})}
});
