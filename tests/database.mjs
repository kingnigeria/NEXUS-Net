import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create table public.nexus_developer_verifications(user_id uuid);grant select on public.nexus_developer_verifications to service_role;");
await db.exec(await readFile(new URL('../supabase/migrations/20261201134005_knowledge_bridge.sql',import.meta.url),'utf8'));
for(const role of ['anon','authenticated']){
 await db.exec('set role '+role);
 for(const table of ['nexus_knowledge_versions','nexus_community_intelligence','nexus_knowledge_reviews'])await assert.rejects(db.query('select * from public.'+table),/permission denied/);
 await assert.rejects(db.query("select public.nexus_ingest_knowledge($1,$2,$3,$4,$5)",['a'.repeat(64),'b'.repeat(40),'main','candidate','[]']),/permission denied/);
 await db.exec('reset role');
}
await db.exec('set role service_role');
const args=['a'.repeat(64),'b'.repeat(40),'main','candidate','[]'];
await db.query('select public.nexus_ingest_knowledge($1,$2,$3,$4,$5)',args);
await db.query('select public.nexus_ingest_knowledge($1,$2,$3,$4,$5)',args);
assert.equal((await db.query('select * from public.nexus_knowledge_versions')).rows.length,1);
await assert.rejects(db.query('select public.nexus_ingest_knowledge($1,$2,$3,$4,$5)',[...args.slice(0,3),'changed','[]']),/immutable_version/);
await assert.rejects(db.exec("update public.nexus_knowledge_versions set state='release'"),/check constraint/);
assert.equal((await db.query('select state from public.nexus_knowledge_versions')).rows[0].state,'candidate');
const uid='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
await assert.rejects(db.query('select public.nexus_review_knowledge($1,$2,$3)',[args[0],uid,'release']),/developer_only/);
await db.exec("reset role;insert into auth.users values('"+uid+"');insert into public.nexus_developer_verifications values('"+uid+"');set role service_role;");
await db.query('select public.nexus_review_knowledge($1,$2,$3)',[args[0],uid,'release']);
assert.equal((await db.query('select approved_by,state from public.nexus_knowledge_versions')).rows[0].approved_by,uid);
await db.query('select public.nexus_review_knowledge($1,$2,$3)',[args[0],uid,'historical']);
assert.equal((await db.query('select count(*)::int as n from public.nexus_knowledge_reviews')).rows[0].n,2);
await assert.rejects(db.query('select public.nexus_review_knowledge($1,$2,$3)',['0'.repeat(64),uid,'release']),/unknown_version/);
await db.close();console.log('Database migration, grants, replay integrity, and release constraint passed.');
