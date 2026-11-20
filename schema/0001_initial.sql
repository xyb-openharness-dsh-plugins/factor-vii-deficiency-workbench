-- Factor VII patient workbench, initial factual storage contract.
-- NULL means unknown. Never persist a medical interpretation derived from these facts.
CREATE TABLE subjects (
  profile_key TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
  meta TEXT CHECK(meta IS NULL OR length(meta) <= 8192),
  -- Legacy contract slot; care plans live as sourced, versioned 'doc' records.
  action_plan TEXT CHECK(action_plan IS NULL),
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK(is_demo IN (0,1)),
  created_on TEXT NOT NULL,
  updated_on TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0)
);
CREATE INDEX subjects_created ON subjects(created_on, profile_key);

CREATE TABLE app_setting (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_on TEXT NOT NULL
);

CREATE TABLE metric_definition (
  code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  unit_family TEXT,
  category_title TEXT NOT NULL,
  in_use INTEGER NOT NULL DEFAULT 1 CHECK(in_use IN (0,1)),
  definition_version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE patient_record (
  record_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  kind TEXT NOT NULL CHECK(kind IN ('bleed','lab','treatment','question','hospital','report','doc','mind')),
  occurred_on TEXT,
  date_precision TEXT NOT NULL DEFAULT 'day' CHECK(date_precision IN ('day','month','year','unknown')),
  title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),
  raw_text TEXT,
  source_name TEXT,
  source_id TEXT,
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1)),
  is_confirmed INTEGER NOT NULL DEFAULT 0 CHECK(is_confirmed IN (0,1)),
  in_use INTEGER NOT NULL DEFAULT 1 CHECK(in_use IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0),
  created_on TEXT NOT NULL,
  updated_on TEXT NOT NULL,
  UNIQUE(record_id, profile_key),
  FOREIGN KEY(source_id, profile_key) REFERENCES source_document(source_id, profile_key)
);
CREATE INDEX patient_record_timeline ON patient_record(profile_key, occurred_on, created_on, record_id);
CREATE INDEX patient_record_kind ON patient_record(profile_key, kind, is_private);

CREATE TABLE record_revision (
  revision_id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL REFERENCES patient_record(record_id),
  revision INTEGER NOT NULL CHECK(revision > 0),
  snapshot_json TEXT NOT NULL CHECK(length(snapshot_json) <= 16384),
  is_private INTEGER NOT NULL CHECK(is_private IN (0,1)),
  changed_on TEXT NOT NULL,
  change_reason TEXT,
  UNIQUE(record_id, revision)
);

CREATE TABLE source_document (
  source_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  section_title TEXT,
  display_name TEXT NOT NULL,
  relative_path TEXT,
  mime_type TEXT,
  byte_size INTEGER CHECK(byte_size IS NULL OR byte_size >= 0),
  sha256 TEXT,
  source_kind TEXT NOT NULL CHECK(source_kind IN ('original','patient_note','public_reference')),
  is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1)),
  is_confirmed INTEGER NOT NULL DEFAULT 0 CHECK(is_confirmed IN (0,1)),
  created_on TEXT NOT NULL,
  UNIQUE(source_id, profile_key)
);
CREATE INDEX source_document_profile ON source_document(profile_key, created_on);

CREATE TABLE metric_point (
  point_id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL UNIQUE,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_code TEXT REFERENCES metric_definition(code),
  raw_value TEXT NOT NULL,
  value_num REAL,
  value_text TEXT,
  unit_code TEXT,
  method_text TEXT,
  institution_text TEXT,
  occurred_on TEXT,
  source_id TEXT,
  is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1)),
  is_confirmed INTEGER NOT NULL DEFAULT 0 CHECK(is_confirmed IN (0,1)),
  created_on TEXT NOT NULL,
  FOREIGN KEY(record_id, profile_key) REFERENCES patient_record(record_id, profile_key),
  FOREIGN KEY(source_id, profile_key) REFERENCES source_document(source_id, profile_key)
);
CREATE INDEX metric_point_timeline ON metric_point(profile_key, metric_code, occurred_on, point_id);

