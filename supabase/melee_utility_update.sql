-- =====================================================================
-- Sarhad Siege · Melee & Utility update (Knife, Chainsaw, Katana, Scythe, Trowel,
-- Smoke Grenade, Flashbang, Satchel, Freeze Ray, Medkit)
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
--
-- What it does:
--   1. Adds the new melee and utility items to the server's price list (shop_prices), so the
--      anti-cheat counts them like guns. Fists and Grenade are free starter items (no row needed).
--   2. Anyone who somehow already owns one keeps it: their allowance grows by the difference.
-- If the anti-cheat tables were never installed (no shop_prices table), it does nothing and says so.
-- =====================================================================
do $$
begin
  if to_regclass('public.shop_prices') is null or to_regclass('public.wallets') is null then
    raise notice 'No shop_prices/wallets table: the anti-cheat SQL is not installed, so nothing to change.';
    return;
  end if;

  create temp table old_value on commit drop as
    select p.id, public.save_value(p.save, p.id) as v from public.profiles p;

  -- keep in step with js/weapons.js
  insert into public.shop_prices (item, price) values
    ('knife', 2500), ('chainsaw', 2000), ('katana', 6700), ('scythe', 5000), ('trowel', 20000),
    ('smoke', 1500), ('flash', 2000), ('satchel', 4000), ('freeze', 5000), ('medkit', 30000)
  on conflict (item) do update set price = excluded.price;

  insert into public.wallets (id) select id from old_value on conflict (id) do nothing;
  update public.wallets w
     set allowance = w.allowance + greatest(public.save_value(p.save, p.id) - o.v, 0)
    from public.profiles p join old_value o on o.id = p.id
   where w.id = p.id;

  raise notice 'Melee and utility prices added. Players keep everything they own.';
end $$;

-- to check afterwards:  select item, price from public.shop_prices order by price;
