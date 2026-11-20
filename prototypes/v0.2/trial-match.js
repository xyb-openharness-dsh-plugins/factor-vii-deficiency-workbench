/* 纯函数：登记字段符合度只是线索，不是入组资格。靶点不进判据。 */
(function (global) {
  'use strict'
  function norm(v) { return String(v == null ? '' : v).trim().toLowerCase() }
  function compare(criterion, fact) {
    if (!fact || fact.confirmed !== true || !fact.sourceDate) return '?'
    var required = norm(criterion.required), got = norm(fact.value)
    if (!required || !got) return '?'
    if (criterion.category === 'condition') return got.includes(required) || required.includes(got) ? '✓' : '✕'
    if (criterion.category === 'region') return got === required ? '✓' : '✕'
    if (criterion.category === 'sex') return got === required ? '✓' : '✕'
    if (criterion.category === 'age') {
      var age = Number(fact.value), min = Number(criterion.min), max = Number(criterion.max)
      if (!Number.isFinite(age) || (!Number.isFinite(min) && !Number.isFinite(max))) return '?'
      return (Number.isFinite(min) && age < min) || (Number.isFinite(max) && age > max) ? '✕' : '✓'
    }
    return '?'
  }
  function matchTrial(trial, facts) {
    var byKey = Object.fromEntries((facts || []).filter(function (f) { return f && f.confirmed === true }).map(function (f) { return [f.key, f] }))
    var allowed = { condition:1, region:1, sex:1, age:1 }
    var evidence = (trial.criteria || []).filter(function (c) { return c && allowed[c.category] && c.required }).map(function (c) {
      var fact = byKey[c.category], mark = compare(c, fact)
      return { category:c.category, label:c.label || c.category, mark:mark, hard:!!c.hard,
        actual:fact ? String(fact.value) : '待确认', source:fact ? String(fact.source || '来源待核') : '未确认', sourceDate:fact ? String(fact.sourceDate || '日期待核') : '', required:String(c.required) }
    })
    evidence.sort(function (a,b) { var rank={'✕':0,'?':1,'✓':2}; return rank[a.mark]-rank[b.mark] })
    var compared=evidence.length, fit=evidence.filter(function (x) { return x.mark==='✓' }).length
    var pending=evidence.filter(function (x) { return x.mark==='?' }).length
    var hardFail=evidence.some(function (x) { return x.hard && x.mark==='✕' })
    var pct=compared>=2 ? Math.round(100*fit/compared) : null
    var tier=hardFail ? '硬性条件不满足（仅字段对照）' : compared<2 ? '需补充信息' : fit===compared ? '字段都对得上' : fit ? '部分对得上' : '需补充信息'
    return {pct:pct, fit:fit, compared:compared, pending:pending, hardFail:hardFail, tier:tier, evidence:evidence, disclaimer:'不是入组资格'}
  }
  global.FVIITrialMatch = matchTrial
})(typeof window !== 'undefined' ? window : this)
