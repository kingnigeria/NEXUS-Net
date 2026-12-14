(async function(){
'use strict';
const main=document.getElementById('main'),list=document.getElementById('library-list'),toc=document.getElementById('contents');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=x=>new Date(x).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
let client,user,docs=[],selected=null,comments=[],parent=null,epoch=0;
function message(s){main.textContent=s;list.replaceChildren();toc.replaceChildren()}
function deny(s){message(s);const a=document.createElement('a');a.href='../#/settings';a.textContent='Sign in or manage your account →';main.appendChild(document.createElement('p')).appendChild(a)}
function error(e){message('Development library unavailable. Your saved documents are unchanged.');console.error(e)}
try{
 if(!window.supabase){deny('The authentication library did not load.');return}
 client=window.supabase.createClient('https://eqdnlwzeewjvbouldxpn.supabase.co','sb_publishable_gc5xkUFJPh6vre5YqeabQw_84sZEHdK',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 const session=await client.auth.getSession();if(session.error||!session.data.session){deny('Sign in with the verified developer account to open this private library.');return}
 const check=await client.auth.getUser();if(check.error||!check.data.user){deny('Your session could not be verified.');return}user=check.data.user;
 const access=await client.from('nexus_developer_verifications').select('user_id').eq('user_id',user.id).maybeSingle();
 if(access.error||!access.data){deny('This library is reserved for the verified developer account.');return}
 const rows=await client.from('nexus_development_documents').select('slug,title,status,version,content,created_at,updated_at').eq('owner_id',user.id).order('updated_at',{ascending:false});if(rows.error)throw rows.error;docs=rows.data||[];
 if(!docs.length){message('No private documents yet.');return}
 
 // Private portrait production tracker. Only the interface is public; rows are owner-scoped in Supabase.
 let trackerDirty=()=>false,trackerPending=()=>false;
 window.addEventListener('beforeunload',e=>{if(trackerDirty()||trackerPending()){e.preventDefault();e.returnValue=''}});
 const trackerModes=[['single','Individual','8 separate images'],['pair','Horizontal pairs','4 sheets · 2 portraits each'],['triptych','Horizontal triptychs','2 triptychs + 1 pair'],['quartet','Square quadrants','2 sheets · 4 portraits each']];
 const trackerFields='character_key,position,character_name,attachments,prompts,done,revision';
 const trackerStyle=document.createElement('style');trackerStyle.textContent=".tracker-head{display:grid;gap:8px;margin-bottom:20px}.tracker-head button{justify-self:start}.tracker-progress{width:100%;height:9px;accent-color:#d9b879}.tracker-card{border:1px solid var(--border);border-radius:10px;margin:9px 0;background:var(--panel);overflow:hidden}.tracker-card.tracker-complete{border-color:#4a7668}.tracker-bar{display:flex;align-items:center;gap:10px;padding:4px 12px 4px 4px}.tracker-toggle{flex:1;text-align:left;font-weight:700;background:transparent;border:0;min-width:0;padding:12px}.tracker-toggle:before{content:'›';display:inline-block;width:18px;color:var(--gold)}.tracker-toggle[data-open=true]:before{content:'⌄'}.tracker-done{display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:13px;cursor:pointer}.tracker-done input{accent-color:#d9b879;width:17px;height:17px}.tracker-body{padding:12px 16px 20px;border-top:1px solid var(--border)}.tracker-feedback{font-size:12px;margin:0;padding:0 16px 8px;color:var(--muted);overflow-wrap:anywhere}.tracker-feedback.error{color:#f5b0ac}.tracker-prompt{border-top:1px solid var(--border);padding:13px 0}.tracker-prompt-title h3{margin:0}.tracker-prompt-title p{margin:3px 0 9px}.tracker-actions{display:flex;flex-wrap:wrap;gap:7px}.tracker-actions button{font-size:13px;padding:7px 11px}.tracker-preview{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 system-ui,sans-serif;background:var(--bg);padding:13px;border-radius:7px;max-height:460px;overflow:auto}.tracker-editor{min-height:320px;margin-top:12px;font-size:14px}.tracker-card [hidden]{display:none!important}@media(max-width:650px){.tracker-body{padding:10px 12px}.tracker-bar{gap:5px}.tracker-editor{min-height:380px}}";document.head.append(trackerStyle);
 function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
 function action(txt,fn,cls){const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b}
 async function renderTracker(){
  const token=++epoch,owner=user.id,active=()=>token===epoch&&selected?.slug==='dialogue-portraits';
  trackerDirty=()=>false;trackerPending=()=>false;navigation();toc.replaceChildren();
  main.replaceChildren(el('p','eyebrow','Private workspace · Art production'),el('h1','','Dialogue Portrait Production'),el('p','summary','Eight expressions per character. Choose one of four alternative layouts, copy its prompt, or edit and save it. Your progress and saved prompts follow your verified account.'),el('p','quiet','Loading your cloud tracker…'));
  const result=await client.from('nexus_portrait_tracker').select(trackerFields).eq('owner_id',owner).order('position',{ascending:true});
  if(!active())return;
  main.lastChild.remove();
  if(result.error){main.append(el('p','error','Could not load your tracker. No saved data was changed.'),action('Retry',()=>void renderTracker()));return}
  const rows=result.data||[],dirty=new Set(),busy=new Set();
  trackerDirty=()=>active()&&dirty.size>0;trackerPending=()=>active()&&busy.size>0;
  const status=el('p','quiet');status.setAttribute('role','status');const progress=el('progress','tracker-progress');progress.max=Math.max(1,rows.length);
  function count(){const n=rows.filter(r=>r.done).length;progress.value=n;status.textContent=n+' of '+rows.length+' characters complete · '+(rows.length*4)+' prompts · Saved in cloud'}
  const header=el('div','tracker-head');header.append(status,progress,action('Refresh from cloud',()=>{if(busy.size){status.textContent='A save is in progress. Try again after it finishes.';return}if(dirty.size&&!confirm('Discard unsaved prompt edits and reload cloud data?'))return;void renderTracker()}));main.append(header);count();
  if(!rows.length){main.append(el('p','quiet','No character rows found.'));return}
  const listbox=el('div','tracker-list');main.append(listbox);
  for(const row of rows){
   const card=el('article','tracker-card'),bar=el('div','tracker-bar'),body=el('div','tracker-body'),feedback=el('p','tracker-feedback');
   feedback.setAttribute('role','status');feedback.hidden=true;body.hidden=true;
   const id='portrait-'+row.character_key;body.id=id;
   const title=action(String(row.position).padStart(2,'0')+' · '+row.character_name,()=>{body.hidden=!body.hidden;title.setAttribute('aria-expanded',String(!body.hidden));title.dataset.open=String(!body.hidden)},'tracker-toggle');
   title.setAttribute('aria-controls',id);title.setAttribute('aria-expanded','false');title.dataset.open='false';
   const doneLabel=el('label','tracker-done'),done=el('input');done.type='checkbox';done.checked=row.done;doneLabel.append(done,document.createTextNode(' Done'));
   bar.append(title,doneLabel);card.append(bar,feedback,body);listbox.append(card);
   const controls=[done];
   function note(message,error=false){feedback.hidden=false;feedback.textContent=message;feedback.classList.toggle('error',error)}
   function lock(v){for(const c of controls)c.disabled=v; if(v)busy.add(row.character_key);else busy.delete(row.character_key)}
   async function write(change){
    if(!active()||busy.has(row.character_key))return false;
    lock(true);note('Saving to cloud…');
    try{
     const r=await client.from('nexus_portrait_tracker').update({...change,revision:row.revision+1}).eq('owner_id',owner).eq('character_key',row.character_key).eq('revision',row.revision).select(trackerFields).maybeSingle();
     if(r.error)throw r.error;
     if(!r.data){note('Cloud version changed on another device. Copy any unsaved draft, then refresh from cloud before saving again.',true);return false}
     Object.assign(row,r.data);done.checked=row.done;card.classList.toggle('tracker-complete',row.done);if(active()){count();note('Saved to cloud.')}return true
    }catch(err){note('Save failed. Your unsaved edits remain here. Retry when connected.',true);console.error(err);return false}
    finally{lock(false)}
   }
   card.classList.toggle('tracker-complete',row.done);
   done.onchange=async()=>{const next=done.checked;if(!await write({done:next}))done.checked=row.done};
   body.append(el('p','eyebrow','Reference attachments'),el('p','quiet',row.attachments),el('p','quiet','Choose ONE layout for the same eight expressions. Copying a prompt does not mark this character complete.'));
   for(const [key,label,desc] of trackerModes){
    const section=el('section','tracker-prompt'),heading=el('div','tracker-prompt-title'),name=el('h3','',label),sub=el('p','quiet',desc);
    heading.append(name,sub);const preview=el('pre','tracker-preview',row.prompts[key]);preview.hidden=true;
    const editor=el('textarea','tracker-editor');editor.hidden=true;editor.maxLength=20000;editor.setAttribute('aria-label',row.character_name+' '+label+' prompt');
    const buttons=el('div','tracker-actions');const draftKey=row.character_key+':'+key;
    const view=action('View',()=>{preview.hidden=!preview.hidden;view.textContent=preview.hidden?'View':'Hide';view.setAttribute('aria-expanded',String(!preview.hidden))});view.setAttribute('aria-expanded','false');
    const copy=action('Copy prompt',async()=>{const value=editor.hidden?row.prompts[key]:editor.value;try{await navigator.clipboard.writeText(value);note(editor.hidden?'Prompt copied.':'Draft copied (save separately).')}catch{editor.hidden=false;editor.readOnly=false;if(!dirty.has(draftKey))editor.value=value;editor.focus();editor.select();edit.hidden=true;view.hidden=true;preview.hidden=true;save.hidden=false;cancel.hidden=false;note('Clipboard unavailable. Prompt selected; use your device’s Copy command.',true)}});
    const edit=action('Edit',()=>{editor.value=row.prompts[key];editor.hidden=false;preview.hidden=true;view.hidden=true;edit.hidden=true;save.hidden=false;cancel.hidden=false;editor.focus()});
    function closeEditor(){dirty.delete(draftKey);editor.hidden=true;editor.value='';view.hidden=false;view.textContent='View';view.setAttribute('aria-expanded','false');edit.hidden=false;save.hidden=true;cancel.hidden=true;preview.hidden=true}
    const save=action('Save',async()=>{const value=editor.value;if(!value.trim()||value.length>20000){note('Prompt must be between 1 and 20,000 characters.',true);return}if(await write({prompts:{...row.prompts,[key]:value}})){preview.textContent=row.prompts[key];closeEditor()}},'primary');save.hidden=true;
    const cancel=action('Cancel',()=>{if(dirty.has(draftKey)&&!confirm('Discard this unsaved prompt edit?'))return;closeEditor()});cancel.hidden=true;
    editor.oninput=()=>{if(editor.value===row.prompts[key])dirty.delete(draftKey);else dirty.add(draftKey)};
    controls.push(editor,view,copy,edit,save,cancel);
    buttons.append(copy,view,edit,save,cancel);section.append(heading,buttons,preview,editor);body.append(section);
   }
  }
 }

 function navigation(){const child=docs.find(d=>d.slug==='living-artea-docker'),ordered=docs.filter(d=>d!==child);if(child){const i=ordered.findIndex(d=>d.slug==='living-artea');ordered.splice(i<0?ordered.length:i+1,0,child)}list.innerHTML=ordered.map(d=>'<button class="doc-link '+(d.slug===selected?.slug?'active':'')+'" data-doc="'+esc(d.slug)+'"'+(d.slug==='living-artea-docker'?' style="margin-left:12px;width:calc(100% - 12px);border-left:2px solid #d9b879"':'')+'>'+(d.slug==='living-artea-docker'?'↳ ':'')+esc(d.title)+'<br><small class="quiet">'+esc(d.status)+'</small></button>').join('')}
 function markdown(){const d=selected;return '# '+d.title+'\n\n'+d.status+' | v'+d.version+'\n\n'+d.content.summary+'\n\n'+d.content.sections.map(s=>'## '+s.heading+'\n\n'+s.paragraphs.join('\n\n')+'\n\n'+(s.examples||[]).map(x=>'> '+x).join('\n\n')).join('\n\n')}
 function download(){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([markdown()],{type:'text/markdown;charset=utf-8'}));a.href=url;a.download='NEXUS_'+selected.slug+'_v'+selected.version+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 function sourceLink(d){try{const u=new URL(d.content.sourceUrl);if(u.protocol==='https:'&&u.hostname==='github.com'&&!u.username&&!u.password&&!u.port)return '<p><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">Open source repository document ↗</a></p>'}catch{}return ''}
 function render(){navigation();const d=selected,sections=d.content.sections||[];
 main.innerHTML='<p class="eyebrow">Future development · Private archive</p><span class="status">'+esc(d.status)+'</span><h1>'+esc(d.title)+'</h1><p class="quiet">Version '+esc(d.version)+' · Archived '+esc(date(d.created_at))+'</p><p class="summary">'+esc(d.content.summary)+'</p>'+sourceLink(d)+'<div class="actions"><button id="download">Download Markdown backup</button><button id="copy">Copy proposal</button></div>'+sections.map((s,i)=>'<section class="doc-section" id="section-'+i+'"><h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(x=>'<p>'+esc(x)+'</p>').join('')+(s.examples||[]).map(x=>'<div class="example">'+esc(x)+'</div>').join('')+'</section>').join('')+'<section class="discussion" id="discussion"><h2>Private development discussion</h2><p class="quiet">Fictional editorial voices and your own notes. This discussion is stored in your private account library and excluded from public autonomous generation.</p><form id="compose" class="composer"><label for="body" id="reply-label">Add a comment or development note</label><textarea id="body" maxlength="5000" required placeholder="Add a thought…"></textarea><div class="actions"><button type="submit" class="primary">Post comment</button><button type="button" id="cancel" hidden>Cancel reply</button><button type="button" id="reload">Refresh discussion</button></div><span id="feedback" role="status" class="quiet"></span></form><div id="comments"></div></section>';
 toc.innerHTML='<h3>In this document</h3>'+sections.map((s,i)=>'<a href="#section-'+i+'">'+esc(s.heading)+'</a>').join('')+'<a href="#discussion">Discussion</a>';
 document.getElementById('download').onclick=download;document.getElementById('copy').onclick=async()=>{try{await navigator.clipboard.writeText(markdown());document.getElementById('copy').textContent='Copied'}catch{document.getElementById('copy').textContent='Use Markdown backup'}};
 document.getElementById('cancel').onclick=()=>setParent(null);document.getElementById('reload').onclick=loadComments;
 document.getElementById('compose').onsubmit=async e=>{e.preventDefault();const input=document.getElementById('body'),btn=e.currentTarget.querySelector('[type=submit]'),feedback=document.getElementById('feedback'),body=input.value.trim(),slug=selected.slug,replyTo=parent;if(!body)return;btn.disabled=true;try{const r=await client.from('nexus_development_comments').insert({owner_id:user.id,document_slug:slug,parent_id:replyTo,body});if(r.error)throw r.error;if(selected.slug!==slug)return;input.value='';setParent(null);feedback.textContent='Saved privately.';await loadComments()}catch(err){feedback.textContent='Could not save. Your draft remains here.';feedback.className='error';console.error(err)}finally{btn.disabled=false}};
 }
 function setParent(id){parent=id;const c=comments.find(x=>x.id===id);document.getElementById('reply-label').textContent=c?'Replying to '+(c.author_kind==='owner'?'your note':'u/'+c.author):'Add a comment or development note';document.getElementById('cancel').hidden=!c}
 function tree(){const byParent=new Map(),ids=new Set(comments.map(x=>x.id));for(const c of comments){const key=ids.has(c.parent_id)?c.parent_id:null;if(!byParent.has(key))byParent.set(key,[]);byParent.get(key).push(c)}
 const walk=(key,depth=0)=>{if(depth>30)return '';return (byParent.get(key)||[]).map(c=>'<article class="comment" id="comment-'+esc(c.id)+'"><div class="author">'+esc(c.author_kind==='owner'?'You':'u/'+c.author)+'</div><div class="meta">'+esc(c.author_kind==='owner'?'Private note':(c.main==='Neutral'?'No main':c.main+' main')+' · Fictional editorial user')+' · '+esc(date(c.created_at))+'</div><p>'+esc(c.body)+'</p><button data-reply="'+esc(c.id)+'">Reply</button>'+((byParent.get(c.id)||[]).length?'<div class="replies">'+walk(c.id,depth+1)+'</div>':'')+'</article>').join('')};
 return walk(null)||'<p class="empty">No comments yet.</p>'}
 async function loadComments(){const token=++epoch,slug=selected.slug;const r=await client.from('nexus_development_comments').select('id,parent_id,author_kind,author,main,body,created_at').eq('owner_id',user.id).eq('document_slug',slug).order('created_at',{ascending:true}).limit(1000);if(token!==epoch)return;const el=document.getElementById('comments');if(r.error){el.textContent='Could not load discussion. Refresh to retry.';return}comments=r.data||[];el.innerHTML=tree()}
 async function select(slug){epoch++;trackerDirty=()=>false;trackerPending=()=>false;selected=docs.find(d=>d.slug===slug)||docs[0];parent=null;comments=[];const u=new URL(location.href);u.searchParams.set('document',selected.slug);u.hash='';history.replaceState({},'',u);if(selected.slug==='dialogue-portraits'){await renderTracker()}else{render();await loadComments()}window.scrollTo(0,0)}
 list.onclick=e=>{const b=e.target.closest('[data-doc]');if(b){if(b.dataset.doc===selected?.slug)return;if(trackerPending())return;if(trackerDirty()&&!confirm('Leave unsaved portrait prompt edits?'))return;if(document.getElementById('body')?.value.trim()&&!confirm('Leave this unsent note?'))return;void select(b.dataset.doc)}};
 main.addEventListener('click',e=>{const b=e.target.closest('[data-reply]');if(b){setParent(b.dataset.reply);document.getElementById('body').focus();document.getElementById('compose').scrollIntoView({block:'center'})}});
 client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||!session){docs=[];selected=null;comments=[];epoch++;trackerDirty=()=>false;trackerPending=()=>false;deny('Your session ended. Sign in to reopen the private library.')}});
 await select(new URLSearchParams(location.search).get('document'));
}catch(e){error(e)}
})();