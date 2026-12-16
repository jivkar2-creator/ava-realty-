begin;
create table if not exists public.ava_listing_events (
 id bigint generated always as identity primary key,
 property_id uuid not null references public.properties(id) on delete cascade,
 visitor_id uuid not null,
 event_type text not null check (event_type in ('view','favorite','call')),
 created_at timestamptz not null default now()
);
alter table public.ava_listing_events enable row level security;
revoke all on public.ava_listing_events from anon, authenticated;
grant select on public.ava_listing_events to authenticated;
grant insert (property_id,visitor_id,event_type) on public.ava_listing_events to anon,authenticated;
create policy ava_events_insert on public.ava_listing_events for insert to anon,authenticated with check (auth.uid() is distinct from '3a3d74aa-3969-4365-b1b9-7a7c726d4685'::uuid);
create policy ava_events_admin on public.ava_listing_events for select to authenticated using (auth.uid()='3a3d74aa-3969-4365-b1b9-7a7c726d4685'::uuid);
create index if not exists ava_events_date on public.ava_listing_events(created_at);
commit;