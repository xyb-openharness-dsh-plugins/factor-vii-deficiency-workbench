/* 疾病概要 · 来源与取得状态见 docs/CLINICAL-DATA.md；非个人医学判断。 */
window.DISEASE_PRIMER = {
  brand: '小凝宝', name: '先天性凝血因子Ⅶ缺乏症', en: 'Congenital factor VII deficiency', updated: '2026-11-20',
  sections: [
    { id: 'definition', title: '定义',
      intro: '先天性凝血因子Ⅶ缺乏症是一种与 F7 基因变异相关的遗传性出血病。检查数值与实际出血表现不能简单互相代替。',
      points: ['这页只解释公开资料；个人诊断、严重程度和处理方案由医生判断。', '记录时把出血经历、检查原值和医生计划分开保存，未知项目保持未知。'],
      sources: [{ org: 'Nordic Hemophilia Council', doc: 'Factor VII deficiency guideline · Introduction', version: '2025 修订', original: true, kind: 'fulltext', url: 'https://guidelines.nordhemophilia.org/fvii/01Introduction.html', page: '网页无页码' }] },
    { id: 'evidence', title: '医学资料规范和指南情况',
      intro: '本台把指南版本与实际取得状态并排说明。国外指南只用于内容边界，不能据此推断中国药物适应证。',
      table: { head: ['资料', '取得状态', '本台用途'], rows: [
        ['Nordic Hemophilia Council · Factor VII deficiency · 2025', { text: '官方 HTML 全文已取得', url: 'https://guidelines.nordhemophilia.org/fvii/Preface.html' }, '定义、检查可比性与记录边界'],
        ['国家卫健委《86 个罕见病病种诊疗指南（2025 年版）》', { text: '发布通知已取得；病种 PDF 本次 403', url: 'https://app.www.gov.cn/govdata/gov/202507/10/532549/article.html' }, '仅确认文件发布；病种正文未核'],
        ['NMPA 核准说明书', '原件未取得', '不写中国批准或未批准断语'] ] },
      points: ['中国 2025 病种指南 PDF 原件未取得；本台不转述其中阈值或建议。', 'NMPA 级核实尚未完成，医保企业申报材料不能代替核准说明书。'],
      sources: [
        { org: 'Nordic Hemophilia Council', doc: 'Factor VII deficiency guideline · Preface', version: '2025', original: true, kind: 'fulltext', url: 'https://guidelines.nordhemophilia.org/fvii/Preface.html', page: '网页无页码' },
        { org: '国家卫健委', doc: '86 个罕见病病种诊疗指南发布通知', version: '2025', original: true, kind: 'fulltext', url: 'https://app.www.gov.cn/govdata/gov/202507/10/532549/article.html', note: '病种 PDF 原件未取得，通知不是病种正文' }
      ] },
    { id: 'landscape', title: '目前治疗全景概要',
      intro: '公开指南列有不同止血处理类别、手术场景计划、随访与特定人群照护。这里只展示资料里出现的类别，不排列适合个人的先后。',
      groups: [
        { label: '出血与操作', points: ['指南讨论替代治疗和抗纤溶药等类别；具体选择与剂量不由本台给出。', '手术或侵入操作需结合出血史，由医生形成书面计划。'] },
        { label: '长期回顾与特定情境', points: ['随访可回顾出血史、检查、联系路径和医生计划原文。', '妊娠、分娩及儿童检查需分别结合专业情境，不能套成人数值或统一路径。'] }
      ],
      points: ['以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。'],
      sources: [
        { org: 'Nordic Hemophilia Council', doc: 'Treatment / Surgery / Adult follow-up', version: '2025', original: true, kind: 'fulltext', url: 'https://guidelines.nordhemophilia.org/fvii/02Treatment.html', page: '网页无页码', note: '其他章节入口见原指南导航' }
      ] },
    { id: 'trend', title: '发展趋势',
      intro: '这里只记已经发生的资料更新，不预测疗效或个人结果。',
      points: ['2025 年：Nordic Hemophilia Council 更新凝血因子Ⅶ缺乏症指南。', '2025-07-10：中国官方发布《86 个罕见病病种诊疗指南（2025 年版）》通知；本次病种 PDF 请求返回 403，正文未核。', '2023 年卷期：中国 193 例队列研究摘要已发表；本台未取得全文。'],
      sources: [
        { org: 'Nordic Hemophilia Council', doc: 'Factor VII deficiency guideline · Preface', version: '2025', original: true, kind: 'fulltext', url: 'https://guidelines.nordhemophilia.org/fvii/Preface.html', page: '网页无页码' },
        { org: '国家卫健委', doc: '86 个罕见病病种诊疗指南发布通知', version: '2025-07-10', original: true, kind: 'fulltext', url: 'https://app.www.gov.cn/govdata/gov/202507/10/532549/article.html', note: '病种 PDF 原件未取得' },
        { org: 'PubMed', doc: '中国 193 例队列研究摘要', version: '2023 年卷期', original: false, secondaryUrl: 'https://pubmed.ncbi.nlm.nih.gov/36229963/', note: '全文未取得，据摘要' }
      ]
    }
  ]
}
