import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

const sql = readFileSync(new URL('../schema/0001_initial.sql', import.meta.url), 'utf8')
function fixture() {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec(sql)
  const now = '2026-11-20T00:00:00Z'
  const insSubject = db.prepare('INSERT INTO subjects(profile_key,name,is_demo,created_on,updated_on) VALUES(?,?,0,?,?)')
  insSubject.run('a', 'A', now, now); insSubject.run('b', 'B', now, now)
  db.prepare("INSERT INTO source_document(source_id,profile_key,display_name,source_kind,created_on) VALUES('sa','a','A report','original',?)").run(now)
  const insRecord = db.prepare('INSERT INTO patient_record(record_id,profile_key,kind,title,source_id,created_on,updated_on) VALUES(?,?,?,?,?,?,?)')
  insRecord.run('ra','a','lab','FVII:C','sa',now,now)
  insRecord.run('rb','b','lab','FVII:C',null,now,now)
  insRecord.run('rm','a','mind','生活影响',null,now,now)
  return { db, now }
}

test('cross-profile record and source references are rejected', () => {
  const { db, now } = fixture()
  const point = db.prepare('INSERT INTO metric_point(point_id,record_id,profile_key,raw_value,created_on) VALUES(?,?,?,?,?)')
  assert.throws(() => point.run('p1','ra','b','23',now), /FOREIGN KEY/)
  point.run('p2','rb','b','24',now)
  assert.throws(() => db.prepare("UPDATE metric_point SET source_id='sa' WHERE point_id='p2'").run(), /FOREIGN KEY/)
  assert.throws(() => db.prepare("INSERT INTO patient_record(record_id,profile_key,kind,title,source_id,created_on,updated_on) VALUES('rx','b','report','wrong source','sa',?,?)").run(now,now), /FOREIGN KEY/)
  assert.throws(() => db.prepare("INSERT INTO reminder(reminder_id,profile_key,record_id,note,created_on) VALUES('r1','b','ra','note',?)").run(now), /FOREIGN KEY/)
  db.prepare("INSERT INTO import_batch(batch_id,profile_key,started_on,status) VALUES('ba','a',?,'pending')").run(now)
  assert.throws(() => db.prepare("INSERT INTO import_batch(batch_id,profile_key,source_id,started_on,status) VALUES('bb','b','sa',?,'pending')").run(now), /FOREIGN KEY/)
  assert.throws(() => db.prepare("INSERT INTO import_candidate(candidate_id,batch_id,profile_key,proposed_kind,proposed_json,review_state,created_on) VALUES('c1','ba','b','lab','{}','pending',?)").run(now), /FOREIGN KEY/)
  db.close()
})

test('privacy mirror follows patient record and plan cannot bypass sourced records', () => {
  const { db } = fixture()
  db.prepare("INSERT INTO mind_impact(record_id,impact_text) VALUES('rm','原文')").run()
  assert.equal(db.prepare("SELECT is_private FROM patient_record WHERE record_id='rm'").get().is_private, 1)
  assert.equal(db.prepare("SELECT is_private FROM mind_impact WHERE record_id='rm'").get().is_private, 1)
  db.prepare("UPDATE patient_record SET is_private=0 WHERE record_id='rm'").run()
  assert.equal(db.prepare("SELECT is_private FROM mind_impact WHERE record_id='rm'").get().is_private, 0)
  assert.throws(() => db.prepare("UPDATE mind_impact SET is_private=1 WHERE record_id='rm'").run(), /privacy belongs/)
  assert.throws(() => db.prepare("UPDATE subjects SET action_plan='unsourced plan' WHERE profile_key='a'").run(), /CHECK constraint/)
  assert.throws(() => db.prepare("INSERT INTO bleed_event(record_id) VALUES('ra')").run(), /requires bleed record/)
  db.close()
})
