-- Applied to hosted NEXUS-Net 2026-12-13 02:03:03 UTC.
-- Private question content is seeded separately from The-Nexus compendium.
create table public.nexus_design_council_state (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1 check (revision > 0),
 state jsonb not null default '{"schema":"nexus-design-council","version":1,"current":0,"answers":{},"drafts":{}}'::jsonb,
 updated_at timestamptz not null default now(),
 check (jsonb_typeof(state)='object' and state->>'schema'='nexus-design-council' and state->>'version'='1' and jsonb_typeof(state->'answers')='object' and jsonb_typeof(state->'drafts')='object' and octet_length(state::text)<=2000000)
);
alter table public.nexus_design_council_state enable row level security;
revoke all on public.nexus_design_council_state from public, anon, authenticated;
grant select on public.nexus_design_council_state to authenticated;
grant update (state,revision,updated_at) on public.nexus_design_council_state to authenticated;
create policy council_verified_owner_read on public.nexus_design_council_state for select to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.nexus_developer_verifications v where v.user_id=(select auth.uid())));
create policy council_verified_owner_update on public.nexus_design_council_state for update to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.nexus_developer_verifications v where v.user_id=(select auth.uid()))) with check (owner_id=(select auth.uid()) and exists(select 1 from public.nexus_developer_verifications v where v.user_id=(select auth.uid())));
insert into public.nexus_design_council_state(owner_id) select user_id from public.nexus_developer_verifications;
