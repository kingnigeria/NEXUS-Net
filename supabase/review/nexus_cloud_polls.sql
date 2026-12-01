-- Additive review candidate. Apply through the authorized migration workflow after review.
create schema if not exists nexus_poll_private;
revoke all on schema nexus_poll_private from public, anon, authenticated;
create table if not exists nexus_poll_private.definitions (
 ref text primary key, options jsonb not null check(jsonb_typeof(options)='array' and jsonb_array_length(options) between 2 and 5)
);
create table if not exists nexus_poll_private.personas (
 handle text primary key, main text not null
);
insert into nexus_poll_private.personas(handle,main) values
('BumwatchArtea','Neutral'),
('HalfOpenInterval','Neutral'),
('CloverLeafCasino','Renault'),
('BanamiTaxiService','Banami'),
('ArchiveCartographer','Serre'),
('LittleMissCannon','Lua'),
('NoueConfessional','Noue'),
('CollarLinkWitness','Grix'),
('CanopyCFO','Delia'),
('EtchantEnjoyer','Gremory'),
('WestermarkLocal','Banami'),
('UIUnpaidIntern','Neutral'),
('RiftMailboxAnon','Neutral'),
('MalcodaMarketIndex','Malcoda'),
('AperturaEnjoyer','Aiax & Atena'),
('ArteaTranslationTeam','Neutral'),
('CritRateApologist','Neutral'),
('TideborneSketchbook','Malcoda'),
('DebtNation','Xie Moyin'),
('TwoSeedConfidence','Neutral'),
('ActuallyReadsKits','Neutral'),
('AV_Janitor','Neutral'),
('DataBankIntern','Neutral'),
('ReginaFanclub','Neutral'),
('RiggedSinceDayOne','Gremory'),
('ReagentSafetyInspector','Gremory'),
('GremoryLabEthics','Gremory'),
('WhitefireApologist','Vega'),
('CrownOfAshes','Vega'),
('FortySevenPercent','Vega'),
('AshveilHeart','Vega'),
('DebtCollector_200','Xie Moyin'),
('FrenzyFingerPain','Xie Moyin'),
('DebtTimingLab','Xie Moyin'),
('ZoneApologist','Serre'),
('NotAnActualTC','Serre'),
('FoggyGlasses','Serre'),
('SerreWardrobe','Serre'),
('SankofaStockholder','Nsoromma'),
('EbanRecipient','Nsoromma'),
('SankofaAnimationClub','Nsoromma'),
('CasinoMain','Renault'),
('QuarryTax','Renault'),
('NormalAttackVictim','Renault'),
('BalthazarsUnion','Lua'),
('LuasLegalGuardian','Lua'),
('ColdShoulderElf','Delia'),
('NightshadeSavingsAccount','Delia'),
('WinterMemorial','Delia'),
('NightshadeLoreNerd','Delia'),
('OneEffigyTooFew','Delia'),
('GrixDefenseLeague','Grix'),
('BleedAndBelieve','Grix'),
('RetaliationLobby','Astarte'),
('TrespassOnMyLawn','Astarte'),
('AstarteFrontline','Astarte'),
('PinkFlameNurse','Vindell'),
('RefusalToCope','Vindell'),
('NoEyesStillHits','Planos'),
('SolarFlareDefender','Planos'),
('GlintAccountant','Planos'),
('Timeline.exe','Asteria'),
('GodEngineLeaker','Asteria'),
('AuditTheSun','Asteria'),
('AsteriaCalendarClub','Asteria'),
('SixOfSixAgain','Hanae'),
('NoMoreCaps','Hanae'),
('HimitsuDefenseForce','Hanae'),
('PrayForTulia','Hanae'),
('JellyfishPropaganda','Hanae'),
('HanaeWardrobe','Hanae'),
('TwentyPercentAndADream','Banami'),
('SwapEconomist','Banami'),
('APBudgetOffice','Kallen'),
('ResourceSeamIntern','Kallen'),
('SymbioticTaxation','Kallen'),
('Kallen2ndOpinion','Kallen'),
('TheRealCarryIsRent','Malcoda'),
('GoldLeafScholar','Malcoda'),
('ShipTaxCollector','Malcoda'),
('GoldenSpoonEnjoyer','Malcoda'),
('FuinWitness','Ipheion'),
('FourKarmaAndNoBitches','Ipheion'),
('DoTDoesNotCrit','Ipheion'),
('RienComboSurvivor','Rien'),
('KataAccounting','Rien'),
('EnergyIsNotFree','Rien'),
('RienInputBuffer','Rien'),
('PleaseFixMyKata','Rien'),
('MrSanctuary','Noue'),
('ParryStandard','Noue'),
('DEFMathEnjoyer','Noue'),
('AiaxGymMembership','Aiax & Atena'),
('AtenaApologist','Aiax & Atena'),
('CrackedShieldEnjoyer','Aiax & Atena'),
('AtenaEnthusiast','Aiax & Atena')
on conflict(handle) do nothing;
create table if not exists nexus_poll_private.simulated_votes (
 ref text not null references nexus_poll_private.definitions(ref), handle text not null references nexus_poll_private.personas(handle), option_index integer not null check(option_index between 0 and 4), primary key(ref,handle)
);
create table if not exists nexus_poll_private.account_votes (
 ref text not null references nexus_poll_private.definitions(ref), user_id uuid not null references auth.users(id) on delete cascade, option_index integer not null check(option_index between 0 and 4), voted_at timestamptz not null default now(), primary key(ref,user_id)
);
alter table nexus_poll_private.definitions enable row level security;
alter table nexus_poll_private.personas enable row level security;
alter table nexus_poll_private.simulated_votes enable row level security;
alter table nexus_poll_private.account_votes enable row level security;
revoke all on all tables in schema nexus_poll_private from public, anon, authenticated;
-- Internal function intentionally privileged; no direct table access. Only derives options from trusted stored data.
create or replace function nexus_poll_private.vote(p_ref text,p_option integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid:=auth.uid(); opts jsonb; chosen integer; tally jsonb; sim_count integer; real_count integer;
begin
 if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'Sign in required' using errcode='42501'; end if;
 if p_ref is null or length(p_ref)>80 or p_ref !~ '^(local-ambient-[1-9][0-9]{0,15}|[0-9]{1,9})$' then raise exception 'Unknown poll' using errcode='22023'; end if;
 select d.options into opts from nexus_poll_private.definitions d where d.ref=p_ref;
 if opts is null and p_ref ~ '^local-ambient-' then
  select b.content->'post'->'poll' into opts from public.nexus_ambient_batches b where b.id=substring(p_ref from 15)::bigint;
 end if;
 if opts is null or jsonb_typeof(opts)<>'array' then raise exception 'Unknown poll' using errcode='22023'; end if;
 if jsonb_array_length(opts) not between 2 and 5 or exists(select 1 from jsonb_array_elements(opts) x where jsonb_typeof(x)<>'string' or length(x#>>'{}') not between 1 and 180) then raise exception 'Invalid poll' using errcode='22023'; end if;
 if (select count(distinct lower(btrim(x))) from jsonb_array_elements_text(opts) x)<>jsonb_array_length(opts) then raise exception 'Invalid poll options' using errcode='22023'; end if;
 if p_option is not null then
  if p_option<0 or p_option>=jsonb_array_length(opts) then raise exception 'Invalid option' using errcode='22023'; end if;
  insert into nexus_poll_private.definitions(ref,options) values(p_ref,opts) on conflict(ref) do nothing;
  select d.options into opts from nexus_poll_private.definitions d where d.ref=p_ref for update;
  -- Stable participation and main affinity. Deterministic simulation, not AI-inferred voter intent.
  if not exists(select 1 from nexus_poll_private.simulated_votes v where v.ref=p_ref) then
   insert into nexus_poll_private.simulated_votes(ref,handle,option_index)
   select p_ref,p.handle,(select (o.n-1)::integer from jsonb_array_elements_text(opts) with ordinality o(label,n)
    order by (case when p.main<>'Neutral' and strpos(lower(o.label),lower(p.main))>0 then 1 else 0 end) desc,
     md5(p_ref||':'||p.handle||':'||o.n) desc limit 1)
   from nexus_poll_private.personas p
   where (('x'||substr(md5(p_ref||':'||p.handle||':participate'),1,8))::bit(32)::bigint % 100)<72
   on conflict do nothing;
  end if;
  insert into nexus_poll_private.account_votes(ref,user_id,option_index) values(p_ref,uid,p_option) on conflict(ref,user_id) do nothing;
 end if;
 select v.option_index into chosen from nexus_poll_private.account_votes v where v.ref=p_ref and v.user_id=uid;
 if chosen is null then return jsonb_build_object('selected',null,'options',opts); end if;
 select count(*) into sim_count from nexus_poll_private.simulated_votes v where v.ref=p_ref;
 select count(*) into real_count from nexus_poll_private.account_votes v where v.ref=p_ref;
 select jsonb_agg((select count(*) from (
 select v.option_index from nexus_poll_private.simulated_votes v where v.ref=p_ref
 union all select v.option_index from nexus_poll_private.account_votes v where v.ref=p_ref
 ) votes where votes.option_index=o.n-1) order by o.n) into tally from jsonb_array_elements(opts) with ordinality o(label,n);
 return jsonb_build_object('selected',chosen,'options',opts,'counts',tally,'simulated',sim_count,'accounts',real_count);
end $$;
revoke all on function nexus_poll_private.vote(text,integer) from public,anon,authenticated;
grant usage on schema nexus_poll_private to authenticated;
grant execute on function nexus_poll_private.vote(text,integer) to authenticated;
create or replace function public.nexus_poll_vote(p_ref text,p_option integer default null)
returns jsonb language sql security invoker set search_path = '' as $$
 select nexus_poll_private.vote(p_ref,p_option);
$$;
revoke all on function public.nexus_poll_vote(text,integer) from public,anon,authenticated;
grant execute on function public.nexus_poll_vote(text,integer) to authenticated;
