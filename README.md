# 小凝宝 · 凝血因子Ⅶ缺乏症工作台

帮助先天性凝血因子Ⅶ缺乏症患者整理出血事件、检查原值、治疗事实和复诊问题；只回顾，不作诊断或治疗判断。

当前已有可交互的 [v0.2 合成原型](prototypes/v0.2/index.html)，用于核对信息架构、录入与回顾流程。开发版已有本机 SQLite 写入、患者资料目录选择、八类记录回读与临床试验四段链路；DSH Desktop 装机实况以晨审报告为准。需求见 [BRIEF](docs/BRIEF.md)、[SPEC](docs/SPEC.md) 和 [任务](docs/TASKS.md)；开发前先读 [AGENTS](AGENTS.md)。

## 疾病概要

### 定义

先天性凝血因子Ⅶ缺乏症是一种与 F7 基因变异相关的遗传性出血病。检查数值与实际出血表现不能简单互相代替。本台只解释公开资料，个人诊断、严重程度和处理方案由医生判断。来源：[Nordic Hemophilia Council · Factor VII deficiency guideline · Introduction](https://guidelines.nordhemophilia.org/fvii/01Introduction.html)。

### 医学资料规范和指南情况

Nordic Hemophilia Council 的 2025 年指南提供官方全文。国家卫健委已发布《86 个罕见病病种诊疗指南（2025 年版）》通知，但本次病种 PDF 原件请求返回 403，正文未核；NMPA 核准说明书原件未取得。来源：[指南 Preface](https://guidelines.nordhemophilia.org/fvii/Preface.html)、[国家卫健委通知](https://app.www.gov.cn/govdata/gov/202507/10/532549/article.html)。

### 目前治疗全景概要

公开指南列出替代治疗、抗纤溶药、手术与侵入操作计划、长期随访以及妊娠和儿童等特定情境的照护类别。这里只展示文献中的类别，不排列个人治疗先后，也不提供剂量。具体选择需由医生结合出血史判断。来源：[Nordic Hemophilia Council · Treatment](https://guidelines.nordhemophilia.org/fvii/02Treatment.html)。

### 发展趋势

2025 年，Nordic Hemophilia Council 更新 Factor VII deficiency 指南。2025 年 7 月 10 日，中国官方发布 86 个罕见病病种诊疗指南通知；本次病种 PDF 仍待取得。2023 年卷期有一项中国 193 例队列研究摘要，本台尚未取得全文。来源：[指南 Preface](https://guidelines.nordhemophilia.org/fvii/Preface.html)、[国家卫健委通知](https://app.www.gov.cn/govdata/gov/202507/10/532549/article.html)、[PubMed 摘要](https://pubmed.ncbi.nlm.nih.gov/36229963/)。

## 关键功能

- 一个 DSH 工作台注册、认证健康接口、版本展示与标准/大字切换。
- 已明确选择 business-first + `customFrame`；需要 AI 协助时使用宿主原生 conversation，草稿只填入、不自动发送。
- 两套只读合成档案与可新建个人档案并存；个人档案、八类记录、更正历史和收藏写入 SQLite。
- 配置目录调用宿主真实选择能力，客户端与服务端都拒绝主目录、桌面、下载根和 tmp。
- 临床试验四段齐全：建档、条件检索、字段对照匹配、呈现与收藏；候选池显示快照日期、已载/返回数、逐通道终态和“不是全库扫描”。
- 疾病概要由 `primer-data.js`、`primer.js`、`primer.css` 实现，顶栏与首页入口打开同一个整页面板。

## 怎么用

1. 在 DSH Desktop 首次使用时通过顶栏「配置目录」选择专用患者资料目录；不要把源码目录、主目录、桌面、下载根或 tmp 当资料目录。
2. 顶栏或侧栏点「＋ 新建我的档案」，从空档案开始录入出血事件、检查原值、治疗事实、待问问题、医院、报告、文书和想法。
3. 用「趋势回顾」查看同单位、同方法、同机构的检查值；看板、疾病概要与收藏使用当前档案。
4. 临床研究先看候选池口径和逐来源终态，再按条件检索；匹配只做登记字段对照，不是入组资格。

## 数据与口径

真实快照当前 `records=0/0`、`sourceStatuses=36`，四通道均 `FAILED`。`FAILED` 不算查过，相关 0 只代表检索词未命中当前候选池，不等于没有研究。演示数据、真实登记和患者记录分开存储；演示档案不可修改或覆盖。

本台只记录与回顾，不作诊断、严重程度或治疗判断。患者访谈 0、临床审核 0；D2/D3/D4 的四态与未验证边界见 `docs/ACCEPTANCE.md`、`docs/D3-ACCEPTANCE-AUTOFIX.md`、`docs/D2-INDEPENDENT-REVIEW-rc2.md` 与 `MORNING-REVIEW.md`。

当前 rc.2 疾病概要已取得 Ego Lite HTTP 浏览器截图：`docs/shots/rc.2-disease-primer-http-1280.png`、`docs/shots/rc.2-disease-primer-http-390.png` 与 `docs/shots/rc.2-disease-primer.png`。其余业务页截图仍待人工。`legacy-v0.1-*` 只作旧版历史线索，不作为本次验收证据：`docs/shots/`。

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时另核验 node:sqlite 版本条件。宿主 peers 的范围仅是模板基线，请与目标 Desktop 实际依赖核对。

```bash
npm install
npm run check
npm run pack:check
npm pack
```

`npm run check` 只保证"能装"（语法 + 装包合同），第一天就该是绿的。`npm run audit` 管"还是不是家族里的一员"：版本三处一致、`lib/layout.js` 面板参数单一来源、检查链完整、文档与密钥卫生，**只看代码与文件，不看文档自述**。新项目刚生成时 audit 必然有 fail，那是待办清单；交付/发布前必须清零，存在 fail 不得发布（`npm run release:check` 一次跑完两者）。

跑的时间点：**每次改完**跑 `check`；**G2 原型确认后、写业务代码前**先跑一次 `audit`（这时缺的多是 `lib/layout.js`、`VERSION` 这类结构，越早补越便宜）；**交付/装机前**必须跑 `release:check`；**发布或投稿前**把 `npm run audit --json` 的 `xx/xx 通过 · N 失败 · M 待人工` 抄进 `docs/RELEASE.md` 的「家族一致性」一行。`✗` 是结构缺口（补齐，或在 `docs/DEV-REQUIREMENTS-<日期>.md` 写明偏离理由并由用户确认），`!` 是需人工判断的项（逐条给「已人工确认 / 确实没有」）。

先共创 SPEC 和候选数据关系，再确认 HTML 交互工作台；确认记录见 `docs/PROTOTYPE-REVIEW.md`。模板骨架不是业务已确认。`npm install` 可能按 npm 策略解析 peer；勿为消警告重复打包宿主 runtime。客户端本身是单文件；引入 TS/组件库后需添加构建步骤并保留单文件导出。

本地安装入口以当前 Desktop/CLI 帮助为准。安装后按 [docs/06-VALIDATION-AND-RELEASE.md](docs/06-VALIDATION-AND-RELEASE.md) 与官方自测完成真实 UI 验收，并填写 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)。静态检查不代表已加载。

Logo 来源与使用限制见 assets/README.md。许可证、作者、仓库/发布策略由本项目维护者确认后填写；模板默认为 private/UNLICENSED。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。更新社区脚手架不会覆盖本项目；需要升级时先用相同确认配置在临时目录生成，再审阅差异。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。

## HTML先行与数据演进

业务开发前先交付HTML交互工作台原型、实际预览并由用户确认版本/hash和范围。数据设计先区分领域事实、流程状态和页面读模型，走查前端/流程变化、兼容与迁移；原型对象不直接作为表。见[规范](docs/14-HTML-AND-DATA-CONTRACT.md)。
