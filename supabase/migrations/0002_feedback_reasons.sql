-- Skip is a rejection with no reason. Only rejections may carry a reason.
alter table public.feedback add constraint valid_feedback_reason check (
  rejection_reason is null or (
    status = 'rejected' and rejection_reason in
      ('Too expensive', 'Wrong location', 'Too small', 'Interior style', 'Missing features', 'Other')
  )
);
