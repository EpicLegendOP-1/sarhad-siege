-- =====================================================================
--  Sarhad Siege · anti-cheat and ban rules (run AFTER setup.sql, duel.sql, gift_weapons.sql, bank_money.sql)
--  Paste this whole file into Supabase > SQL Editor > New query > Run.
--  Safe to run again. Existing players keep everything they have today.
--
--  What it does:
--   1. Money and weapons: the server checks every save. Nobody can have more money + bought items
--      than the server counted them earning in real matches (plus what they had when this was installed).
--   2. Ban: locks the account itself (sign-in and token refresh refused), removes it from both
--      leaderboards and signs it out everywhere. The game kicks a banned player out within seconds.
--   3. Match results above what a real match can give are cut down and written to cheat_flags.
--   4. Banned players can't record duels either.
-- =====================================================================

-- ---------- prices the server uses to value a save (keep in step with the game's prices) ----------
create table if not exists public.shop_prices (
  item  text primary key,
  price integer not null check (price >= 0)
);
insert into public.shop_prices (item, price) values
  ('carbine', 3000), ('shotgun', 3500), ('crossbow', 6700), ('sniper', 7500), ('gl', 45000), ('wildcat', 10000),
  ('spray', 1000), ('flare', 3000), ('daggers', 4500), ('revolver', 5000), ('smg', 6700), ('energy', 40000),
  ('knife', 2500), ('chainsaw', 2000), ('katana', 6700), ('scythe', 5000), ('trowel', 20000),
  ('smoke', 1500), ('flash', 2000), ('satchel', 4000), ('freeze', 5000), ('medkit', 30000),
  ('strike1', 2000), ('strike2', 4000), ('ammo1', 2000), ('ammo2', 4000)
on conflict (item) do update set price = excluded.price;

-- ---------- each player's server-counted money ----------
create table if not exists public.wallets (
  id        uuid primary key references public.profiles(id) on delete cascade,
  earned    bigint not null default 0,   -- money from matches the server accepted (never goes down)
  allowance bigint not null default 0    -- what they already had when this file was first run
);

-- ---------- suspicious results, for the owner to look at in Table Editor ----------
create table if not exists public.cheat_flags (
  id      bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name    text,
  what    text not null,
  at      timestamptz not null default now()
);
create index if not exists cheat_flags_at on public.cheat_flags (at desc);

alter table public.shop_prices enable row level security;
alter table public.wallets     enable row level security;
alter table public.cheat_flags enable row level security;
-- no policies: the website key can't read or write these at all, only the functions below.
revoke all on public.shop_prices, public.wallets, public.cheat_flags from anon, authenticated;

create or replace function public.flag(uid uuid, what text) returns void
language sql security definer set search_path = '' as $$
  insert into public.cheat_flags (user_id, name, what)
  select uid, (select username from public.profiles where id = uid), left(what, 300);
$$;

-- what a save is worth: money in the bank + everything bought (gifts and starter guns are free)
create or replace function public.save_value(s jsonb, uid uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select
    (case when s ->> 'cash' ~ '^-?[0-9]{1,12}(\.[0-9]+)?$' then greatest(floor((s ->> 'cash')::numeric), 0) else 0 end)::bigint
    + coalesce((select sum(sp.price) from public.shop_prices sp
                where jsonb_typeof(s -> 'owned') = 'array'
                  and sp.item in (select jsonb_array_elements_text(s -> 'owned'))
                  and sp.item not in (select g.weapon from public.grants g where g.user_id = uid)), 0)
    + (case when s ->> 'strike' ~ '^[0-9]+$' and (s ->> 'strike')::int >= 1 then (select price from public.shop_prices where item = 'strike1') else 0 end)
    + (case when s ->> 'strike' ~ '^[0-9]+$' and (s ->> 'strike')::int >= 2 then (select price from public.shop_prices where item = 'strike2') else 0 end)
    + (case when s ->> 'ammoLvl' ~ '^[0-9]+$' and (s ->> 'ammoLvl')::int >= 1 then (select price from public.shop_prices where item = 'ammo1') else 0 end)
    + (case when s ->> 'ammoLvl' ~ '^[0-9]+$' and (s ->> 'ammoLvl')::int >= 2 then (select price from public.shop_prices where item = 'ammo2') else 0 end);
$$;
revoke all on function public.save_value(jsonb, uuid), public.flag(uuid, text) from public, anon, authenticated;

-- every save from the game passes through here. Too much money is taken away first, then bought items.
create or replace function public.guard_save() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s jsonb := new.save;
  budget bigint; val bigint; over bigint; cash bigint; lvl int; it record;
  owned jsonb;
begin
  -- the owner editing in the Supabase dashboard is trusted; so are admin accounts
  if auth.uid() is null then return new; end if;
  if public.is_banned(new.id) then raise exception 'This account is banned.'; end if;
  if exists (select 1 from public.admins where user_id = new.id) or lower(new.username) = 'admin' then return new; end if;

  insert into public.wallets (id) values (new.id) on conflict (id) do nothing;
  select w.earned + w.allowance into budget from public.wallets w where w.id = new.id;

  -- tidy up odd values
  if jsonb_typeof(s -> 'owned') <> 'array' then s := jsonb_set(s, '{owned}', '["ar","pistol"]'); end if;
  lvl := case when s ->> 'strike' ~ '^[0-9]+$' then least((s ->> 'strike')::int, 2) else 0 end;
  s := jsonb_set(s, '{strike}', to_jsonb(lvl));
  lvl := case when s ->> 'ammoLvl' ~ '^[0-9]+$' then least((s ->> 'ammoLvl')::int, 2) else 0 end;
  s := jsonb_set(s, '{ammoLvl}', to_jsonb(lvl));
  cash := case when s ->> 'cash' ~ '^-?[0-9]{1,12}(\.[0-9]+)?$' then greatest(floor((s ->> 'cash')::numeric), 0)::bigint else 0 end;
  s := jsonb_set(s, '{cash}', to_jsonb(cash));

  val := public.save_value(s, new.id);
  if val > budget then
    over := val - budget;
    perform public.flag(new.id, 'save worth $' || val || ' but only $' || budget || ' earned; fixed');
    -- 1) take away extra money
    if cash > 0 then
      s := jsonb_set(s, '{cash}', to_jsonb(greatest(cash - over, 0)));
      over := over - least(cash, over);
    end if;
    -- 2) still too much: take back bought weapons, dearest first
    if over > 0 then
      for it in select sp.item, sp.price from public.shop_prices sp
                where sp.item in (select jsonb_array_elements_text(s -> 'owned'))
                  and sp.item not in (select g.weapon from public.grants g where g.user_id = new.id)
                order by sp.price desc loop
        exit when over <= 0;
        select coalesce(jsonb_agg(x), '[]'::jsonb) into owned from jsonb_array_elements_text(s -> 'owned') x where x <> it.item;
        s := jsonb_set(s, '{owned}', owned);
        over := over - it.price;
      end loop;
    end if;
    -- 3) and upgrades
    if over > 0 then s := jsonb_set(jsonb_set(s, '{strike}', '0'), '{ammoLvl}', '0'); end if;
  end if;
  -- the equipped guns must be owned
  if not (s -> 'owned') ? coalesce(s ->> 'pri', '') then s := jsonb_set(s, '{pri}', '"ar"'); end if;
  if not (s -> 'owned') ? coalesce(s ->> 'sec', '') then s := jsonb_set(s, '{sec}', '"pistol"'); end if;
  if not (s -> 'owned') ? coalesce(s ->> 'mel', '') then s := jsonb_set(s, '{mel}', '"fists"'); end if;
  if not (s -> 'owned') ? coalesce(s ->> 'utl', '') then s := jsonb_set(s, '{utl}', '"grenade"'); end if;
  if not (s -> 'owned') ? 'ar' then s := jsonb_set(s, '{owned}', (s -> 'owned') || '"ar"'); end if;
  if not (s -> 'owned') ? 'pistol' then s := jsonb_set(s, '{owned}', (s -> 'owned') || '"pistol"'); end if;
  if not (s -> 'owned') ? 'fists' then s := jsonb_set(s, '{owned}', (s -> 'owned') || '"fists"'); end if;
  if not (s -> 'owned') ? 'grenade' then s := jsonb_set(s, '{owned}', (s -> 'owned') || '"grenade"'); end if;
  new.save := s;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update of save on public.profiles
  for each row execute function public.guard_save();

