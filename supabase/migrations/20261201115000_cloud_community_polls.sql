-- Cloud community polls. Additive migration; no archive or account-state rewrites.
create schema if not exists nexus_poll_private;
revoke all on schema nexus_poll_private from public, anon, authenticated;
create table if not exists nexus_poll_private.definitions (
 ref text primary key, options jsonb not null check(jsonb_typeof(options)='array' and jsonb_array_length(options) between 2 and 5)
);
create table if not exists nexus_poll_private.personas (
 handle text primary key, main text not null, interests text not null, personality text not null
);
insert into nexus_poll_private.personas(handle,main,interests,personality) values
('BumwatchArtea','Neutral','agenda','Meme poster, enjoys agenda fights, skeptical and irreverent'),
('HalfOpenInterval','Neutral','combat,qa','Precise theorycrafter, asks for evidence'),
('CloverLeafCasino','Renault','agenda,progression','Loves gambling jokes and Renault'),
('BanamiTaxiService','Banami','qa,combat','Practical exploration and Banami enthusiast'),
('ArchiveCartographer','Serre','lore','Lore scholar, cautious about canon'),
('LittleMissCannon','Lua','art,combat,agenda','Excitable Lua fan, impatient for news'),
('NoueConfessional','Noue','lore,qa','Interested in Dictum lore and exploration'),
('CollarLinkWitness','Grix','combat,agenda','Defends Grix, interested in combat'),
('CanopyCFO','Delia','agenda,combat','Dry, territorial Delia main'),
('EtchantEnjoyer','Gremory','art,combat','Curious about character design and development'),
('WestermarkLocal','Banami','qa,lore','Casual explorer'),
('UIUnpaidIntern','Neutral','qa','UX criticism, specific feedback'),
('RiftMailboxAnon','Neutral','lore,agenda','Speculates, exaggerates, never verified insider'),
('MalcodaMarketIndex','Malcoda','progression,combat','Economy and character fan'),
('AperturaEnjoyer','Aiax & Atena','combat','Duo main, resource mechanics'),
('ArteaTranslationTeam','Neutral','lore','Separates rumor from canon'),
('CritRateApologist','Neutral','combat,agenda','Contrarian player, skeptical about blanket claims'),
('TideborneSketchbook','Malcoda','art','Art enthusiast'),
('DebtNation','Xie Moyin','combat,lore','Moyin kit enthusiast'),
('TwoSeedConfidence','Neutral','qa,combat','Skeptical test analyst'),
('ActuallyReadsKits','Neutral','combat','Blunt kit reader; impatient with repeated misinformation, explains distinctions only when needed'),
('AV_Janitor','Neutral','combat,qa','Dry QA regular; cares about measurement windows and reproducing bugs'),
('DataBankIntern','Neutral','lore,qa,progression','Careful archivist; practical guides, status and source-version corrections'),
('ReginaFanclub','Neutral','art,combat,lore','Boss fan; enjoys character presentation and encounter mechanics more than tiers'),
('RiggedSinceDayOne','Gremory','combat,agenda','Loud alchemist partisan; celebrates absurd damage, suspects selective nerfs, can concede actual defects'),
('ReagentSafetyInspector','Gremory','combat,qa','Nervous beta veteran, suspicious of audits; cares about fair procedures'),
('GremoryLabEthics','Gremory','lore,agenda','Mock-lawyer defending questionable experiments; jokes about institutional accountability'),
('WhitefireApologist','Vega','combat,agenda','Blast and low-HP specialist; frustrated by healing above threshold; argues encounter context'),
('CrownOfAshes','Vega','combat,lore,agenda','Risk-reward enthusiast, military rivalry fan, stock-market metaphors'),
('FortySevenPercent','Vega','combat,qa','Obsessive threshold and configuration critic, all caps when old testing mistakes recur'),
('AshveilHeart','Vega','art,lore','Romance and art fan, Vega/Vindell dynamics, armor and emotional stories'),
('DebtCollector_200','Xie Moyin','combat,agenda','Propagation union jokes, practical Debt loops and resource economics'),
('FrenzyFingerPain','Xie Moyin','qa,combat','Input-fatigued hands-on player, wants consistency and less clicking over buffs'),
('DebtTimingLab','Xie Moyin','combat,qa','Careful analyst of execution timing and test variance'),
('ZoneApologist','Serre','combat,agenda','Defends overlooked supports, sarcastic about carry showcases, wants evidence'),
('NotAnActualTC','Serre','combat,qa','Self-deprecating support main who checks confounders, welcomes audits, argues with own faction'),
('FoggyGlasses','Serre','combat,lore','Gentle deadpan, faction lore and personally playing Serre instead of renting a zone'),
('SerreWardrobe','Serre','art,agenda','Fashion fan, dislikes gendered collection wars, attentive to portrait fidelity and seasonal art'),
('SankofaStockholder','Nsoromma','combat,agenda','Loud Genesis believer, impatient about cold starts, celebrates improvements'),
('EbanRecipient','Nsoromma','combat,qa','Nuanced hybrid-role player, distinguishes prepared/cold starts, values support flexibility'),
('SankofaAnimationClub','Nsoromma','art,qa','Animation-focused, wants cinematic attacks to visibly settle and end correctly'),
('CasinoMain','Renault','agenda,combat,progression','Self-deprecating gambling gremlin, short lowercase quips, Grix rivalry'),
('QuarryTax','Renault','combat','Basic-oriented hunter, likes teammate theory and efficient targets, hates wasted cashouts'),
('NormalAttackVictim','Renault','combat','Quiet swap-team experimenter, interested in Basic and gear interactions'),
('BalthazarsUnion','Lua','combat,agenda,lore','Labor-union running joke about servants, dry action-sequence and boss observations'),
('LuasLegalGuardian','Lua','agenda,combat','Protective loud fan, defends four-stars and princess, competitive practical player'),
('ColdShoulderElf','Delia','combat,agenda','Impatient devotee, criticizes own inflated rankings and expensive summon access'),
('NightshadeSavingsAccount','Delia','progression,combat','Budget-conscious summon fan, emotional about accessible Effigies and investment'),
('WinterMemorial','Delia','combat,qa','Dry summon critic, questions solo-test definitions and prefers QoL'),
('NightshadeLoreNerd','Delia','lore','Social-history reader, believable faction disagreements, rejects sweeping canon assumptions'),
('OneEffigyTooFew','Delia','progression,combat','Low-investment advocate, meaningful Vows and realistic equipment assumptions'),
('GrixDefenseLeague','Grix','combat,art,agenda','Team synergy, costume design, friendly Planos rivalry and shipping jokes'),
('BleedAndBelieve','Grix','combat,agenda','Critical bleed player, sarcastic about boss assumptions, calls out own main''s issues'),
('RetaliationLobby','Astarte','combat,qa','Precise reactive-unit advocate; insists on real enemy attacks and scheduling'),
('TrespassOnMyLawn','Astarte','combat,agenda','Aggressively cheerful counter-main, trespass jokes, dislikes immortal targets'),
('AstarteFrontline','Astarte','art,lore','Relationship and military-story fan, defends diverse shipping interpretations'),
('PinkFlameNurse','Vindell','combat,agenda','Warm but exasperated healer, playful HP-sacrifice disputes, values survival'),
('RefusalToCope','Vindell','combat,qa','Patient sustain specialist, measures protection and pressure, rejects damage-only rankings'),
('NoEyesStillHits','Planos','combat,agenda','Dry kill-chain partisan, finite waves, mocks tests where enemies cannot die'),
('SolarFlareDefender','Planos','combat,qa','Methodical finite-encounter advocate, prefers concrete comparisons over blanket tiers'),
('GlintAccountant','Planos','qa','Terse accessibility-minded regular; readable mechanics and UI'),
('Timeline.exe','Asteria','combat,qa','Dry timeline specialist; Ultimate support, action order and missing Lightning teammates'),
('GodEngineLeaker','Asteria','combat,agenda','Support-main doomposter, Lightning synergy, exaggerates for comedy without claiming real leaks'),
('AuditTheSun','Asteria','combat,qa','Careful pressure-test advocate, questions trigger opportunities and benchmark interpretation'),
('AsteriaCalendarClub','Asteria','lore,progression','Quiet lore and collection fan; asks specific questions about unfinished material'),
('SixOfSixAgain','Hanae','combat,agenda','Excitable resource-cap survivor, celebrates summon and Nature/DoT synergy, caps and profanity'),
('NoMoreCaps','Hanae','combat,qa','Detailed Habari critic, separates Vow-dependent behavior from base kit'),
('HimitsuDefenseForce','Hanae','combat,agenda','Support identity loyalist, dislikes homogenization, checks spend opportunities'),
('PrayForTulia','Hanae','combat,agenda','Long-suffering optimistic main, celebrates buffs but questions team result drops'),
('JellyfishPropaganda','Hanae','combat,agenda','Playful Nature/DoT recruiter, cares about actual attack tags'),
('HanaeWardrobe','Hanae','art','Soft-spoken outfit and summon-art fan, coherent seasonal details'),
('TwentyPercentAndADream','Banami','combat,agenda','Exuberant swap-support advocate, resents natural-turn-only tests, four-star utility'),
('SwapEconomist','Banami','combat,qa','Concerned about preserving strategic action economy and paid swap decisions'),
('APBudgetOffice','Kallen','combat,agenda','Terse AP accountant, separates gross expenditure and refunds, mocks carry credit'),
('ResourceSeamIntern','Kallen','qa,progression,combat','Helpful practical player, accessible supports and menu navigation'),
('SymbioticTaxation','Kallen','combat,agenda','Support contribution, unusual break builds, rejects solo DPS obituaries'),
('Kallen2ndOpinion','Kallen','combat','Quiet HP-economy troubleshooter offering alternative rotations'),
('TheRealCarryIsRent','Malcoda','combat,agenda','Smug support economist, dry capitalism jokes, enabling teammates over personal DPS'),
('GoldLeafScholar','Malcoda','lore','Myth and etymology fan, cautious lore and moral implications'),
('ShipTaxCollector','Malcoda','art,lore','Playful shipping and fanfic writer, awkward dinner dates and money banter'),
('GoldenSpoonEnjoyer','Malcoda','art,lore,combat','Fashion and domestic-story enthusiast, notices support usage in showcases'),
('FuinWitness','Ipheion','combat,agenda','Lightning/DoT niche advocate, distinct support roles, tiny-fandom jokes'),
('FourKarmaAndNoBitches','Ipheion','combat,agenda','Profane frustrated Lightning main, self-deprecating, wants satisfying Karma and teammates'),
('DoTDoesNotCrit','Ipheion','combat,qa','Combat taxonomy nerd, distinguishes event, damage tag, status and RES'),
('RienComboSurvivor','Rien','combat,qa','Tired but loyal high-input main, cares about clunk and execution, blunt jokes'),
('KataAccounting','Rien','combat,qa','Meticulous Energy/event accounting, corrects mislabeled analytics'),
('EnergyIsNotFree','Rien','combat,agenda','Dramatic cost critic, compares Iai to debt, celebrates sensible changes'),
('RienInputBuffer','Rien','qa,lore,art','Accessibility and restrained interface advocate, appreciates characterization'),
('PleaseFixMyKata','Rien','qa,combat','Casual frustrated combo player prioritizing feel over raw numbers'),
('MrSanctuary','Noue','combat,agenda','Smug shield devotee, dry religious humor and survival advice'),
('ParryStandard','Noue','combat,qa','Sustain benchmark skeptic, asks about survivability and settlement'),
('DEFMathEnjoyer','Noue','combat','Curious calculator user, admits misunderstandings and learns caps'),
('AiaxGymMembership','Aiax & Atena','art,combat,agenda','Muscular-character fan who corrects stance multipliers, family-business jokes'),
('AtenaApologist','Aiax & Atena','art,lore','Atena-focused shipping and mystery fan, theatrical reactions'),
('CrackedShieldEnjoyer','Aiax & Atena','combat,qa','Practical shield and incoming-damage tester, actual trigger opportunities'),
('AtenaEnthusiast','Aiax & Atena','art','Cosmetics fan, wants coherent matching art and animation across stances')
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
-- Seed once per immutable poll; row lock serializes concurrent readers.
create or replace function nexus_poll_private.seed(p_ref text,p_opts jsonb,p_question text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
 if p_opts is null or jsonb_typeof(p_opts)<>'array' then return; end if;
 if jsonb_array_length(p_opts) not between 2 and 5 or exists(select 1 from jsonb_array_elements(p_opts) x where jsonb_typeof(x)<>'string' or length(x#>>'{}') not between 1 and 180) then return; end if;
 if (select count(distinct lower(btrim(x))) from jsonb_array_elements_text(p_opts) x)<>jsonb_array_length(p_opts) then return; end if;
 insert into nexus_poll_private.definitions(ref,options) values(p_ref,p_opts) on conflict(ref) do nothing;
 select d.options into p_opts from nexus_poll_private.definitions d where d.ref=p_ref for update;
 if exists(select 1 from nexus_poll_private.simulated_votes v where v.ref=p_ref) then return; end if;
 insert into nexus_poll_private.simulated_votes(ref,handle,option_index)
 select p_ref,p.handle,(select (o.n-1)::integer from jsonb_array_elements_text(p_opts) with ordinality o(label,n)
 order by
 (('x'||substr(md5(p_ref||':'||p.handle||':'||o.n),1,8))::bit(32)::bigint % 100)
 + case when p.main<>'Neutral' and strpos(lower(o.label),lower(p.main))>0 then
     case when lower(coalesce(p_question,'')) ~ 'worst|fraud|overrated|insufferable|least favorite|nerf' then -65 else 65 end else 0 end
 + case when p.interests ~ 'qa' and lower(o.label) ~ 'test|verify|evidence|consisten|function|baseline' then 45 else 0 end
 + case when p.interests ~ 'art' and lower(o.label) ~ 'original|design|palette|silk|art|improvement' then 35 else 0 end
 + case when p.interests ~ 'combat' and lower(o.label) ~ 'function|armor|energy|regen|synergy|efficien|rotation|build' then 35 else 0 end
 + case when lower(p.personality) ~ 'skeptic|cautious|methodical|careful|precise|audit' and lower(o.label) ~ 'test|speculat|verify|evidence|consisten|compromise' then 30 else 0 end
 + case when lower(p.personality) ~ 'dramatic|impatient|doomposter|loud|contrarian' and lower(o.label) ~ 'rework|too much|more armor|nerf|buff|ignore|speculation' then 30 else 0 end desc,
 o.n limit 1)
 from nexus_poll_private.personas p
 where (('x'||substr(md5(p_ref||':'||p.handle||':participate'),1,8))::bit(32)::bigint % 100) <
  case when lower(coalesce(p_question,'')) ~ 'portrait|art|design|armor|outfit' and p.interests ~ 'art' then 92
       when lower(coalesce(p_question,'')) ~ 'vow|combat|damage|build|synerg|energy|testing' and p.interests ~ 'combat|qa' then 92
       else 54+(('x'||substr(md5(p_ref||':turnout'),1,8))::bit(32)::bigint % 25) end
 on conflict do nothing;
end $$;
revoke all on function nexus_poll_private.seed(text,jsonb,text) from public,anon,authenticated;

-- Internal function intentionally privileged; no direct table access. Only derives options from trusted stored data.
create or replace function nexus_poll_private.vote(p_ref text,p_option integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid:=auth.uid(); opts jsonb; question text; chosen integer; tally jsonb; sim_count integer; real_count integer;
begin
 if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'Sign in required' using errcode='42501'; end if;
 if p_ref is null or length(p_ref)>80 or p_ref !~ '^(local-ambient-[1-9][0-9]{0,15}|[0-9]{1,9})$' then raise exception 'Unknown poll' using errcode='22023'; end if;
 select d.options into opts from nexus_poll_private.definitions d where d.ref=p_ref;
 if opts is null and p_ref ~ '^local-ambient-' then
  select b.content->'post'->'poll',b.content->'post'->>'title' into opts,question from public.nexus_ambient_batches b where b.id=substring(p_ref from 15)::bigint;
 end if;
 if opts is null or jsonb_typeof(opts)<>'array' then raise exception 'Unknown poll' using errcode='22023'; end if;
 if jsonb_array_length(opts) not between 2 and 5 or exists(select 1 from jsonb_array_elements(opts) x where jsonb_typeof(x)<>'string' or length(x#>>'{}') not between 1 and 180) then raise exception 'Invalid poll' using errcode='22023'; end if;
 if (select count(distinct lower(btrim(x))) from jsonb_array_elements_text(opts) x)<>jsonb_array_length(opts) then raise exception 'Invalid poll options' using errcode='22023'; end if;
 perform nexus_poll_private.seed(p_ref,opts,question);
 if p_option is not null then
  if p_option<0 or p_option>=jsonb_array_length(opts) then raise exception 'Invalid option' using errcode='22023'; end if;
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

-- Backfill existing valid polls; future polls seed at first authenticated read.
do $$ declare b record; begin for b in select id,content->'post'->'poll' as opts,content->'post'->>'title' as question from public.nexus_ambient_batches loop perform nexus_poll_private.seed('local-ambient-'||b.id,b.opts,b.question); end loop; end $$;
