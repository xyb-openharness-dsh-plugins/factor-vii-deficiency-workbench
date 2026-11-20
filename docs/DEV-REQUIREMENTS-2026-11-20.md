# 开发需求与证据 v1（2026-11-20）

病种：先天性凝血因子Ⅶ缺乏症。对象是已确诊患者本人；家属代记须另行设计授权。本文记录开发约束、验证命令与证据边界，不代表患者或临床审核。

## 一、患者要完成的事

复诊前按来源整理出血事件、凝血检查原值、治疗事实、报告、医生计划和待问问题。完成结果是可回查的本机记录与可导出的复诊摘要。未知值保持未知，更正保留版本历史；本台不生成严重程度、风险或治疗建议。

## 二、不可让步的功能与证据

| 约束 | 实现 | 可执行证据 |
| --- | --- | --- |
| 顶栏真实选择资料目录，客户端与服务端均拒绝主目录、桌面、下载根和 tmp；目录持久回显 | DSH 壳调用 `uiWorkspace.pickDirectory()`，服务端复核后写 `settings.sqlite`；变更失败保留旧库 | `node scripts/check-data-dir.mjs .`；`test/write-api.test.mjs` 的目录重开与失败保留用例 |
| 新建个人档案写 SQLite，`is_demo=0`，合成示例不可覆盖 | `POST /api/factor-vii-deficiency/subjects`；八类记录均走 API 并回读 | `node scripts/check-patient-create.mjs .`；八类写入测试 8/8 |
| 临床研究四段齐全：建档、条件检索、字段对照匹配、呈现与收藏 | 原型与 DSH 业务页接入 `/trials` 和 `saved_trial`；候选池写快照日期、通道终态与“不是全库扫描” | `node scripts/check-trial-chain.mjs .`；`check-trial-snapshot`；`check-trial-matching` |
| 首页与顶栏两个入口打开同一四段疾病概要 | `primer-data.js`、`primer.js`、`primer.css`；DOM 由运行时创建为 `#disease-primer` | `node scripts/probe-disease-primer.mjs --url <本仓原型 URL>`；`check-primer-links.mjs` |
| 原生 AI 面板按归属判定会话，创建后挂载原生 conversation，草稿只填不发 | `customFrame` 壳、`ownsSession(currentSession())`、`service.newSession()`、Panel 体内订阅 | `node scripts/check-agent-pane-contract.mjs .` |

## 三、数据与隐私

事实、待确认候选、合成示例和临床试验快照分开存储。私密记录默认排除看板摘要预览、导出和 AI 上下文。患者资料目录由用户选择，源码目录不是患者目录。收藏只接受当前真实快照中的登记，虚构条目或快照未载登记必须拒绝且不产生记录。

## 四、验收边界

“通过”至少需要对应命令 exit 0 或人工观察记录。静态检查不等于装机，装包成功不等于 Desktop 加载；Desktop 实机点击、目录选择器、原生会话与实机重启回显无法由本地检查器代证。临床试验通道 `FAILED` 不计为“已查过”，相关 0 不代表没有研究。

## 五、可回退默认值（用户已追认）

| 决策 | 本轮默认 | 回退条件 |
| --- | --- | --- |
| 服务主体 | 已确诊患者本人 | 患者/家属访谈改变主体 |
| 病程范围 | 从既往资料录入到长期复诊回顾 | 临床或患者审查收窄 |
| 品牌名 | 小凝宝 | 用户提出名称 |
| 资料目录 | 初次使用时由用户选择，绝不默选 Downloads 根 | 宿主能力核验后调整交互 |
| MinerU | 仅保留显式授权设计，未接入前禁用且勾选、保存均不联网 | 取得服务、隐私与宿主证据 |
| 研究线 | 按四段完整链路规划，不以罕见病推断裁剪 | 真实采集 manifest 的终态与数字支持调整 |
| 开发级别 | 按本轮 FULL-CYCLE 独立仓推进；BACKLOG 原标 T2 | 维护者审查认领方式 |

用户已在 2026-11-20 会话中追认本节默认值。该追认只覆盖产品默认选择，不构成患者或临床审核。
