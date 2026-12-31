const NEXUS_AMBIENT_URL="https://eqdnlwzeewjvbouldxpn.supabase.co", NEXUS_AMBIENT_KEY="sb_publishable_gc5xkUFJPh6vre5YqeabQw_84sZEHdK";

(function(global){
 const integer=x=>Number.isSafeInteger(x)&&x>0;
 const commentId=(id,i)=>1000000000000+id*100+i;
 const batchRef=id=>"local-ambient-"+id;
 const flatten=cs=>cs.flatMap(c=>[c,...flatten(c.replies||[])]);
 const has=Object.prototype.hasOwnProperty;
 const mediaFields=x=>x?.memeRecipe&&typeof x.memeRecipe==='object'?{memeRecipe:x.memeRecipe}:{};
 function apply(threads,batches){
  let changes=0;
  for(const row of batches){const id=Number(row.id),at=Date.parse(row.created_at),p=row.content?.post;if(!integer(id)||!Number.isFinite(at)||!p||!Array.isArray(p.comments)||typeof p.title!=="string"||typeof p.body!=="string")continue;
   let t=threads.find(x=>x.localId===batchRef(id));
   if(!t){t={localId:batchRef(id),ambient:true,author:p.author,main:p.main,sub:p.sub,title:p.title,body:p.body,flair:p.flair,votes:p.votes,age:0,createdAt:at,poll:Array.isArray(p.poll)?p.poll:[],...(typeof p.media==='string'?{media:p.media}:{}),...mediaFields(p),guideSlug:row.content.guideSlug||null,comments:[],archived:false,tab:p.title,status:window.NexusEra?.closeoutIds?.includes(id)?"Legacy final benchmark · deliberately authored editorial discussion":"Fictional community · AI-generated historical discussion"};threads.push(t);changes++}
   const nodes=new Map();for(const [i,c] of p.comments.entries()){const cid=commentId(id,i+1);let live=flatten(t.comments).find(x=>x.id===cid);if(!live){live={id:cid,user:c.user,main:c.main,body:c.body,score:c.score,createdAt:at,time:0,replies:[],pinned:false,ambient:true,...mediaFields(c)};const parent=nodes.get(c.parent);(parent?parent.replies:t.comments).push(live);changes++}nodes.set(i,live)}
  }
  for(const row of batches){const id=Number(row.id),at=Date.parse(row.created_at),ref=row.content?.followupRef;if(!integer(id)||!Number.isFinite(at)||typeof ref!=="string")continue;const t=/^\d+$/.test(ref)?threads[Number(ref)]:threads.find(x=>x.localId===ref);if(!t||t.localMine)continue;
   for(const [i,c] of (row.content.followups||[]).entries()){const cid=commentId(id,51+i);const cs=flatten(t.comments);if(cs.some(x=>x.id===cid))continue;const parent=cs.find(x=>x.id===c.parentId);(parent?parent.replies:t.comments).push({id:cid,user:c.user,main:c.main,body:c.body,score:c.score,createdAt:Math.max(at,parent?.createdAt||0,t.createdAt||0),time:0,replies:[],pinned:false,ambient:true,...mediaFields(c)});changes++}
  }return changes
 }
 let last=0,loading=false;
 async function fetchBatches(threads){if(loading)return 0;loading=true;let total=0;try{for(let page=0;page<40;page++){const r=await fetch(NEXUS_AMBIENT_URL+"/rest/v1/nexus_ambient_batches?select=id,created_at,content&id=gt."+last+"&order=id.asc&limit=250",{headers:{apikey:NEXUS_AMBIENT_KEY},signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error("ambient unavailable");const rows=await r.json();if(!Array.isArray(rows)||!rows.length)break;total+=apply(threads,rows);last=Number(rows[rows.length-1].id);if(rows.length<250)break}return total}catch{return total}finally{loading=false}}
 async function guideBatches(slug){if(!/^[a-z_]+$/.test(slug))return [];try{const r=await fetch(NEXUS_AMBIENT_URL+"/rest/v1/nexus_ambient_batches?select=id,created_at,content&content->>guideSlug=eq."+encodeURIComponent(slug)+"&order=id.desc&limit=30",{headers:{apikey:NEXUS_AMBIENT_KEY},signal:AbortSignal.timeout(7000)});if(!r.ok)return [];const rows=await r.json();return Array.isArray(rows)?rows.filter(row=>!window.NexusEra?.ambientArchive?.[Number(row.id)]):[]}catch{return []}}
 global.NexusAmbient={apply,fetchBatches,guideBatches};
})(window);
