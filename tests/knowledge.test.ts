import {selectFacts,validateBundle,seedPersona,knowledgeContext} from '../supabase/functions/_shared/knowledge.ts';
function assert(x:unknown,message='assertion'){if(!x)throw Error(message)}
const fact={id:'gremory_basic',category:'combat',title:'Gremory Basic',text:'Physical Basic damage.',tags:['gremory'],sourcePath:'src/content/characters/gremory/kit.js',sourceHash:'a'.repeat(64),spoiler:0};
const bundle={format:'nexus-knowledge-v1',repository:'kingnigeria/The-Nexus',commit:'a'.repeat(40),ref:'main',label:'Beta 0.2.5 owner review',records:[fact]};
const profile=seedPersona(['ActuallyReadsKits','Neutral','Precise kit reader','combat']);
const version={label:'approved',source_commit:'b'.repeat(40),state:'release',approved_by:'owner',approved_at:'2026-12-01T00:00:00Z',records:[fact,{...fact,id:'secret_story',title:'Gremory spoiler',spoiler:3}]};
Deno.test('candidate, proposal, history and unapproved release never become facts',()=>{
 for(const state of ['candidate','historical','proposal'])assert(selectFacts([{...version,state}], 'gremory',[profile]).length===0);
 assert(selectFacts([{...version,approved_by:null}], 'gremory',[profile]).length===0);
});
Deno.test('minimum story progress AND spoiler tolerance gates every participating persona',()=>{
 assert(selectFacts([version],'gremory',[profile]).length===1);
 assert(selectFacts([version],'gremory',[{...profile,storyProgress:3,spoilerTolerance:3}]).length===2);
 assert(selectFacts([version],'gremory',[profile,{...profile,storyProgress:10,spoilerTolerance:10}]).length===1);
});
Deno.test('newest approved complete baseline prevents stale mechanic fallback; context budget bounded',()=>{
 assert(selectFacts([version,{...version,approved_at:'2026-12-02',records:[]}],'gremory',[profile]).length===0);
 assert(selectFacts([version],'gremory',[profile],1).length===0);
 assert(selectFacts([version],'unrelated',[profile]).length===0);
});
Deno.test('bundle rejects credentials, traversal, duplicate records and unknown fields',()=>{
 validateBundle(bundle);
 for(const records of [[{...fact,text:'sb_secret_donotexport'}],[{...fact,sourcePath:'src/../../private.env'}],[fact,fact],[{...fact,hiddenLore:'private'}]]){
  let failed=false;try{validateBundle({...bundle,records})}catch{failed=true}assert(failed);
 }
});
Deno.test('persona initialization is idempotent, one bulk write, account scoped and preserves learned profile',async()=>{
 const calls:any[]=[],stored={...profile,opinions:['established belief'],storyProgress:2};
 const db=async(path:string,opts?:any)=>{calls.push({path,opts});if(opts)return null;if(path.startsWith('nexus_community'))return [{handle:'Reader',profile:stored}];return [version]};
 const uid='a'.repeat(8)+'-aaaa-aaaa-aaaa-'+'a'.repeat(12);
 const result=await knowledgeContext(db,uid,[['Reader','Neutral','Precise kit reader','combat']],'gremory');
 assert(calls.length===3&&calls[0].opts.headers.Prefer==='resolution=ignore-duplicates');
 assert(calls[1].path.includes('scope=eq.'+uid));assert(result.personas[0].opinions[0]==='established belief');
 assert(!JSON.stringify(result).includes('private account content'));
});
