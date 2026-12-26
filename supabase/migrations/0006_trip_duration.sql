-- Arrival and departure both offer slots and count toward the 90 days.
-- Keep pre-existing immutable history, enforce for new submissions.
alter table public.viewing_requests add constraint trip_calendar_days
 check (departure_date - arrival_date between 0 and 89) not valid;
