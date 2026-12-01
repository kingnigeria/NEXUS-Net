-- Additive, server-only knowledge. No changes to polls, accounts, jobs or quotas.
create table public.nexus_knowledge_versions (
 id text primary key check (id ~ '^[a-f0-9]{64}$'),
 source_commit text not null check (source_commit ~ '^[a-f0-9]{40}$'),
 source_ref text not null,
 label text not null,
 records jsonb not null check (jsonb_typeof(records)='array' and jsonb_array_length(records)<=500),
 state text not null default 'candidate' check(state in ('candidate','release','historical','proposal')),
 received_at timestamptz not null default now(),
 approved_by uuid references auth.users(id), approved_at timestamptz,
 check (state <> 'release' or (approved_by is not null and approved_at is not null))
);
create table public.nexus_community_intelligence (
 scope text not null, handle text not null, profile jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(scope,handle),
 check(scope='public' or scope ~ '^[0-9a-f-]{36}$')
);
alter table public.nexus_knowledge_versions enable row level security;
alter table public.nexus_community_intelligence enable row level security;
revoke all on public.nexus_knowledge_versions, public.nexus_community_intelligence from public,anon,authenticated;
grant select,insert,update on public.nexus_knowledge_versions, public.nexus_community_intelligence to service_role;
-- Duplicate identical payloads are idempotent; changing an immutable ID is forbidden.
-- Ingestion has no authority to approve a release.
create function public.nexus_ingest_knowledge(p_id text,p_commit text,p_ref text,p_label text,p_records jsonb)
returns text language plpgsql security invoker set search_path='' as $$
begin
 insert into public.nexus_knowledge_versions(id,source_commit,source_ref,label,records)
 values(p_id,p_commit,p_ref,p_label,p_records) on conflict(id) do nothing;
 if not exists(select 1 from public.nexus_knowledge_versions where id=p_id and source_commit=p_commit
 and source_ref=p_ref and label=p_label and records=p_records) then raise exception 'immutable_version'; end if;
 return p_id;
end $$;
revoke all on function public.nexus_ingest_knowledge(text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.nexus_ingest_knowledge(text,text,text,text,jsonb) to service_role;
create table public.nexus_knowledge_reviews (
 id bigint generated always as identity primary key,
 version_id text not null references public.nexus_knowledge_versions(id),
 actor_id uuid not null references auth.users(id),
 state text not null check(state in ('candidate','release','historical','proposal')),
 created_at timestamptz not null default now()
);
alter table public.nexus_knowledge_reviews enable row level security;
revoke all on public.nexus_knowledge_reviews from public,anon,authenticated;
grant select,insert on public.nexus_knowledge_reviews to service_role;
grant usage,select on sequence public.nexus_knowledge_reviews_id_seq to service_role;
create function public.nexus_review_knowledge(p_id text,p_user uuid,p_state text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.nexus_developer_verifications where user_id=p_user) then raise exception 'developer_only'; end if;
 update public.nexus_knowledge_versions set state=p_state,
 approved_by=case when p_state='release' then p_user else null end,
 approved_at=case when p_state='release' then clock_timestamp() else null end where id=p_id;
 if not found then raise exception 'unknown_version'; end if;
 insert into public.nexus_knowledge_reviews(version_id,actor_id,state) values(p_id,p_user,p_state);
end $$;
revoke all on function public.nexus_review_knowledge(text,uuid,text) from public,anon,authenticated;
grant execute on function public.nexus_review_knowledge(text,uuid,text) to service_role;
