-- A request key belongs to one collection, including across agencies.
alter table public.viewing_requests
 drop constraint viewing_requests_idempotency_key_key,
 add column submission_xid xid8 not null default pg_current_xact_id(),
 add unique(collection_id,idempotency_key);

alter table public.request_properties
 add column selected boolean not null default false check (not selected or feedback_status='saved'),
 add column title text, add column approx_location text,
 add column price numeric, add column currency text;

-- Existing local shortlist submissions have no older property versions.
update public.request_properties r set title=p.title, approx_location=p.approx_location,
 price=p.price, currency=p.currency
 from public.collection_properties cp join public.properties p on p.id=cp.property_id
 where cp.collection_id=r.collection_id and cp.property_id=r.property_id;
alter table public.request_properties
 alter column title set not null, alter column approx_location set not null,
 alter column price set not null, alter column currency set not null,
 add constraint valid_snapshot_reason check (rejection_reason is null or
 (feedback_status='rejected' and rejection_reason in
 ('Too expensive','Wrong location','Too small','Interior style','Missing features','Other')));

create function public.copy_request_home() returns trigger language plpgsql as $$
begin
 select p.title,p.approx_location,p.price,p.currency
 into new.title,new.approx_location,new.price,new.currency
 from public.collection_properties cp join public.properties p on p.id=cp.property_id
 where cp.collection_id=new.collection_id and cp.property_id=new.property_id;
 if not found then raise foreign_key_violation using message='Invalid collection membership'; end if;
 if not exists(select from public.viewing_requests
   where collection_id=new.collection_id and id=new.viewing_request_id
   and submission_xid=pg_current_xact_id())
 then raise check_violation using message='Snapshot transaction closed'; end if;
 return new;
end $$;
create trigger copy_request_home before insert on public.request_properties
 for each row execute function public.copy_request_home();

create function public.protect_submission() returns trigger language plpgsql as $$
begin
 if tg_op='UPDATE' and tg_table_name='viewing_requests' and
    (to_jsonb(new)-'status'-'email_sent_at')=(to_jsonb(old)-'status'-'email_sent_at')
 then return new; end if;
 raise check_violation using message='Submitted data is immutable';
end $$;
create trigger protect_request before update or delete on public.viewing_requests
 for each row execute function public.protect_submission();
create trigger protect_request_home before update or delete on public.request_properties
 for each row execute function public.protect_submission();

-- Calendar days are destination-local. No offset or UTC conversion is stored.
create function public.valid_slots(slots jsonb,arrival date,departure date)
returns boolean language plpgsql immutable as $$
declare slot jsonb;
begin
 if jsonb_typeof(slots)<>'array' or jsonb_array_length(slots) not between 1 and 60 then return false; end if;
 if jsonb_array_length(slots)<>(select count(distinct value) from jsonb_array_elements(slots)) then return false; end if;
 for slot in select value from jsonb_array_elements(slots) loop
   if jsonb_typeof(slot)<>'object' or not (slot ?& array['day','period'])
     or slot-'day'-'period'<>'{}'::jsonb
     or coalesce(slot->>'period','') not in ('morning','afternoon')
     or coalesce(slot->>'day','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or (slot->>'day')::date not between arrival and departure
   then return false; end if;
 end loop;
 return true;
exception when data_exception then return false;
end $$;

alter table public.viewing_requests add constraint valid_request check (
 (buyer_note is null or char_length(buyer_note)<=500) and
 case when request_type='shortlist_only' then
   arrival_date is null and departure_date is null and not dates_undecided
   and availability_slots='[]' and buyer_note is null
 when dates_undecided then
   arrival_date is null and departure_date is null and availability_slots='[]'
 else
   arrival_date is not null and departure_date is not null and isfinite(arrival_date) and isfinite(departure_date)
   and public.valid_slots(availability_slots,arrival_date,departure_date)
 end
);
