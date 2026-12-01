(async function(){
'use strict';
const status=document.getElementById('status'),versions=document.getElementById('versions'),profiles=document.getElementById('profiles');
const client=window.supabase?.createClient('https://eqdnlwzeewjvbouldxpn.supabase.co','sb_publishable_gc5xkUFJPh6vre5YqeabQw_84sZEHdK',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
function el(tag,text,parent){const x=document.createElement(tag);x.textContent=text;parent?.append(x);return x}
async function call(body){const {data,error}=await client.functions.invoke('nexus-knowledge-admin',{body});if(error)throw Error('Developer access or service unavailable.');return data}
function render(data){
 versions.replaceChildren();profiles.replaceChildren();
 status.textContent='Checked '+new Date(data.checkedAt).toLocaleString()+'. Ingestion secret '+(data.ingestionConfigured?'configured':'not configured')+'. '+data.versions.length+' recent versions.';
 if(!data.versions.length)el('p','No synchronized knowledge. Community generation has no approved game baseline.',versions);
 const baseline=data.versions.filter(v=>v.state==='release').sort((a,b)=>b.approved_at.localeCompare(a.approved_at))[0];
 for(const v of data.versions){const section=el('section','',versions);el('h2',v.label+' · '+v.state+(v.id===baseline?.id?' · Active baseline':''),section);
  el('p',v.source_ref+' · '+v.source_commit+' · received '+new Date(v.received_at).toLocaleString(),section);el('p','Immutable payload: '+v.id,section);
  const counts={};for(const r of v.records)counts[r.category]=(counts[r.category]||0)+1;
  el('p','Collections: '+Object.entries(counts).map(([k,n])=>k+' ('+n+')').join(', '),section);
  const absent=['characters','combat','equipment','world','story','metaphysics','endgame','benchmarks','development','terminology'].filter(k=>!counts[k]);
  if(absent.length)el('p','Not synchronized in this version: '+absent.join(', ')+'. Missing evidence remains unknown.',section);
  const age=(Date.now()-Date.parse(v.received_at))/86400000;el('p',age>7?'Stale: last received more than seven days ago.':'Recently received. Release approval is separate.',section);
  const details=el('details','',section);el('summary',v.records.length+' records · inspect sources and conflicts',details);
  for(const r of v.records){el('h3',r.title+' · '+r.category+' · spoiler '+r.spoiler,details);el('p',r.sourcePath+' · SHA-256 '+r.sourceHash,details);el('pre',r.text,details);
   const old=baseline?.records.find(x=>x.id===r.id);if(old&&old.text!==r.text)el('p','Conflict/change against active baseline: review before release.',details);
  }
  const select=el('select','',section);for(const s of ['candidate','release','historical','proposal']){const o=el('option',s,select);o.value=s;o.selected=s===v.state}
  const button=el('button','Save reviewed status',section);button.onclick=async()=>{if(!confirm('Set '+v.label+' to '+select.value+'? Release makes eligible excerpts available to community generation. Confirm only owner-approved publication.'))return;button.disabled=true;try{render(await call({action:'review',id:v.id,state:select.value,confirm:v.id}))}catch(e){status.textContent=e.message;button.disabled=false}};
 }
 el('h2','Review history',versions);for(const r of data.reviews||[])el('p',r.created_at+' · '+r.state+' · '+r.version_id,versions);
 for(const row of data.profiles){const details=el('details','',profiles);el('summary',row.handle+' · '+(row.scope==='public'?'Ambient':'Your private replies'),details);const area=el('textarea','',details);area.value=JSON.stringify(row.profile,null,2);area.rows=14;area.style.width='100%';const save=el('button','Save persona',details);save.onclick=async()=>{try{render(await call({action:'persona',scope:row.scope,handle:row.handle,profile:JSON.parse(area.value)}))}catch(e){status.textContent=e.message}}}
}
async function load(){try{if(!client)throw Error('Authentication library unavailable.');const auth=await client.auth.getUser();if(auth.error||!auth.data.user)throw Error('Sign in with your verified developer account in Account Settings.');render(await call({action:'inspect'}))}catch(e){versions.replaceChildren();profiles.replaceChildren();status.textContent=e.message}}
document.getElementById('refresh').onclick=load;await load();
})();
