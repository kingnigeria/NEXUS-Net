-- Initial applied migration; next migration corrects ambiguous table alias.
alter table public.nexus_ai_jobs add column retry_attempts timestamptz[] not null default '{}'::timestamptz[];
alter table public.nexus_ai_jobs add constraint nexus_ai_retry_attempt_bound check (cardinality(retry_attempts)<=3);
CREATE OR REPLACE FUNCTION public.nexus_reserve_ai_job(p_user uuid, p_target text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 j public.nexus_ai_jobs%rowtype;
 found_job boolean;
 n integer;
 last_attempt timestamptz;
 delay_seconds integer;
begin
 perform pg_advisory_xact_lock(875314);
 if not exists(select 1 from public.nexus_ai_allowlist where user_id=p_user) then return 'disabled'; end if;
 select * into j from public.nexus_ai_jobs where user_id=p_user and target_id=p_target;
 found_job:=found;
 if found_job then
   n:=cardinality(j.retry_attempts);
   last_attempt:=coalesce(j.retry_attempts[n],j.requested_at);
   if j.status='reserved' then
     if last_attempt>now()-interval '5 minutes' then return 'in_progress'; end if;
     return 'retry_exhausted';
   end if;
   if not (j.status='failed' or j.status ~ '^provider_(408|429|5[0-9][0-9])$') then return 'already'; end if;
   if n>=3 then return 'retry_exhausted'; end if;
   delay_seconds:=case n when 0 then 30 when 1 then 60 else 120 end;
   if last_attempt>now()-make_interval(secs=>delay_seconds) then return 'retry_wait'; end if;
 end if;
 if exists(select 1 from public.nexus_ai_jobs j2 cross join lateral unnest(array_prepend(j2.requested_at,j2.retry_attempts)) as a(ts) where a.ts>now()-interval '15 seconds') then return 'cooldown'; end if;
 if (select count(*) from public.nexus_ai_jobs j cross join lateral unnest(array_prepend(j.requested_at,j.retry_attempts)) as a(ts) where a.ts>now()-interval '24 hours')>=394 then return 'daily_limit'; end if;
 if (select count(*) from public.nexus_ai_jobs j cross join lateral unnest(array_prepend(j.requested_at,j.retry_attempts)) as a(ts) where a.ts>now()-interval '24 hours')+(select count(*) from public.nexus_ambient_jobs where requested_at>now()-interval '24 hours')>=400 then return 'daily_limit'; end if;
 if found_job then
   update public.nexus_ai_jobs set retry_attempts=array_append(retry_attempts,now()),status='reserved' where user_id=p_user and target_id=p_target;
 else
   insert into public.nexus_ai_jobs(user_id,target_id) values(p_user,p_target);
 end if;
 return 'reserved';
end $function$;

CREATE OR REPLACE FUNCTION public.nexus_reserve_ambient(p_token text, p_slot text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
perform pg_advisory_xact_lock(875314);
if not exists(select 1 from public.nexus_ambient_control where singleton and enabled and token_hash=sha256(convert_to(p_token,'UTF8'))) then return 'disabled'; end if;
if exists(select 1 from public.nexus_ambient_jobs where slot=p_slot) then return 'already'; end if;
if (select count(*) from public.nexus_ambient_jobs where requested_at>now()-interval '24 hours')>=6 then return 'daily_limit'; end if;
if exists(select 1 from public.nexus_ambient_jobs where requested_at>now()-interval '3 hours 50 minutes') then return 'cooldown'; end if;
if (select count(*) from public.nexus_ai_jobs j cross join lateral unnest(array_prepend(j.requested_at,j.retry_attempts)) as a(ts) where a.ts>now()-interval '24 hours')+(select count(*) from public.nexus_ambient_jobs where requested_at>now()-interval '24 hours') >=400 then return 'daily_limit'; end if;
insert into public.nexus_ambient_jobs(slot) values(p_slot);return 'reserved';
end $function$;