-- money the server accepts from matches goes into the wallet (also when the owner removes a score)
create or replace function public.wallet_from_board() returns trigger
language plpgsql security definer set search_path = '' as $$
declare gain bigint := new.earned - case when tg_op = 'UPDATE' then old.earned else 0 end;
begin
  if gain > 0 then
    insert into public.wallets as w (id, earned) values (new.id, gain)
    on conflict (id) do update set earned = w.earned + gain;
  end if;
  return new;
end $$;
drop trigger if exists leaderboard_wallet on public.leaderboard;
create trigger leaderboard_wallet after insert or update of earned on public.leaderboard
  for each row execute function public.wallet_from_board();

-- first run only: everyone keeps what they have now
insert into public.wallets (id, earned, allowance)
select p.id, coalesce(l.earned, 0), greatest(public.save_value(p.save, p.id) - coalesce(l.earned, 0), 0)
from public.profiles p left join public.leaderboard l on l.id = p.id
on conflict (id) do nothing;

-- ---------- match results: cut down to what a real match can give ----------
create or replace function public.record_match(p_score integer, p_kills integer, p_dmg bigint, p_cash integer, p_won boolean)
returns public.leaderboard
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  started timestamptz;
  secs numeric;
  uname text;
  r public.leaderboard;
  cap_score integer; cap_kills integer; cap_dmg bigint; cap_cash integer;
