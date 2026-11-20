# 里程碑证据台账

## M0 · 2026-11-20

- 交付物：starter CLI `init` 生成 261 文件；九份病种文档见 SPEC、DEV-REQUIREMENTS、DIFF-MATRIX、PATIENT-FLOW、SCENARIOS、USER-RESEARCH、INTERACTION-DESIGN、CLINICAL-DATA、DEV-PLAN；本文件与根目录 PROGRESS。
- 认领：远端 BACKLOG R2 #17 招募中；同名开放 Issue 搜索 0；Issue #89 已创建，初次 /claim 因缺 claim 标签被机器人拒绝；自加 claim 标签后再次 /claim，机器人回「已认领」、加 claimed 标签并指派 samqin123。维护者 triage 未发生。私有仓已创建，但无发布、tag、PR。
- 初始化命令：`node bin/dsh-wb-cli.mjs init /Users/qinxiaoqiang/Downloads/factor-vii-deficiency-workbench --config /private/tmp/factor-vii-workbench-config.json`，输出 `files:261, layout:business-first`。
- 基线命令：`npm run check`，退出码 1。包静态子检查输出 `staticPass:true, errors:[]`；烟测通过；`check-agent-pane-contract` pass；`check-data-dir` 报缺 pickDirectory/showDirectoryPicker 与拒绝清单，流程在此终止。后续五件门禁不能按通过计。
- 配置接线：`cordis.patch.yml` 已注入 `config.root`；`dsh/index.js` 声明并读取 `config.root`，尚未把它用于 SQLite 数据层，不能称资料目录闭环通过。
- 未验证：患者写库、临床试验通道与快照、疾病概要本仓探针、Desktop 安装与实机、真实用户及临床审核。

## M1 · 2026-11-20

- 交付物：commit `f4a752f`；SPEC v0.2、CLINICAL-DATA v0.2、USER-RESEARCH、DIFF-MATRIX、INTERACTION-DESIGN v0.2、HVT-REVIEW v0.2。
- 医学证据：Nordic 2025 官方 HTML 1 套全文；中国指南官方通知已取得，病种 PDF 请求 403（原件 0）；NHC 页面 412；NMPA 核准说明书未取得；NHSA 企业申报 PDF 1 份/3 页，不当核准说明书。
- 用户证据：项目访谈 0、临床审核 0；公开一手叙述 4 个来源、混合方法研究摘要 1 篇，境外材料不能代表中国患者。
- 家族结构：本地两套原型逐字导航对照，本台草案六项与其合并精确重名 4/6=66.7%；仅导航字符串量测。
- 独立审查：首轮 B4，修订路径三表/HVT/匹配合同/目录合同后复审 B0/G0/W2/U3；10 个计划页面键，实际原型覆盖未测。
- 闸口：G1 自动签认文件见 `docs/signoffs/G1-自动签认.md`，仅文档方向、待晨审追认。中国指南 PDF、NMPA 原件、维护者 triage 与本地患者证据待人工。

## M2 · 2026-11-20

- 交付物：`prototypes/v0.2` 交互原型七件套、`demo/demo-data.js` 两套合成档案、`docs/AGENT-PANE-DESIGN.md`、4 张实渲截图、`docs/PROTOTYPE-REVIEW.md`。
- 本仓探针：`node scripts/probe-disease-primer.mjs --url http://127.0.0.1:8124/prototypes/v0.2/index.html` 退出 0、10/10；同 URL `--self-test` 退出 1、3 项断言失败，负控能红。
- EgoLite 浏览器：本仓 `http://127.0.0.1:8125/prototypes/v0.2/index.html`；十个深链 10/10，C1–C12 12/12，两套合成档案 A 2/B 13、新建临时档案 0；检索虚构样片 2/2、收藏 1、拒收 0 新写入；检查原值新增后表与图均更新，图点来源与焦点返回实测。
- 独立评审：初轮 P0=5/P1=3，修复后 P0=0/P1=0；G2 自动签认见 `docs/signoffs/G2-自动签认.md`，待晨审追认。真实候选池仍 0、生产数据库仍无写入，不能外推。
- 五件生产门禁首跑退出码均为 1：`check-data-dir` 缺生产选择器与服务端路径合同，`check-trial-chain` 检出 starter 遗留裁剪推断句，`check-patient-create` 缺生产 API/SQLite，`check-trial-snapshot` 缺快照，`check-trial-matching` 文件未落入 `scripts`。M3 起逐项解决。

