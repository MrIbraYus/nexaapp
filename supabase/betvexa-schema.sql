-- BetVexa data store. Every table is prefixed bv_ so it never touches any other tables in the project.
-- The app reaches these tables server-side with the service-role key (SUPABASE_SERVICE_ROLE_KEY), which bypasses RLS.
-- RLS is ON with no policies, so the public/anon key can read and write nothing here.
-- Run this whole file once in Supabase > SQL Editor. It is safe to run again.

create table if not exists bv_users    (id text primary key, data jsonb not null);
create table if not exists bv_bets     (id text primary key, data jsonb not null);
create table if not exists bv_bookings (id text primary key, data jsonb not null);
create table if not exists bv_sessions (id text primary key, data jsonb not null);
create table if not exists bv_payments (id text primary key, data jsonb not null);
-- Append-only ledger. created_at + id keep the original order.
create table if not exists bv_ledger   (id text primary key, created_at text not null, data jsonb not null);
create index if not exists bv_ledger_order on bv_ledger (created_at, id);
create table if not exists bv_meta     (key text primary key, data jsonb not null);

alter table bv_users    enable row level security;
alter table bv_bets     enable row level security;
alter table bv_bookings enable row level security;
alter table bv_sessions enable row level security;
alter table bv_payments enable row level security;
alter table bv_ledger   enable row level security;
alter table bv_meta     enable row level security;

revoke all on bv_users, bv_bets, bv_bookings, bv_sessions, bv_payments, bv_ledger, bv_meta from anon, authenticated;

-- Atomic commit used by the app. Applies a set of changes only if nobody committed since the caller read.
create or replace function bv_commit(expected bigint, diff jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  cur bigint;
  tbl text;
begin
  insert into bv_meta (key, data) values ('version', '0'::jsonb) on conflict (key) do nothing;
  select (data #>> '{}')::bigint into cur from bv_meta where key = 'version' for update;
  if cur <> expected then
    raise exception 'bv_conflict' using errcode = 'P0001';
  end if;

  for tbl in select jsonb_object_keys(coalesce(diff->'upsert', '{}'::jsonb)) loop
    if tbl not in ('bv_users', 'bv_bets', 'bv_bookings', 'bv_sessions', 'bv_payments') then raise exception 'bad table %', tbl; end if;
    execute format('insert into %I (id, data) select x->>''id'', x->''data'' from jsonb_array_elements($1) x on conflict (id) do update set data = excluded.data', tbl)
      using diff->'upsert'->tbl;
  end loop;

  for tbl in select jsonb_object_keys(coalesce(diff->'delete', '{}'::jsonb)) loop
    if tbl not in ('bv_users', 'bv_bets', 'bv_bookings', 'bv_sessions', 'bv_payments') then raise exception 'bad table %', tbl; end if;
    execute format('delete from %I where id in (select jsonb_array_elements_text($1))', tbl)
      using diff->'delete'->tbl;
  end loop;

  insert into bv_ledger (id, created_at, data)
    select x->>'id', x->>'created_at', x->'data' from jsonb_array_elements(coalesce(diff->'ledger', '[]'::jsonb)) x
    on conflict (id) do nothing;

  if jsonb_typeof(diff->'seq') = 'object' then
    insert into bv_meta (key, data) values ('seq', diff->'seq') on conflict (key) do update set data = excluded.data;
  end if;

  update bv_meta set data = to_jsonb(cur + 1) where key = 'version';
  return cur + 1;
end $$;

revoke all on function bv_commit(bigint, jsonb) from public, anon, authenticated;
grant execute on function bv_commit(bigint, jsonb) to service_role;