begin
  if uid is null then raise exception 'Not signed in.'; end if;
  if public.is_banned(uid) then raise exception 'This account is banned.'; end if;
  delete from public.matches where user_id = uid returning started_at into started;
  if started is null then raise exception 'No match in progress.'; end if;
  secs := least(extract(epoch from now() - started), 3 * 3600);
  p_score := greatest(coalesce(p_score, 0), 0); p_kills := greatest(coalesce(p_kills, 0), 0);
  p_dmg := greatest(coalesce(p_dmg, 0), 0);     p_cash := greatest(coalesce(p_cash, 0), 0);
  -- a full 4-wave win gives about 14 000 score, 80 kills and $3 000, and takes several minutes
  cap_score := least(1500 + secs * 60, 25000);
  cap_kills := least(10 + secs * 0.6, 150);
  cap_dmg   := least(3000 + secs * 150, 60000);
  cap_cash  := least(300 + secs * 20, 6000);
  if p_score > cap_score or p_kills > cap_kills or p_dmg > cap_dmg or p_cash > cap_cash then
    perform public.flag(uid, format('match too big for %ss: score %s kills %s dmg %s cash %s; cut down', round(secs), p_score, p_kills, p_dmg, p_cash));
    p_score := least(p_score, cap_score); p_kills := least(p_kills, cap_kills);
    p_dmg := least(p_dmg, cap_dmg);       p_cash := least(p_cash, cap_cash);
  end if;
  select username into uname from public.profiles where id = uid;
  insert into public.leaderboard as l (id, name, best, dmg, kills, maps, earned, games, updated_at)
  values (uid, coalesce(uname, 'Player'), p_score, p_dmg, p_kills,
          case when p_won and secs >= 90 then 1 else 0 end, p_cash, 1, now())
  on conflict (id) do update set
    name = excluded.name,
    best = greatest(l.best, excluded.best),
    dmg = l.dmg + excluded.dmg,
    kills = l.kills + excluded.kills,
    maps = l.maps + excluded.maps,
    earned = l.earned + excluded.earned,
    games = l.games + 1,
    updated_at = now()
  returning * into r;
  return r;
end $$;

-- ---------- ban and unban (owner only) ----------
create or replace function public.admin_ban(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uname text; best integer;
begin
  if not public.is_admin() then raise exception 'Only the owner can ban.'; end if;
  if p_user is null or p_user = auth.uid() then raise exception 'You cannot ban yourself.'; end if;
  if exists (select 1 from public.admins where user_id = p_user) then raise exception 'Remove them from admins first.'; end if;
  select username into uname from public.profiles where id = p_user;
  if uname is null then raise exception 'No such player.'; end if;
  select l.best into best from public.leaderboard l where l.id = p_user;
  insert into public.bans (user_id, name, best) values (p_user, uname, coalesce(best, 0))
  on conflict (user_id) do nothing;
  delete from public.leaderboard where id = p_user;
  if to_regclass('public.duel_stats') is not null then execute 'delete from public.duel_stats where id = $1' using p_user; end if;
  delete from public.matches where user_id = p_user;
  -- lock the account itself and sign it out on every device
  begin
    update auth.users set banned_until = 'infinity' where id = p_user;
    delete from auth.sessions where user_id = p_user;
  exception when others then
    perform public.flag(p_user, 'ban: could not lock the sign-in itself (' || sqlerrm || '); the game still blocks them');
  end;
end $$;

create or replace function public.admin_unban(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only the owner can unban.'; end if;
  delete from public.bans where user_id = p_user;
  begin
    update auth.users set banned_until = null where id = p_user;
  exception when others then null;
  end;
end $$;

-- accounts banned before this file: lock them too
do $$ begin
  update auth.users u set banned_until = 'infinity' from public.bans b where b.user_id = u.id and u.banned_until is null;
exception when others then null;
end $$;

-- the game asks this every few seconds; a banned player is kicked out
create or replace function public.am_i_banned() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and public.is_banned(auth.uid());
$$;

revoke all on function public.admin_ban(uuid), public.admin_unban(uuid), public.am_i_banned(),
  public.guard_save(), public.wallet_from_board() from public, anon, authenticated;
grant execute on function public.admin_ban(uuid), public.admin_unban(uuid), public.am_i_banned() to authenticated;

-- ---------- duels: banned players can't record results ----------
do $$ begin
  if to_regprocedure('public.record_duel(text, text, integer, integer)') is not null then
    execute $f$
      create or replace function public.duel_not_banned() returns trigger
      language plpgsql security definer set search_path = '' as $g$
      begin
        if new.user_id = auth.uid() and public.is_banned(new.user_id) then raise exception 'This account is banned.'; end if;
        return new;
      end $g$;
      drop trigger if exists duels_not_banned on public.duels;
      create trigger duels_not_banned before insert or update on public.duels
        for each row execute function public.duel_not_banned();
    $f$;
  end if;
end $$;

-- =====================================================================
--  Useful checks for the owner (select one, then Run):
--  who has Control panel power:
--    select p.username from public.admins a join public.profiles p on p.id = a.user_id;
--  latest cheat flags:
--    select name, what, at from public.cheat_flags order by at desc limit 50;
-- =====================================================================
