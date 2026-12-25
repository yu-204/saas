alter table public.collections add column revision integer not null default 0 check (revision >= 0);
alter table public.feedback add column restore_saved boolean not null default false
  check (not restore_saved or status = 'rejected');
