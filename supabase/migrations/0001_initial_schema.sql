begin;

create table public.agencies (
 id uuid primary key default gen_random_uuid(),
 name text not null, logo_url text, brand_colour text, agent_name text not null,
 agent_photo_url text, notification_email text not null,
 default_language text not null default 'en' check (default_language in ('en','es','fr')),
 timezone text not null, created_at timestamptz not null default now()
);

create table public.properties (
 id uuid primary key default gen_random_uuid(),
 agency_id uuid not null references public.agencies,
 title text not null, approx_location text not null, price numeric not null check (price>0),
 currency text not null, bedrooms int not null check (bedrooms>=0), bathrooms int not null check (bathrooms>=0),
 floor_area_sqm int check (floor_area_sqm>0), features text[] not null default '{}',
 description text, images text[] not null default '{}',
 availability_status text not null default 'available' check (availability_status in ('available','unavailable')),
 internal_source_note text, last_verified_at timestamptz, created_at timestamptz not null default now(),
 unique (agency_id,id)
);

create table public.collections (
 id uuid primary key default gen_random_uuid(),
 agency_id uuid not null references public.agencies,
 buyer_reference text not null, destination_label text not null,
 language text not null default 'en' check (language in ('en','es','fr')),
 introduction text, access_token_hash text unique not null check (access_token_hash ~ '^[0-9a-f]{64}$'),
 is_demo boolean not null default false,
 expires_at timestamptz not null, revoked_at timestamptz, created_at timestamptz not null default now(),
 unique (agency_id,id)
);

-- Require both ends to belong to the same agency. Fifteen unique positions cap the collection.
create table public.collection_properties (
 id uuid primary key default gen_random_uuid(), agency_id uuid not null,
 collection_id uuid not null, property_id uuid not null,
 sort_order int not null check (sort_order between 1 and 15),
 agent_note text, is_new boolean not null default false, created_at timestamptz not null default now(),
 foreign key (agency_id,collection_id) references public.collections(agency_id,id),
 foreign key (agency_id,property_id) references public.properties(agency_id,id),
 unique (collection_id,property_id), unique (collection_id,sort_order)
);

create table public.feedback (
 id uuid primary key default gen_random_uuid(),
 collection_property_id uuid unique not null references public.collection_properties,
 status text not null check (status in ('saved','rejected','neutral')),
 rejection_reason text, updated_at timestamptz not null default now()
);

create table public.viewing_requests (
 id uuid primary key default gen_random_uuid(), collection_id uuid not null references public.collections,
 idempotency_key text unique not null,
 request_type text not null check (request_type in ('shortlist_only','video','in_person')),
 arrival_date date, departure_date date, dates_undecided boolean not null default false,
 availability_slots jsonb not null default '[]', buyer_note text,
 status text not null default 'requested' check (status in ('requested','reviewed')),
 email_sent_at timestamptz, created_at timestamptz not null default now(),
 check (departure_date>=arrival_date), unique (collection_id,id)
);

create table public.request_properties (
 id uuid primary key default gen_random_uuid(), collection_id uuid not null,
 viewing_request_id uuid not null, property_id uuid not null,
 feedback_status text not null check (feedback_status in ('saved','rejected','neutral')),
 rejection_reason text,
 foreign key (collection_id,viewing_request_id) references public.viewing_requests(collection_id,id),
 foreign key (collection_id,property_id) references public.collection_properties(collection_id,property_id),
 unique (viewing_request_id,property_id)
);

-- Deny direct Data API access. Future server handlers must validate each operation.
do $$
declare t text;
begin
 foreach t in array array['agencies','properties','collections','collection_properties','feedback','viewing_requests','request_properties'] loop
   execute format('alter table public.%I enable row level security',t);
   execute format('revoke all on public.%I from public, anon, authenticated',t);
 end loop;
end $$;
commit;
