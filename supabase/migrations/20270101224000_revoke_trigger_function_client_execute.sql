-- S96: Trigger functions are invoked by PostgreSQL triggers, not as client RPCs.
-- Revoking direct EXECUTE from client roles does not disable trigger execution.
revoke all on function makgotla.guard_appeal_adjudication_conflicts() from public, anon, authenticated;
revoke all on function makgotla.notify_succession_event() from public, anon, authenticated;
revoke all on function makgotla.require_appeal_hearing_review() from public, anon, authenticated;
