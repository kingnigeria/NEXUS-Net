/* Private cloud persistence for NEXUS / net. Public client key only. */
(function(global){
'use strict';
const URL='https://eqdnlwzeewjvbouldxpn.supabase.co';
const KEY='sb_publishable_gc5xkUFJPh6vre5YqeabQw_84sZEHdK';
const SITE='https://kingnigeria.github.io/NEXUS-Net/';
const ACCOUNT='nexus-net-account-v1';
const copy=x=>JSON.parse(JSON.stringify(x));
const valid=x=>x&&x.version===1&&typeof x.accountId==='string'&&x.profile&&Array.isArray(x.posts)&&Array.isArray(x.comments)&&Array.isArray(x.jobs)&&Array.isArray(x.notices)&&Array.isArray(x.applied);
function create({client,storage,clock=()=>Date.now(),ask=msg=>confirm(msg)}){
 let verifiedDeveloper=false,user=null,cache=null,busy=false,conflict=false,status='Local mode',account=null,refresh=null,dialog=null,timer=null,loaded=false,remoteAhead=false,stopped=false,knownRaw=null;
 const cacheKey=()=>ACCOUNT+':cloud:'+user.id;
 function read(k){try{return JSON.parse(storage.getItem(k)||'null')}catch{return null}}
 function saveCache(){if(!user)return;const raw=JSON.stringify(cache);try{storage.setItem(cacheKey(),raw);knownRaw=raw}catch(e){say('Browser storage unavailable; export a backup before leaving.');throw e}}
 function say(s){status=s;const b=typeof document!=='undefined'&&document.getElementById('netCloud');if(b){b.textContent=user?(conflict?'Cloud conflict':remoteAhead?'Cloud update':'Cloud account'):'Sign in';b.title=s}const el=typeof document!=='undefined'&&document.getElementById('netCloudStatus');if(el)el.textContent=s}
 async function getRow(){const {data,error}=await client.from('nexus_accounts').select('state,revision').eq('user_id',user.id).maybeSingle();if(error)throw error;if(data&&!valid(data.state))throw Error('Cloud account has an unsupported format. Nothing was overwritten.');return data}
 async function boot(){
  if(loaded)return api;loaded=true;
  if(!client){say('Cloud library unavailable. Local account still works.');return api}
  try{
   const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session){say('Sign in to enable private cloud storage.');return api}
   const check=await client.auth.getUser();if(check.error||!check.data.user){say('Session could not be verified. Reconnect or sign in again.');return api}
   user=check.data.user;try{const {data:verification,error:verificationError}=await client.from('nexus_developer_verifications').select('user_id').eq('user_id',user.id).maybeSingle();verifiedDeveloper=!verificationError&&verification?.user_id===user.id}catch{verifiedDeveloper=false}const cached=read(cacheKey());cache=cached&&valid(cached.state)?cached:{revision:0,dirty:false,state:null};knownRaw=storage.getItem(cacheKey());
   try{const row=await getRow();if(cache.dirty&&Number(cache.revision)!==Number(row?.revision||0)){conflict=true;say('Cloud and local changes differ. Export local backup before resolving.');return api}
    if(!cache.dirty){cache={revision:Number(row?.revision||0),dirty:false,state:row?copy(row.state):null};saveCache()}
    say(cache.dirty?'Local changes ready to sync.':'Cloud account loaded.')
   }catch(e){say('Cloud unavailable: '+(e.message||'request failed')+'. Changes remain in this device cache.')}
  }catch(e){say('Cloud sign-in unavailable: '+(e.message||'request failed'))}
  return api
 }
 const scoped={
  getItem(k){if(!user)return storage.getItem(k);if(k===ACCOUNT)return cache?.state?JSON.stringify(cache.state):null;return storage.getItem(k+':cloud:'+user.id)},
  setItem(k,v){if(!user){storage.setItem(k,v);return}if(k!==ACCOUNT){storage.setItem(k+':cloud:'+user.id,v);return}
   const state=JSON.parse(v);if(!valid(state))throw Error('Invalid account state');
   if(storage.getItem(cacheKey())!==knownRaw){conflict=true;storage.setItem(cacheKey()+':conflict:'+clock(),JSON.stringify({format:'nexus-net-backup-v1',data:state}));say('Another tab changed your account. Local copy retained as conflict backup; reload after exporting.');cache={...cache,state,dirty:true};return}
   if(JSON.stringify(cache?.state)===JSON.stringify(state))return;
   cache={...cache,state,dirty:true};saveCache();say(conflict?'Conflicting changes saved locally; cloud write blocked.':'Changes saved locally; cloud sync pending.')
  }
 };
 async function write(){
  if(!cache?.dirty||!cache.state)return true;
  if(storage.getItem(cacheKey())!==knownRaw){conflict=true;say('Another tab changed the local cache. Export your backup and reload.');return false}
  const snapshot=copy(cache.state),base=Number(cache.revision||0);let result;
  if(base===0){result=await client.from('nexus_accounts').insert({user_id:user.id,state:snapshot,revision:1,updated_at:new Date(clock()).toISOString()}).select('revision').single()}
  else{result=await client.from('nexus_accounts').update({state:snapshot,revision:base+1,updated_at:new Date(clock()).toISOString()}).eq('user_id',user.id).eq('revision',base).select('revision').maybeSingle()}
  if(result.error){if(result.error.code==='23505'){conflict=true;say('Cloud account already exists. Export local backup before resolving.');return false}throw result.error}
  if(!result.data){conflict=true;say('Another device saved first. Local changes preserved; export before resolving.');return false}
  if(storage.getItem(cacheKey())!==knownRaw){conflict=true;storage.setItem(cacheKey()+':conflict:'+clock(),JSON.stringify({format:'nexus-net-backup-v1',data:cache.state}));say('Another tab changed the cache during sync. Cloud write completed, local recovery copy retained. Reload before continuing.');return false}cache.revision=Number(result.data.revision);cache.dirty=JSON.stringify(cache.state)!==JSON.stringify(snapshot);saveCache();return true
 }
 let aiBusy=false,aiNext=0,aiMessage='';const aiSkipped=new Set(),aiRetry=new Map();
 const aiKey=()=>ACCOUNT+':gemini:'+user.id;
 function aiEnabled(){try{return !!user&&storage.getItem(aiKey())==='yes'}catch{return false}}
 function setAI(on){if(!user)return;storage.setItem(aiKey(),on?'yes':'no');aiNext=0;aiMessage=on?'AI replies enabled. New contributions may be sent to Google.':'AI replies disabled.';say(aiMessage)}
 function retryDecision(st,previous=0){
  if(['completed','already','old','no_reply','no_target','retry_exhausted','target'].includes(st))return {stop:true,delay:20000,message:st==='retry_exhausted'?'AI retry limit reached for this contribution. Other contributions can continue.':st==='completed'?'AI replies received; syncing to inbox.':'AI status: '+st};
  if(st==='daily_limit')return {delay:300000,global:true,message:'Shared request budget reached; checking again in 5 minutes.'};
  if(['missing_secret','disabled','configuration','sign_in','origin','too_large','no_account'].includes(st))return {delay:300000,global:true,message:'AI configuration or sign-in unavailable; checking again in 5 minutes.'};
  if(st==='cooldown')return {delay:20000,message:'AI cooldown active.'};
  if(st==='retry_wait'||st==='in_progress')return {delay:30000,message:'Reply retry queued or already processing.'};
  const failures=previous+1;
  if(failures>=4)return {stop:true,delay:20000,failures,message:'Reply attempts paused after repeated failures. Other contributions can continue.'};
  const delay=Math.max(st==='quota'?60000:0,[30000,60000,120000][failures-1]);
  return {delay,failures,global:true,message:'Temporary reply failure; retrying in '+Math.round(delay/1000)+' seconds.'};
 }
 async function maybeAI(){
  if(!aiEnabled()||aiBusy||!account||conflict||remoteAhead||cache?.dirty||stopped||clock()<aiNext)return;
  const activity=account.exportActivity(),state=account.state;
  const candidate=activity.activity.filter(x=>clock()-x.createdAt>=20000&&clock()-x.createdAt<7*86400000&&!aiSkipped.has(x.targetId)&&clock()>=(aiRetry.get(x.targetId)?.due||0)&&!state.comments.some(r=>r.comment.simulated&&r.thread===x.thread&&(x.kind==='post'?r.parent==null:String(r.parent)===x.targetId))).sort((a,b)=>a.createdAt-b.createdAt)[0];
  if(!candidate)return;aiBusy=true;aiNext=clock()+20000;
  let st='failed';
  try{const {data,error}=await client.functions.invoke('nexus-ai-replies',{body:{targetId:candidate.targetId,context:candidate.context||{}}});if(error)throw error;st=data?.status||'failed'}
  catch(e){st='network_error';try{const res=e.context;if(res&&typeof res.clone==='function'){const body=await res.clone().json();if(typeof body.status==='string')st=body.status}else if(res?.status===429)st='quota'}catch{}}
  finally{
   const prior=aiRetry.get(candidate.targetId)?.failures||0,d=retryDecision(st,prior);
   if(d.stop){aiSkipped.add(candidate.targetId);aiRetry.delete(candidate.targetId)}else aiRetry.set(candidate.targetId,{due:clock()+d.delay,failures:d.failures??prior});
   aiNext=clock()+(d.global?d.delay:20000);aiMessage=d.message;say(aiMessage);aiBusy=false;
  }
 }
 async function sync(){
  if(!user||!client||busy||conflict||remoteAhead||stopped)return false;busy=true;
  try{
   if(storage.getItem(cacheKey())!==knownRaw){conflict=true;say('Another tab changed the local cache. Export and reload.');return false}
   if(!await write())return false;
   const row=await getRow();
   if(Number(row?.revision||0)!==Number(cache.revision||0)){
    if(cache.dirty){conflict=true;say('Another device updated the cloud account. Local changes preserved.')}
    else{remoteAhead=true;say('New cloud activity available. Open Cloud account and reload.')}
    return false
   }
   if(account&&row&&!cache.dirty){
    const {data,error}=await client.from('nexus_editorial_packs').select('id,pack').eq('user_id',user.id).order('created_at',{ascending:true}).limit(1000);if(error)throw error;
    let added=0;for(const r of data||[]){const p=r.pack,a=account.state;if(!['nexus-net-responses-v1','nexus-net-responses-v2'].includes(p?.format)||p.accountId!==a.accountId||!Array.isArray(p.responses))continue;if(p.responses.some(x=>!a.applied.includes(String(x.id))))added+=account.importResponses(p)}
    if(added){await write();if(refresh)refresh(added)}
   }
   say(conflict?'Cloud conflict; local copy retained.':cache.dirty?'Local changes pending.':'Synced '+new Date(clock()).toLocaleTimeString());if(!conflict&&!cache.dirty)void maybeAI();return !conflict
  }catch(e){say('Cloud sync unavailable: '+(e.message||'request failed')+'. Local changes retained.');return false}
  finally{busy=false}
 }
 async function login(email,password,signup){if(!client)throw Error('Cloud library unavailable.');if(signup){const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:SITE}});if(error)throw error;if(!data.session)return 'Check your email to confirm your account, then sign in here.'}else{const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error}stopped=true;return 'reload'}
 function hasActivity(s){return valid(s)&&(s.posts.length>0||s.comments.some(r=>r.comment?.localMine)||s.profile.username!=='You')}
 async function migrateGuest(){
  if(!user||busy||conflict||remoteAhead)throw Error('Sync your current cloud account first.');
  const guest=read(ACCOUNT);if(!hasActivity(guest))throw Error('No existing browser account to import.');
  if(hasActivity(cache?.state))throw Error('This cloud account already has activity. Use a backup to preserve both; automatic replacement is blocked.');
  if(!ask('Copy the browser account into this signed-in private cloud account? The original browser copy will remain.'))return false;
  if(storage.getItem(cacheKey())!==knownRaw)throw Error('Another tab changed the cloud cache. Reload first.');
  // Direct CAS before reload, so the running empty account cannot overwrite the imported copy.
  busy=true;const previous=cache;try{const row=await getRow();if(Number(row?.revision||0)!==Number(cache.revision||0)||hasActivity(row?.state))throw Error('Cloud account changed; reload before importing.');
   cache={...cache,state:copy(guest),dirty:true};saveCache();if(!await write())throw Error('Cloud import not confirmed. Local copy retained.');stopped=true;return true
  }catch(e){if(!conflict){cache=previous;saveCache()}throw e}finally{busy=false}
 }
 async function useCloud(){
  if(!user||busy)throw Error('Cloud account busy.');if(cache?.dirty||conflict){if(!ask('Replace this device cache with the cloud version? Export your local backup first.'))return false;const key=cacheKey()+':recovery:'+clock();storage.setItem(key,JSON.stringify({format:'nexus-net-backup-v1',data:cache.state}));}
  busy=true;try{const row=await getRow();if(!row)throw Error('No cloud copy exists. Your local data was retained.');cache={revision:Number(row.revision),dirty:false,state:copy(row.state)};saveCache();stopped=true;return true}finally{busy=false}
 }
 async function logout(){if(user&&!conflict&&!remoteAhead)await sync();if(cache?.dirty&&!ask('Some changes are saved only on this device. Sign out anyway?'))return false;stopped=true;const {error}=await client.auth.signOut({scope:'local'});if(error){stopped=false;throw error}return true}
 function draw(root=dialog){
  if(!root)return;
  root.innerHTML='<div class="net-dialog-head"><h2>Cloud account</h2><button type="button" id="cloudClose">×</button></div><p id="netCloudStatus" role="status"></p><p class="muted">Private NEXUS-Net activity is stored in Supabase after sign-in. Public fictional threads stay on GitHub Pages.</p>';
  const body=document.createElement('div');body.className='net-form';root.appendChild(body);
  if(!user){body.innerHTML='<form id="cloudLogin" class="net-form"><label>Email<input type="email" name="email" required autocomplete="email"></label><label>Password<input type="password" name="password" required minlength="8" autocomplete="current-password"></label><button class="submit" name="action" value="login">Sign in</button><button name="action" value="signup">Create account</button></form><p class="muted">Create an account once, confirm your email, then sign in. No password is sent to GitHub.</p>';body.querySelector('form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,fd=new FormData(form),buttons=form.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);try{const s=await login(String(fd.get('email')),String(fd.get('password')),e.submitter?.value==='signup');if(s==='reload')location.href=SITE;else say(s)}catch(err){say(err.message||'Sign-in failed')}finally{buttons.forEach(b=>b.disabled=false)}}}
  else{const who=document.createElement('p');who.textContent='Signed in as '+(user.email||'authenticated account');body.appendChild(who);const ai=document.createElement('label');ai.className='net-check';const cb=document.createElement('input');cb.type='checkbox';cb.checked=aiEnabled();cb.onchange=()=>{setAI(cb.checked);if(cb.checked)void sync()};ai.appendChild(cb);ai.appendChild(document.createTextNode(' Enable contextual Gemini replies'));body.appendChild(ai);const disclosure=document.createElement('p');disclosure.className='muted';disclosure.textContent='When enabled, recent posts, relevant conversation text and fictional mains/tags are sent to Google Gemini. Free-tier content may be used to improve Google products. Avoid sensitive information. Maximum 400 shared generation requests per rolling 24 hours, including up to six unattended community batches. Temporary reply failures use bounded retries counted in that budget; manual replies and votes remain available. '+aiMessage;body.appendChild(disclosure);const controls=[['Sync now',async()=>{await sync()}],['Reload latest cloud copy',async()=>{if(await useCloud())location.reload()}],['Import existing browser account',async()=>{if(await migrateGuest())location.reload()}],['Sign out',async()=>{if(await logout())location.href=SITE}]];for(const [label,fn] of controls){const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){say(e.message||'Operation failed')}finally{b.disabled=false}};body.appendChild(b)}const hint=document.createElement('p');hint.className='muted';hint.textContent='Import is available only for an empty cloud account. Conflicts never overwrite another device automatically. Back up your account in Settings → Data & backups before choosing a cloud copy.';body.appendChild(hint)}
  const close=root.querySelector('#cloudClose');if(close){if(root===dialog)close.onclick=()=>dialog.close();else close.remove()}if(root!==dialog)root.querySelector('.net-dialog-head')?.remove();say(status);
 }
 function mount(a,onRefresh){account=a;refresh=onRefresh;if(typeof document==='undefined')return;dialog=document.createElement('dialog');dialog.className='net-dialog';dialog.id='netCloudDialog';document.body.appendChild(dialog);const b=document.getElementById('netCloud');if(b)b.onclick=()=>{draw();dialog.showModal()};say(status);if(user){sync();timer=setInterval(()=>sync(),15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});window.addEventListener('online',()=>sync())}}
 async function poll(ref,option=null){if(!user||!client)throw Error('Sign in to vote.');const {data,error}=await client.rpc('nexus_poll_vote',{p_ref:String(ref),p_option:option});if(error)throw error;return data}
 const api={poll,boot,storage:scoped,mount,renderSettings:root=>draw(root),sync,migrateGuest,useCloud,login,logout,get user(){return user},get verifiedDeveloper(){return !!user&&verifiedDeveloper},get status(){return status},get conflict(){return conflict},get dirty(){return !!cache?.dirty}};return api
}
global.NexusCloud={create,createDefault:()=>create({client:global.supabase?.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})||null,storage:global.localStorage})};
})(typeof window!=='undefined'?window:globalThis);
