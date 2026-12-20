-- Optional, for a dedicated Supabase project only. No client admin secret.
create table public.eco_backups (
 owner uuid primary key references auth.users(id) on delete cascade,
 payload text not null check (length(payload) <= 6000000)
);
alter table public.eco_backups enable row level security;
revoke all on table public.eco_backups from anon, public;
grant select, insert, update, delete on table public.eco_backups to authenticated;
create policy owner_only on public.eco_backups for all to authenticated
 using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create function public.delete_my_eco_account() returns void
 language sql security definer set search_path = ''
 as $$ delete from auth.users where id = auth.uid(); $$;
revoke all on function public.delete_my_eco_account() from public, anon;
grant execute on function public.delete_my_eco_account() to authenticated;
