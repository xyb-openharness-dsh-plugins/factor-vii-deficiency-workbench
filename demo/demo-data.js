/* 唯一合成演示源。姓名、事件、数值、研究示例全部虚构，不是患者资料或真实登记。 */
window.FVII_DEMO = {
  profiles: [
    { key:'demo-a', name:'合成示例 A · 刚确诊', is_demo:true, tag:'记录较少', facts:[{key:'condition',value:'先天性凝血因子Ⅶ缺乏症',confirmed:true,source:'演示档案',sourceDate:'2026-02-04'}], entries:[
      {id:'a-l1',kind:'lab',date:'2026-02-04',title:'FVII:C',value:23,unit:'%',method:'方法未记录',source:'合成报告 A',private:false},
      {id:'a-q1',kind:'question',date:null,title:'复诊想问的问题',text:'这份报告的方法和上次是否可比？',source:'合成示例',private:false}
    ]},
    { key:'demo-b', name:'合成示例 B · 长期回顾', is_demo:true, tag:'记录较多', facts:[{key:'condition',value:'先天性凝血因子Ⅶ缺乏症',confirmed:true,source:'演示档案',sourceDate:'2020-08-12'},{key:'region',value:'上海',confirmed:true,source:'演示档案',sourceDate:'2026-05-01'}], entries:[
      {id:'b-h1',kind:'hospital',date:'2024-01-17',title:'血液科复诊',text:'医生建议保留事件记录',source:'合成就诊记录',private:false},
      {id:'b-b1',kind:'bleed',date:'2024-03-06',title:'鼻出血事件',text:'自己记录的时间和处理经过',source:'合成患者自述',private:false},
      {id:'b-l1',kind:'lab',date:'2024-03-12',title:'FVII:C',value:18,unit:'%',method:'方法 A · 机构甲',source:'合成报告 B1',private:false},
      {id:'b-hb1',kind:'lab',date:'2024-03-12',title:'Hb',value:120,unit:'g/L',method:'血常规 · 机构甲',source:'合成报告 B1',private:false},
      {id:'b-t1',kind:'treatment',date:'2024-03-16',title:'治疗事实',text:'按就诊记录原文登记一次处置',source:'合成就诊记录',private:false},
      {id:'b-l2',kind:'lab',date:'2024-10-11',title:'FVII:C',value:22,unit:'%',method:'方法 A · 机构甲',source:'合成报告 B2',private:false},
      {id:'b-hb2',kind:'lab',date:'2024-10-11',title:'Hb',value:126,unit:'g/L',method:'血常规 · 机构甲',source:'合成报告 B2',private:false},
      {id:'b-d1',kind:'doc',date:'2025-01-08',title:'医生书面计划',text:'仅存原文，不自动生成行动建议',source:'合成计划',private:false},
      {id:'b-r1',kind:'report',date:'2025-06-04',title:'复诊报告索引',text:'原件未附',source:'合成索引',private:false},
      {id:'b-b2',kind:'bleed',date:'2025-10-02',title:'口腔出血事件',text:'记录的原话与持续时间',source:'合成患者自述',private:true},
      {id:'b-l3',kind:'lab',date:'2025-12-18',title:'FVII:C',value:19,unit:'%',method:'方法 B · 机构乙',source:'合成报告 B3',private:false},
      {id:'b-m1',kind:'mind',date:'2026-01-19',title:'活动安排',text:'想和医生讨论学校或工作安排',source:'合成患者自述',private:true},
      {id:'b-q1',kind:'question',date:'2026-03-21',title:'待问问题',text:'手术前应向医生确认哪些书面信息？',source:'合成示例',private:false}
    ]}
  ],
  // 下面两条只用于展示对照算法，不属于登记候选池，也没有可用登记号。
  fictionalTrials: [
    {key:'fictional-1',fictional:true,title:'虚构示例：凝血障碍观察研究',condition:'先天性凝血因子Ⅶ缺乏症',status:'招募状态待核',phase:'登记未提供',region:'上海',criteria:[{category:'condition',label:'疾病文本',required:'先天性凝血因子Ⅶ缺乏症',hard:true},{category:'region',label:'地区',required:'上海',hard:false},{category:'age',label:'年龄',required:'成人',hard:false}]},
    {key:'fictional-2',fictional:true,title:'虚构示例：出血事件记录研究',condition:'出血性疾病',status:'招募状态待核',phase:'登记未提供',region:'未提供',criteria:[{category:'condition',label:'疾病文本',required:'出血性疾病',hard:true},{category:'region',label:'地区',required:'北京',hard:false}]}
  ],
  snapshotMeta:{snapshotDate:null,loaded:0,relevant:null,channels:[{id:'chinadrugtrials',state:'NOT_RUN'},{id:'ctv',state:'NOT_RUN'},{id:'ictrp',state:'NOT_RUN'},{id:'chictr_online',state:'NOT_RUN'}]}
}

// Keep the one synthetic source aligned with the SQLite read model used by the UI.
window.FVII_DEMO.realTrials = []
for (const profile of window.FVII_DEMO.profiles) {
  profile.id = profile.key
  profile.tag = profile.tag ?? null
  profile.is_demo = true
  profile.savedTrials = []
  profile.facts = (profile.facts || []).map((fact) => ({
    ...fact,
    confirmed: fact.confirmed === true,
    private: fact.private === true,
  }))
  profile.entries = (profile.entries || []).map((entry) => {
    const normalized = {
      ...entry,
      datePrecision: entry.date ? 'day' : 'unknown',
      text: entry.text ?? '',
      source: entry.source || '合成示例',
      private: entry.private === true,
      confirmed: entry.confirmed !== false,
      revision: Number(entry.revision || 1),
    }
    if (entry.kind === 'lab') {
      normalized.rawValue = String(entry.rawValue ?? entry.value ?? entry.text ?? '')
      normalized.value = Number.isFinite(Number(normalized.rawValue)) ? Number(normalized.rawValue) : null
      normalized.unit = entry.unit ?? null
      normalized.method = entry.method ?? null
      normalized.institution = entry.institution ?? null
    }
    if (entry.kind === 'bleed') {
      normalized.site = entry.site ?? null
      normalized.action = entry.action ?? null
    }
    if (entry.kind === 'treatment') {
      normalized.medicine = entry.medicine ?? null
      normalized.prescriptionSource = entry.prescriptionSource ?? null
    }
    if (entry.kind === 'mind') normalized.sharedWith = entry.sharedWith ?? null
    return normalized
  })
}
