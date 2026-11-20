# 临床资料与试验数据台账 v0.2 · 2026-11-20

本台只整理患者事实。M1 检索不等于临床审核：患者访谈 0、临床审核 0；中国 2025 病种指南 PDF 原件本次未取得，NMPA 核准说明书原件未取得。下列境外指南只用于内容边界，不推出中国适应证、自测阈值或治疗方案。

## 十主题证据表

| # | 主题与证据层级 | 来源 | 对产品的约束 |
| --- | --- | --- | --- |
| 1 | 定义：F7 变异相关的常染色体隐性出血病；官方指南全文 | [Nordic 2025 Introduction](https://guidelines.nordhemophilia.org/fvii/01Introduction.html) | 不按家族史或基因字段自动确诊 |
| 2 | FVII 活性检测可受组织凝血活酶试剂影响；官方指南全文 | [Nordic 2025 Introduction §1](https://guidelines.nordhemophilia.org/fvii/01Introduction.html) | 保留机构、方法/试剂、单位与日期，未知方法不假装可比 |
| 3 | 活性/基因型与出血表现对应较弱，指南称无可靠个体出血倾向预测试验；官方指南全文 | [Nordic 2025 Introduction §2、§4](https://guidelines.nordhemophilia.org/fvii/01Introduction.html) | 不从 FVII:C 自动生成风险或严重程度，事件史与检查并排但独立 |
| 4 | 不同部位出血在中国 193 例队列中有记录；原始研究摘要，全文未取得 | [PMID 36229963](https://pubmed.ncbi.nlm.nih.gov/36229963/) | 事件类型和原文可记录；队列比例不是个人概率或全国患病率 |
| 5 | 止血治疗类别包括 rFVIIa、含 FVII 制品及抗纤溶药；官方指南全文 | [Nordic 2025 Treatment](https://guidelines.nordhemophilia.org/fvii/02Treatment.html) | 仅分类既往治疗事实，不推荐产品、剂量或替代 |
| 6 | 手术/侵入操作需结合出血史形成个体化计划，方案缺少直接比较；官方指南全文 | [Nordic 2025 Surgery](https://guidelines.nordhemophilia.org/fvii/03Surgery.html) | 可存医生书面计划与联系人，不自动判断预处理 |
| 7 | 长期预防证据主要来自登记研究；官方指南与原始研究全文 | [Nordic 2025 Prophylaxis](https://guidelines.nordhemophilia.org/fvii/05Prophylaxis.html)、[STER 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3659984/) | STER 34 人/38 疗程且含回顾性资料；只记录医嘱与实际执行 |
| 8 | 成人随访含病情信息、联系路径和书面止血计划，频率随表型变化；官方指南全文 | [Nordic 2025 Adult follow-up](https://guidelines.nordhemophilia.org/fvii/06Controls.html) | 只显示医生给出的复诊日期与行动计划原文，不固定频率 |
| 9 | 妊娠/分娩单独管理，研究多为小样本；官方指南全文 | [Nordic 2025 Pregnancy](https://guidelines.nordhemophilia.org/fvii/07Pregnancy.html) | 敏感信息自愿且默认私密，不预测分娩出血或给药 |
| 10 | 儿童检查需年龄参考范围并排除其他原因；官方指南全文 | [Nordic 2025 Pediatric](https://guidelines.nordhemophilia.org/fvii/08Pediatric.html) | 不套成人阈值、不自动鉴别诊断；代记主体与授权待设计 |

Nordic 指南为 [2025 修订版](https://guidelines.nordhemophilia.org/fvii/Preface.html)，其前言声明研究数量有限、推荐证据总体偏弱。指南原件为官方 HTML 全文，不冒称取得 PDF 页码。

## 中国来源与失败记录

| 资料 | 本次结果 | 不可外推之处 |
| --- | --- | --- |
| [国家卫健委 2025 年版 86 病指南发布通知](https://app.www.gov.cn/govdata/gov/202507/10/532549/article.html) | 官方通知已取得；国卫办医政函〔2025〕252号，2025-06-17 成文、2025-07-10 发布 | 通知不是第 17 病种正文 |
| [中国指南 PDF 直链](https://www.gov.cn/zhengce/zhengceku/202507/P020250710595668350272.pdf) | 403，PDF 原件 0 份；目录索引提示第 17 章/印刷页 90，页码未核 | 不能声称读过原文或核过阈值 |
| [NHC 正文入口](https://www.nhc.gov.cn/yzygj/c100068/202507/5b3f41180a42465eb9eec34597bacaf2.shtml) | 412 | 不能代替 PDF |
| [NHSA 2025 企业申报公示 PDF](https://www.nhsa.gov.cn/attach/Ypsn2025/YPSN202500174/YPSN202500174.pdf) | 取得 1 份/3 页，PDF 第 2 页出现本病种 | 企业申报材料不是 NMPA 核准说明书，不能推断批准适应证 |
| NMPA 域内病种/通用名/企业精确检索 | 未取得核准说明书原件 | “NMPA 级核实未完成”，不是“未获批” |

原件计数：指南 PDF 0；官方指南 HTML 全文 1 套；医保企业申报 PDF 1 份/3 页；原始学术全文 1 篇；中国队列摘要 1 篇。旧 Nordic 2020 PDF 超时，不作 2025 证据。发展趋势只可陈述已发生事实及版本，不写治疗承诺。

## 四通道试验快照与实现口径

2026-11-20 已用 unified-trial-mcp 对 `chinadrugtrials`、`ctv`、`ictrp`、`chictr_online` 完成 9 个病名/缩写查询。四通道在沙箱内均返回 `FAILED`：ChinaDrugTrials 为网络失败，CTV、ICTRP 的上游工具报错，ChiCTR 上游 MCP 连接关闭。manifest 与 SQLite `source_statuses` 共 36 行，`queriedCalls=0`；因此本快照 `recordCount=0`、`relevantCount=0`，不能写成 NO_RESULTS，也不能据此说“没有研究”。沙箱外重试被自动审批以 workspace credits 拒绝，未取得可用的在线通道结果。

四件套位于 `research/factor-vii-deficiency/`；`check-trial-snapshot` 已对账 manifest=jsonl=sqlite=0 与 36 条终态。相关判据只读标题、公开标题、疾病字段和研究类型，单独的 FVII/F7 宽词命中不算相关。失败数据保留，供后续重试替换，不混用旧病种或虚构登记号。

建档仅取已确认字段；检索按关键词、病理、状态、阶段、地区筛选且不掺分数；匹配为符合项 ÷ 已对照项，待确认按 0，少于两项不给百分数，硬性条件单列；收藏存在 saved_trial 且拒收零副作用。卡头须写已载 N、返回 M、非全库、快照日期；相关 0 只表明检索词未命中候选池，不代表没有研究。
