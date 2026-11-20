-- Incremental additions for record correction and saved-trial follow state.
ALTER TABLE saved_trial ADD COLUMN follow_state TEXT NOT NULL DEFAULT 'saved'
  CHECK(follow_state IN ('saved','following','preparing','archived'));
ALTER TABLE saved_trial ADD COLUMN updated_on TEXT;
UPDATE saved_trial SET updated_on=saved_on WHERE updated_on='';

ALTER TABLE care_contact ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0);
ALTER TABLE care_contact ADD COLUMN updated_on TEXT;
UPDATE care_contact SET updated_on=created_on WHERE updated_on='';

PRAGMA user_version = 2;
