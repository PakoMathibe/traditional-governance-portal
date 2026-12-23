begin;
alter table makgotla.land_succession_evidence add constraint succession_evidence_review_note_required check (review_status='pending' or (review_note is not null and length(btrim(review_note)) between 2 and 2000));
commit;