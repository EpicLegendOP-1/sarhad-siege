-- =====================================================================
--  Sarhad Siege · exclusive skins check (needs duel.sql first)
--  Paste this whole file into Supabase > SQL Editor > New query > Run.
--  Safe to run again.
--
--  An exclusive skin (like EpicLegend, only for EpicLegendOP) is only shown
--  to the other player after their game asks the server who the rival really
--  is. Both players register each duel with their real account (duel_open),
--  so this answers with the username behind the rival's row. A player who
--  edits their game to claim someone else's account or skin gets no answer,
--  and the rival is drawn with a normal skin instead.
-- =====================================================================

create or replace function public.duel_who(p_duel text, p_opp uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p.username
    from public.duels d
    join public.profiles p on p.id = d.user_id
   where d.duel = p_duel
     and d.user_id = p_opp
     -- only a player who is in this duel may ask
     and exists (select 1 from public.duels m where m.duel = p_duel and m.user_id = auth.uid())
$$;

revoke all on function public.duel_who(text, uuid) from public, anon;
grant execute on function public.duel_who(text, uuid) to authenticated;
