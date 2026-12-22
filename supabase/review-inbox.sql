-- Apply only to a test database first.
create table if not exists public.review_inbox (
 id bigint generated always as identity primary key,
 source_url text not null unique check (source_url ~ '^https://'),
 title text not null,
 price text,
 location text,
 image_url text,
 discovered_at timestamptz not null default now()
);
create table if not exists public.review_decisions (
 user_id uuid not null references auth.users(id) on delete cascade,
 listing_id bigint not null references public.review_inbox(id) on delete cascade,
 status text not null check (status in ('saved','rejected')),
 updated_at timestamptz not null default now(),
 primary key(user_id,listing_id)
);
create table if not exists public.review_members (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.review_members enable row level security;
alter table public.review_inbox enable row level security;
alter table public.review_decisions enable row level security;
revoke all on public.review_members, public.review_inbox, public.review_decisions from anon, authenticated;
grant select on public.review_members, public.review_inbox to authenticated;
grant select,insert,update,delete on public.review_decisions to authenticated;
grant select,insert,update,delete on public.review_inbox,public.review_members,public.review_decisions to service_role;
create policy review_member_self on public.review_members for select to authenticated using (user_id=auth.uid());
create policy review_inbox_member on public.review_inbox for select to authenticated using (exists(select 1 from public.review_members where user_id=auth.uid()));
create policy review_decision_owner on public.review_decisions for all to authenticated using (user_id=auth.uid() and exists(select 1 from public.review_members where user_id=auth.uid())) with check (user_id=auth.uid() and exists(select 1 from public.review_members where user_id=auth.uid()));
