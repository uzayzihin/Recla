-- Recla — owners.meta JSONB column
--
-- Edge function has been writing to owners.meta for the autonomous setup
-- plan storage (draft_plan, recla_plan, draft_business, etc.) but the
-- column never existed in the schema. The writes were swallowed by
-- try/catch as "graceful schema fallback" — meaning approved plans
-- were never actually persisted. This migration creates the column so
-- handleOnboard + handleOnboardApprove start working as documented.
--
-- settings JSONB already exists (migration 0001) for owner toggles
-- (e.g., auto_approve_cap_tl); meta is a separate slot for read-mostly
-- AI-generated artifacts (plans, drafts) so we don't conflate config
-- with content.

alter table owners
  add column if not exists meta jsonb default '{}'::jsonb;

create index if not exists owners_meta_draft_plan_idx
  on owners ((meta ? 'draft_plan'))
  where meta ? 'draft_plan';
