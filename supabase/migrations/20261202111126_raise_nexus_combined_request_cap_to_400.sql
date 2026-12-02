-- Applied to production 2026-12-02; retain authentication, cooldowns and six ambient reservations.
CREATE OR REPLACE FUNCTION public.nexus_reserve_ai_job(p_user uuid, p_target text)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
perform pg_advisory_xact_lock(875314);
if not exists(select 1 from public.nexus_ai_allowlist where user_id=p_user) then return 'disabled'; end if;
if exists(select 1 from public.nexus_ai_jobs where user_id=p_user and target_id=p_target) then return 'already'; end if;
if exists(select 1 from public.nexus_ai_jobs where requested_at>now()-interval '15 seconds') then return 'cooldown'; end if;
if (select count(*) from public.nexus_ai_jobs where requested_at>now()-interval '24 hours') >=394 then return 'daily_limit'; end if;
if (select count(*) from public.nexus_ai_jobs where requested_at>now()-interval '24 hours')+(select count(*) from public.nexus_ambient_jobs where requested_at>now()-interval '24 hours') >=400 then return 'daily_limit'; end if;
insert into public.nexus_ai_jobs(user_id,target_id) values(p_user,p_target);return 'reserved';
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
if (select count(*) from public.nexus_ai_jobs where requested_at>now()-interval '24 hours')+(select count(*) from public.nexus_ambient_jobs where requested_at>now()-interval '24 hours') >=400 then return 'daily_limit'; end if;
insert into public.nexus_ambient_jobs(slot) values(p_slot);return 'reserved';
end $function$;
