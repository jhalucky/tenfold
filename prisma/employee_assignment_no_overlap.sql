-- Apply in the first approved migration, after CREATE TABLE employee_assignments.
-- Inclusive-exclusive daterange [from, to) so adjacent assignments do not overlap.
-- Null effective_to means open-ended (infinity).

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE employee_assignments
  ADD CONSTRAINT employee_assignments_no_overlap
  EXCLUDE USING gist (
    employee_id WITH =,
    daterange(
      effective_from,
      COALESCE(effective_to, 'infinity'::date),
      '[)'
    ) WITH &&
  );
