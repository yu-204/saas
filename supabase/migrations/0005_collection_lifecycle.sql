-- Withdrawn memberships remain addressable by historical snapshots.
alter table public.collection_properties
 add column withdrawn_at timestamptz,
 drop constraint collection_properties_collection_id_sort_order_key;
create unique index active_position on public.collection_properties(collection_id,sort_order)
 where withdrawn_at is null;

-- Only the server's whole-collection erasure transaction can delete history.
create or replace function public.protect_submission() returns trigger language plpgsql as $$
begin
 if tg_op='DELETE' and current_setting('viewfolio.erasing',true)=old.collection_id::text
 then return old; end if;
 if tg_op='UPDATE' and tg_table_name='viewing_requests' and
    (to_jsonb(new)-'status'-'email_sent_at')=(to_jsonb(old)-'status'-'email_sent_at')
 then return new; end if;
 raise check_violation using message='Submitted data is immutable';
end $$;

create function public.erase_collection(target uuid) returns void language plpgsql
 security invoker set search_path=pg_catalog,public as $$
begin
 perform 1 from public.collections where id=target for update;
 if not found then raise no_data_found; end if;
 perform set_config('viewfolio.erasing',target::text,true);
 delete from public.request_properties where collection_id=target;
 delete from public.viewing_requests where collection_id=target;
 delete from public.feedback f using public.collection_properties cp
 where cp.collection_id=target and cp.id=f.collection_property_id;
 delete from public.collection_properties where collection_id=target;
 delete from public.collections where id=target;
 perform set_config('viewfolio.erasing','',true);
end $$;
revoke all on function public.erase_collection(uuid) from public,anon,authenticated;