CREATE TABLE metric_reference (
  reference_id TEXT PRIMARY KEY,
  metric_code TEXT NOT NULL REFERENCES metric_definition(code),
  source_title TEXT NOT NULL,
  source_url TEXT,
  version_text TEXT,
  published_on TEXT,
  checked_on TEXT
);

CREATE TABLE saved_trial (
  saved_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  registry TEXT NOT NULL,
  registry_id TEXT NOT NULL,
  snapshot_id TEXT NOT NULL,
  title_at_save TEXT NOT NULL,
  saved_on TEXT NOT NULL,
  is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1)),
  UNIQUE(profile_key, registry, registry_id)
);
CREATE INDEX saved_trial_profile ON saved_trial(profile_key, saved_on);

CREATE TABLE agent_draft (
  draft_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  workspace_id TEXT,
  session_id TEXT,
  body TEXT NOT NULL CHECK(length(body) <= 32768),
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1)),
  updated_on TEXT NOT NULL
);

CREATE TABLE care_contact (
  contact_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  display_name TEXT NOT NULL,
  relationship_text TEXT,
  contact_text TEXT,
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1)),
  created_on TEXT NOT NULL
);

CREATE TABLE reminder (
  reminder_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  record_id TEXT,
  note TEXT NOT NULL,
  due_on TEXT,
  completed_on TEXT,
  is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1)),
  created_on TEXT NOT NULL,
  FOREIGN KEY(record_id, profile_key) REFERENCES patient_record(record_id, profile_key)
);

CREATE TABLE bleed_event (
  record_id TEXT PRIMARY KEY REFERENCES patient_record(record_id),
  site_text TEXT,
  observed_text TEXT,
  action_text TEXT,
  is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1))
);

CREATE TABLE treatment_fact (
  record_id TEXT PRIMARY KEY REFERENCES patient_record(record_id),
  medicine_text TEXT,
  performed_text TEXT,
  prescription_source TEXT,
  is_private INTEGER NOT NULL DEFAULT 0 CHECK(is_private IN (0,1))
);

CREATE TABLE mind_impact (
  record_id TEXT PRIMARY KEY REFERENCES patient_record(record_id),
  impact_text TEXT,
  shared_with TEXT,
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1))
);

CREATE TABLE profile_fact (
  fact_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key TEXT NOT NULL,
  raw_value TEXT NOT NULL,
  source_id TEXT,
  source_on TEXT,
  is_confirmed INTEGER NOT NULL DEFAULT 0 CHECK(is_confirmed IN (0,1)),
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision > 0),
  created_on TEXT NOT NULL,
  FOREIGN KEY(source_id, profile_key) REFERENCES source_document(source_id, profile_key)
);
CREATE INDEX profile_fact_current ON profile_fact(profile_key, fact_key, is_confirmed);

CREATE TABLE import_batch (
  batch_id TEXT PRIMARY KEY,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  source_id TEXT,
  parser_name TEXT,
  parser_version TEXT,
  started_on TEXT NOT NULL,
  completed_on TEXT,
  status TEXT NOT NULL CHECK(status IN ('pending','running','failed','ready','cancelled')),
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1)),
  UNIQUE(batch_id, profile_key),
  FOREIGN KEY(source_id, profile_key) REFERENCES source_document(source_id, profile_key)
);

CREATE TABLE import_candidate (
  candidate_id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL,
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  proposed_kind TEXT NOT NULL,
  proposed_json TEXT NOT NULL CHECK(length(proposed_json) <= 16384),
  source_span TEXT,
  review_state TEXT NOT NULL CHECK(review_state IN ('pending','accepted','rejected')),
  accepted_record_id TEXT,
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1)),
  created_on TEXT NOT NULL,
  FOREIGN KEY(batch_id, profile_key) REFERENCES import_batch(batch_id, profile_key),
  FOREIGN KEY(accepted_record_id, profile_key) REFERENCES patient_record(record_id, profile_key)
);

CREATE TABLE import_field_map (
  map_id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES import_batch(batch_id),
  source_field TEXT NOT NULL,
  target_field TEXT NOT NULL,
  reviewed_on TEXT,
  is_private INTEGER NOT NULL DEFAULT 1 CHECK(is_private IN (0,1))
);

