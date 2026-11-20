/* 纯函数：登记字段符合度只是线索，不是入组资格。靶点不进判据。 */
(function (global) {
  'use strict'
  function norm(v) { return String(v == null ? '' : v).trim().toLowerCase() }
  function unpackRequired(criterion) {
    var raw = norm(criterion.required), negative = criterion.negative === true || criterion.exclude === true ||
      criterion.reverse === true || criterion.wildtype === true || /^(?:not:|!|非|无|排除)/i.test(raw)
    if (/^(?:not:|!|非|无|排除)/i.test(raw)) raw = raw.replace(/^(?:not:|!|非|无|排除)\s*/i, '')
    if (/wild[\s-]?type|野生型/.test(raw)) { negative = true; raw = 'wildtype' }
    return { raw: raw, negative: negative, wildtype: raw === 'wildtype' }
  }
  function observedNegative(got) {
    return /wild[\s-]?type|野生型|阴性|negative|未检出|无(?:已知)?致病变异|no (?:known )?(?:pathogenic )?variant/.test(got)
  }
  function compare(criterion, fact) {
    if (!fact || fact.confirmed !== true || !fact.sourceDate) return '?'
    var packed = unpackRequired(criterion), required = packed.raw, got = norm(fact.value)
    if (!required || !got) return '?'
    if (packed.negative) {
      if (packed.wildtype) return observedNegative(got) ? '✓' : '✕'
      return got.includes(required) ? '✕' : '✓'
    }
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
    var conditionFact = byKey.condition
    var rankingBlocked = !(conditionFact && conditionFact.sourceDate)
    var allowed = { condition:1, region:1, sex:1, age:1 }
    var criteria = (trial.criteria || []).filter(function (c) { return c && c.required })
    var evidence = criteria.filter(function (c) { return allowed[c.category] }).map(function (c) {
      var fact = byKey[c.category], mark = compare(c, fact)
      var packed = unpackRequired(c)
      return { category:c.category, label:c.label || c.category, mark:mark, hard:!!c.hard, negative:packed.negative,
        actual:fact ? String(fact.value) : '待确认', source:fact ? String(fact.source || '来源待核') : '未确认', sourceDate:fact ? String(fact.sourceDate || '日期待核') : '', required:String(c.required) }
    })
    var unstructured = criteria.filter(function (c) { return !allowed[c.category] }).map(function (c) {
      return { category:String(c.category || '未分类'), label:c.label || c.category || '未命名条件', hard:!!c.hard,
        required:String(c.required), mark:'?', note:'条目无法结构化，需人工核对' }
    })
    evidence.sort(function (a,b) { var rank={'✕':0,'?':1,'✓':2}; return rank[a.mark]-rank[b.mark] })
    var compared=evidence.length, fit=evidence.filter(function (x) { return x.mark==='✓' }).length
    var pending=evidence.filter(function (x) { return x.mark==='?' }).length
    var hardFail=evidence.some(function (x) { return x.hard && x.mark==='✕' })
    var pct=!rankingBlocked&&compared>=2 ? Math.round(100*fit/compared) : null
    var tier=rankingBlocked ? '疾病字段未确认，整页不排名' : hardFail ? '硬性条件不满足（仅字段对照）' : compared<2 ? '需补充信息' : fit===compared ? '字段都对得上' : fit ? '部分对得上' : '需补充信息'
    return {pct:pct, fit:fit, compared:compared, pending:pending, hardFail:hardFail, rankingBlocked:rankingBlocked, tier:tier,
      evidence:evidence, unstructured:unstructured, disclaimer:'不是入组资格'}
  }
  function centerCountLabel(trial) {
    var raw = trial && trial.centerCount != null ? trial.centerCount
      : trial && trial.center_count != null ? trial.center_count
        : trial && Array.isArray(trial.centers) ? trial.centers.length : null
    if (raw == null || raw === '') return '未提供'
    var count = Number(raw)
    return Number.isInteger(count) && count >= 0 ? String(count) : '未提供'
  }
  global.FVIITrialCenterCount = centerCountLabel
  global.FVIITrialMatch = matchTrial
})(typeof window !== 'undefined' ? window : this)
