-- =====================================================================
-- Sarhad Siege · weapons update (Burst Rifle, Wildcat, Energy Pistols, Legendary Grenade Launcher, new prices)
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
--
-- What it does:
--   1. Players who already own guns that got more expensive keep them. Their allowance grows by the
--      price difference first, so the anti-cheat never takes a gun or cash away because of the new prices.
--   2. Sets the server's price list (shop_prices) to the new game prices, including the two new guns.
-- If the anti-cheat tables were never installed (no shop_prices table), it does nothing and says so.
-- =====================================================================
do $$
begin
  if to_regclass('public.shop_prices') is null or to_regclass('public.wallets') is null then
    raise notice 'No shop_prices/wallets table: the anti-cheat SQL is not installed, so nothing to change.';
    return;
  end if;

  -- what every save is worth at the OLD prices
  create temp table old_value on commit drop as
    select p.id, public.save_value(p.save, p.id) as v from public.profiles p;

  -- the new prices (keep in step with js/weapons.js)
  insert into public.shop_prices (item, price) values
    ('carbine', 3000), ('shotgun', 3500), ('crossbow', 6700), ('sniper', 7500), ('gl', 45000), ('wildcat', 10000),
    ('spray', 1000), ('flare', 3000), ('daggers', 4500), ('revolver', 5000), ('smg', 6700), ('energy', 40000),
    ('strike1', 2000), ('strike2', 4000), ('ammo1', 2000), ('ammo2', 4000)
  on conflict (item) do update set price = excluded.price;

  -- owners keep their guns: add the price rise of what they already own to their allowance
  insert into public.wallets (id) select id from old_value on conflict (id) do nothing;
  update public.wallets w
     set allowance = w.allowance + greatest(public.save_value(p.save, p.id) - o.v, 0)
    from public.profiles p join old_value o on o.id = p.id
   where w.id = p.id;

  raise notice 'Weapon prices updated. Players keep everything they own.';
end $$;

-- to check afterwards:  select item, price from public.shop_prices order by price;
