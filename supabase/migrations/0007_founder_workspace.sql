-- Managed collections are distinct from isolated demo visitors and legacy CLI fixtures.
alter table public.collections
 add column managed boolean not null default false,
 add column published boolean not null default false,
 add column demo_source_id uuid,
 add foreign key(agency_id,demo_source_id) references public.collections(agency_id,id),
 add check (not published or managed),
 add check (not managed or not is_demo),
 add check (demo_source_id is null or is_demo);
create unique index single_public_demo on public.collections(published) where published;
create index demo_visitors on public.collections(demo_source_id) where demo_source_id is not null;

-- Store only decoded, re-encoded image pixels. No original file, name or metadata.
create table public.agency_images (
 id uuid primary key default gen_random_uuid(),
 agency_id uuid not null references public.agencies,
 pixels bytea not null,
 small bytea not null
);
alter table public.agency_images enable row level security;
revoke all on public.agency_images from public, anon, authenticated;

alter table public.agencies add column managed boolean not null default false;
