CREATE OR REPLACE FUNCTION makgotla.appeal_lifecycle_timeline(p_appeal_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(appeal_id uuid, event_at timestamp with time zone, event_type text, actor_id uuid, summary text, details jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_authority_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  if p_appeal_id is not null then
    select a.authority_id into v_authority_id
    from makgotla.succession_decision_appeals a
    where a.id = p_appeal_id;
    if v_authority_id is null or not private.has_authority_admin_access(v_authority_id) then
      raise exception 'Appeal not found or access denied';
    end if;
  end if;

  return query
  with base as (
    select a.id as appeal_id, a.authority_id
    from makgotla.succession_decision_appeals a
    where (p_appeal_id is null or a.id = p_appeal_id)
      and private.has_authority_admin_access(a.authority_id)
  ),
  events as (
    select a.id appeal_id,a.submitted_at event_at,'appeal_submitted'::text event_type,
      a.submitted_by actor_id,'Appeal submitted'::text summary,
      jsonb_build_object('status',a.status,'decision_id',a.decision_id) details
    from makgotla.succession_decision_appeals a join base b on b.appeal_id=a.id

    union all
    select h.appeal_id,h.occurred_at,'appeal_history:'||h.event,h.actor_id,
      'Appeal workflow: '||replace(h.event,'_',' '),
      jsonb_build_object('history_id',h.id)
    from makgotla.succession_appeal_history h join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,h.created_at,'hearing_created',h.created_by,
      'Appeal hearing created',
      jsonb_build_object('hearing_id',h.id,'scheduled_at',h.scheduled_at,'venue',h.venue,'status',h.status)
    from makgotla.succession_appeal_hearings h join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,h.adjudicated_at,'hearing_adjudicated',h.reviewer_id,
      'Appeal hearing adjudicated',
      jsonb_build_object('hearing_id',h.id,'status',h.status,'recommendation',h.recommendation)
    from makgotla.succession_appeal_hearings h join base b on b.appeal_id=h.appeal_id
    where h.adjudicated_at is not null

    union all
    select h.appeal_id,n.issued_at,'hearing_notice_issued',n.issued_by,
      'Hearing notice issued',
      jsonb_build_object('hearing_id',n.hearing_id,'recipient_type',n.recipient_type,'channel',n.channel,'status',n.status)
    from makgotla.appeal_hearing_notices n
    join makgotla.succession_appeal_hearings h on h.id=n.hearing_id
    join base b on b.appeal_id=h.appeal_id
    where n.issued_at is not null

    union all
    select h.appeal_id,n.served_at,'hearing_notice_served',n.issued_by,
      'Hearing notice service recorded',
      jsonb_build_object('hearing_id',n.hearing_id,'recipient_type',n.recipient_type,'proof_reference',n.proof_reference)
    from makgotla.appeal_hearing_notices n
    join makgotla.succession_appeal_hearings h on h.id=n.hearing_id
    join base b on b.appeal_id=h.appeal_id
    where n.served_at is not null

    union all
    select h.appeal_id,n.acknowledged_at,'hearing_notice_acknowledged',null::uuid,
      'Hearing notice acknowledged',
      jsonb_build_object('hearing_id',n.hearing_id,'recipient_type',n.recipient_type)
    from makgotla.appeal_hearing_notices n
    join makgotla.succession_appeal_hearings h on h.id=n.hearing_id
    join base b on b.appeal_id=h.appeal_id
    where n.acknowledged_at is not null

    union all
    select h.appeal_id,e.created_at,'hearing_evidence_submitted',e.submitted_by,
      'Hearing evidence submitted',
      jsonb_build_object('hearing_id',e.hearing_id,'evidence_id',e.id,'review_status',e.review_status)
    from makgotla.appeal_hearing_evidence e
    join makgotla.succession_appeal_hearings h on h.id=e.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,e.reviewed_at,'hearing_evidence_reviewed',e.reviewed_by,
      'Hearing evidence review recorded',
      jsonb_build_object('hearing_id',e.hearing_id,'evidence_id',e.id,'review_status',e.review_status)
    from makgotla.appeal_hearing_evidence e
    join makgotla.succession_appeal_hearings h on h.id=e.hearing_id
    join base b on b.appeal_id=h.appeal_id
    where e.reviewed_at is not null

    union all
    select h.appeal_id,w.created_at,'witness_invited',w.invited_by,
      'Witness invited to appeal hearing',
      jsonb_build_object('hearing_id',w.hearing_id,'invitation_id',w.id,'response',w.response)
    from makgotla.appeal_witness_invitations w
    join makgotla.succession_appeal_hearings h on h.id=w.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,w.responded_at,'witness_response_received',null::uuid,
      'Witness invitation response received',
      jsonb_build_object('hearing_id',w.hearing_id,'invitation_id',w.id,'response',w.response)
    from makgotla.appeal_witness_invitations w
    join makgotla.succession_appeal_hearings h on h.id=w.hearing_id
    join base b on b.appeal_id=h.appeal_id
    where w.responded_at is not null

    union all
    select h.appeal_id,s.submitted_at,'witness_statement_submitted',s.submitted_by,
      'Witness statement submitted',
      jsonb_build_object('invitation_id',s.invitation_id,'review_status',s.review_status,'has_conflict',s.has_conflict)
    from makgotla.appeal_witness_statements s
    join makgotla.appeal_witness_invitations w on w.id=s.invitation_id
    join makgotla.succession_appeal_hearings h on h.id=w.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,s.reviewed_at,'witness_statement_reviewed',s.reviewed_by,
      'Witness statement review recorded',
      jsonb_build_object('invitation_id',s.invitation_id,'review_status',s.review_status)
    from makgotla.appeal_witness_statements s
    join makgotla.appeal_witness_invitations w on w.id=s.invitation_id
    join makgotla.succession_appeal_hearings h on h.id=w.hearing_id
    join base b on b.appeal_id=h.appeal_id
    where s.reviewed_at is not null

    union all
    select h.appeal_id,wa.recorded_at,'witness_attendance_recorded',wa.recorded_by,
      'Witness attendance recorded',
      jsonb_build_object('invitation_id',wa.invitation_id,'attendance',wa.attendance)
    from makgotla.appeal_witness_attendance wa
    join makgotla.appeal_witness_invitations w on w.id=wa.invitation_id
    join makgotla.succession_appeal_hearings h on h.id=w.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,d.declared_at,'reviewer_conflict_declaration',d.reviewer_id,
      'Reviewer conflict declaration recorded',
      jsonb_build_object('hearing_id',d.hearing_id,'has_conflict',d.has_conflict)
    from makgotla.appeal_reviewer_declarations d
    join makgotla.succession_appeal_hearings h on h.id=d.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,x.appointed_at,'reviewer_reassigned',x.appointed_by,
      'Appeal reviewer reassigned',
      jsonb_build_object('hearing_id',x.hearing_id,'previous_reviewer',x.previous_reviewer,'new_reviewer',x.new_reviewer)
    from makgotla.appeal_reviewer_reassignments x
    join makgotla.succession_appeal_hearings h on h.id=x.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select h.appeal_id,c.decided_at,'witness_conflict_reviewed',c.decided_by,
      'Witness conflict review recorded',
      jsonb_build_object('invitation_id',c.invitation_id,'decision',c.decision)
    from makgotla.appeal_conflict_reviews c
    join makgotla.appeal_witness_invitations w on w.id=c.invitation_id
    join makgotla.succession_appeal_hearings h on h.id=w.hearing_id
    join base b on b.appeal_id=h.appeal_id

    union all
    select p.appeal_id,p.published_at,'decision_published',p.published_by,
      'Appeal outcome published',
      jsonb_build_object('publication_note',p.publication_note)
    from makgotla.appeal_decision_publications p join base b on b.appeal_id=p.appeal_id

    union all
    select p.appeal_id,p.acknowledged_at,'decision_acknowledged',p.acknowledged_by,
      'Appeal outcome receipt acknowledged',
      jsonb_build_object('acknowledged_at',p.acknowledged_at)
    from makgotla.appeal_decision_publications p join base b on b.appeal_id=p.appeal_id
    where p.acknowledged_at is not null

    union all
    select e.appeal_id,e.proposed_at,'execution_proposed',e.proposed_by,
      'Execution action proposed',
      jsonb_build_object('proposed_action',e.proposed_action,'rationale',e.rationale)
    from makgotla.appeal_execution_authorisations e join base b on b.appeal_id=e.appeal_id

    union all
    select e.appeal_id,e.approved_at,'execution_approved',e.approved_by,
      'Execution action independently approved',
      jsonb_build_object('proposed_action',e.proposed_action,'approval_note',e.approval_note)
    from makgotla.appeal_execution_authorisations e join base b on b.appeal_id=e.appeal_id
    where e.approved_at is not null

    union all
    select x.appeal_id,x.executed_at,'execution_recorded',x.executed_by,
      'Execution recorded',
      jsonb_build_object('action',x.action,'note',x.note)
    from makgotla.appeal_execution_receipts x join base b on b.appeal_id=x.appeal_id

    union all
    select i.appeal_id,i.planned_at,'implementation_planned',i.planned_by,
      'Implementation plan recorded',
      jsonb_build_object('status',i.status,'due_at',i.due_at,'plan',i.plan)
    from makgotla.appeal_implementation_records i join base b on b.appeal_id=i.appeal_id

    union all
    select i.appeal_id,i.recorded_at,'implementation_completed',i.recorded_by,
      'Implementation completion recorded',
      jsonb_build_object('completion_note',i.completion_note)
    from makgotla.appeal_implementation_records i join base b on b.appeal_id=i.appeal_id
    where i.recorded_at is not null

    union all
    select d.appeal_id,d.created_at,'reminder_dispatched:'||d.event_key,null::uuid,
      'Automated reminder / escalation dispatched',
      jsonb_build_object('event_key',d.event_key,'recipient_person_id',d.recipient_person_id)
    from private.appeal_reminder_dispatches d join base b
      on b.appeal_id=d.appeal_id and b.authority_id=d.authority_id
  )
  select e.appeal_id,e.event_at,e.event_type,e.actor_id,e.summary,e.details
  from events e
  where e.event_at is not null
  order by e.event_at desc;
end;
$function$
;

revoke all on function makgotla.appeal_lifecycle_timeline(uuid) from public, anon;
grant execute on function makgotla.appeal_lifecycle_timeline(uuid) to authenticated;