-- patient_record owns current privacy. Extension flags are indexed mirrors,
-- automatically synchronized so a direct insert cannot create a contradictory state.
CREATE TRIGGER metric_point_kind BEFORE INSERT ON metric_point
WHEN (SELECT kind FROM patient_record WHERE record_id=NEW.record_id) <> 'lab'
BEGIN SELECT RAISE(ABORT, 'metric_point requires lab record'); END;
CREATE TRIGGER bleed_event_kind BEFORE INSERT ON bleed_event
WHEN (SELECT kind FROM patient_record WHERE record_id=NEW.record_id) <> 'bleed'
BEGIN SELECT RAISE(ABORT, 'bleed_event requires bleed record'); END;
CREATE TRIGGER treatment_fact_kind BEFORE INSERT ON treatment_fact
WHEN (SELECT kind FROM patient_record WHERE record_id=NEW.record_id) <> 'treatment'
BEGIN SELECT RAISE(ABORT, 'treatment_fact requires treatment record'); END;
CREATE TRIGGER mind_impact_kind BEFORE INSERT ON mind_impact
WHEN (SELECT kind FROM patient_record WHERE record_id=NEW.record_id) <> 'mind'
BEGIN SELECT RAISE(ABORT, 'mind_impact requires mind record'); END;

CREATE TRIGGER metric_point_private_insert AFTER INSERT ON metric_point
BEGIN UPDATE metric_point SET is_private=(SELECT is_private FROM patient_record WHERE record_id=NEW.record_id) WHERE point_id=NEW.point_id; END;
CREATE TRIGGER bleed_event_private_insert AFTER INSERT ON bleed_event
BEGIN UPDATE bleed_event SET is_private=(SELECT is_private FROM patient_record WHERE record_id=NEW.record_id) WHERE record_id=NEW.record_id; END;
CREATE TRIGGER treatment_fact_private_insert AFTER INSERT ON treatment_fact
BEGIN UPDATE treatment_fact SET is_private=(SELECT is_private FROM patient_record WHERE record_id=NEW.record_id) WHERE record_id=NEW.record_id; END;
CREATE TRIGGER mind_impact_private_insert AFTER INSERT ON mind_impact
BEGIN UPDATE mind_impact SET is_private=(SELECT is_private FROM patient_record WHERE record_id=NEW.record_id) WHERE record_id=NEW.record_id; END;

CREATE TRIGGER metric_point_private_guard BEFORE UPDATE OF is_private ON metric_point
WHEN NEW.is_private <> (SELECT is_private FROM patient_record WHERE record_id=NEW.record_id)
BEGIN SELECT RAISE(ABORT, 'metric_point privacy belongs to patient_record'); END;
CREATE TRIGGER bleed_event_private_guard BEFORE UPDATE OF is_private ON bleed_event
WHEN NEW.is_private <> (SELECT is_private FROM patient_record WHERE record_id=NEW.record_id)
BEGIN SELECT RAISE(ABORT, 'bleed_event privacy belongs to patient_record'); END;
CREATE TRIGGER treatment_fact_private_guard BEFORE UPDATE OF is_private ON treatment_fact
WHEN NEW.is_private <> (SELECT is_private FROM patient_record WHERE record_id=NEW.record_id)
BEGIN SELECT RAISE(ABORT, 'treatment_fact privacy belongs to patient_record'); END;
CREATE TRIGGER mind_impact_private_guard BEFORE UPDATE OF is_private ON mind_impact
WHEN NEW.is_private <> (SELECT is_private FROM patient_record WHERE record_id=NEW.record_id)
BEGIN SELECT RAISE(ABORT, 'mind_impact privacy belongs to patient_record'); END;

CREATE TRIGGER patient_record_private_sync AFTER UPDATE OF is_private ON patient_record
BEGIN
  UPDATE metric_point SET is_private=NEW.is_private WHERE record_id=NEW.record_id;
  UPDATE bleed_event SET is_private=NEW.is_private WHERE record_id=NEW.record_id;
  UPDATE treatment_fact SET is_private=NEW.is_private WHERE record_id=NEW.record_id;
  UPDATE mind_impact SET is_private=NEW.is_private WHERE record_id=NEW.record_id;
END;

PRAGMA user_version = 1;