## M3 · 2026-11-20

- 交付物：`schema/0001_initial.sql`、`schema/freeze-contract.md`、`scripts/check-schema.mjs`、`test/schema-isolation.test.mjs`、`docs/signoffs/G3-自动签认.md`；schema 已接入 `npm run check`，隔离反例已接入 `npm test`。
- 数据规模：19 张表、152 列；15 张个人记录表具有 `is_private`；判读类列 0 命中。冻结迁移 SHA-256 为 `ea765708719ace3e7c0ee19e8a8024fcad44671b47144363a7f6242c74eb0e81`，`PRAGMA user_version=1`。
- 正测：`node scripts/check-schema.mjs . --json` 退出 0，输出 `"tables":19,"columns":152,"pass":true`；`node scripts/check-schema-words.mjs .` 退出 0，迁移列名判读词 0、冻结合同 SHA-256 一致。
- 负测：`node scripts/check-schema.mjs . --self-test` 退出 1，只输出 `✗ C5 出现判读列：self_test_bad.risk_level` 和 `自测通过：注入的缺陷被闸门抓到`，证明 C5 真能红。另在临时 schema 删除 `care_contact.is_private` 后，checker 以 C6 失败退出 1。
- 隔离测试：`node --test test/schema-isolation.test.mjs` 退出 0，2/2 通过；跨档案记录/来源与导入批次引用被拒；私密标记随主记录同步；无来源书面计划被拒。
- 独立复核：G2 复核者曾提出四类高危问题，修复后其后续终审因 workspace credits 报错未返回；因此本条不写“独立复核已签认”。G3 自动签认仅声明 schema 合同和脚本证据，待晨审追认。
- 未验证：真实 API 事务、幂等/revision 冲突、旧库升级与恢复尚未实现；这些属于 M5，不以内存建表成功替代。

## M4 · 2026-11-20

- 交付物：`scripts/fetch-factor-vii-deficiency-trials-2026.mjs`；`research/factor-vii-deficiency/{manifest.json,trials-2026.jsonl,factor-vii-deficiency_trials_2026.sqlite,README.md}`。
- 查询口径：9 个词，覆盖中文完整名、中文常用名、拉丁字母写法、英文完整名/先天性名、`FVII deficiency`、`F7 deficiency`、`FVII`、`F7`；限定四个通道，未混入旧病种离线语料。
- 实跑结果：`node scripts/fetch-factor-vii-deficiency-trials-2026.mjs` 退出 0 并完成四件套，`records=0`、`relevant=0`、`sourceStatuses=36`。四通道均为 `FAILED`：`chinadrugtrials:CHINADRUGTRIALS_NETWORK_ERROR`；`ctv:UPSTREAM_UNKNOWN_ERROR`；`ictrp:UPSTREAM_UNKNOWN_ERROR`；`chictr_online:UPSTREAM_MCP_FAILED`。`queriedCalls=0`，FAILED 未计为“查过”。
- 沙箱外重试：自动审批拒绝，原文为 `Automatic approval review failed: Your workspace is out of credits`；命令未执行，不伪造在线成功结果。
- 对账：`node scripts/check-trial-snapshot.mjs .` 退出 0，输出 `records=0/0 sourceStatuses=36` 和 `PASS snapshot consistency: 1 snapshot(s)`；`--self-test` 退出 0，生成一组 valid fixture（0 errors）和一组故意 manifest 计数不一致 fixture（1 error），证明校验能红。`npm run check` 已移除 `--if-present`。
- 未验证：四个在线/上游通道未取得任何可查询记录；可用于 M5 的空池必须持续显示逐通道 FAILED 与“检索词命中才进池、FAILED 不算查过”，不得宣称没有研究。
