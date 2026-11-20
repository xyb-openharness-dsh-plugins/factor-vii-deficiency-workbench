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
- 闸口：G1 自动签认文件见 `docs/signoffs/G1-自动签认.md`，仅文档方向；用户后续已追认默认值。中国指南 PDF、NMPA 原件、维护者 triage 与本地患者证据待人工。

## M2 · 2026-11-20

- 交付物：`prototypes/v0.2` 交互原型七件套、`demo/demo-data.js` 两套合成档案、`docs/AGENT-PANE-DESIGN.md`、4 张实渲截图、`docs/PROTOTYPE-REVIEW.md`。
- 本仓疾病概要后续复验：Ego Lite 通过临时 HTTP listener 打开 `http://127.0.0.1:8124/prototypes/v0.2/index.html`，task space `6` 复现 P1–P9 为 9/9；浏览器 Back/Esc、返回/关闭、焦点与滚动、四段来源和三档布局均通过。负控注入后 P3/P5/P8 变红。证据见 `docs/EGO-PRIMER-VERIFICATION.md`、`docs/ego-primer-http-result.json`、`docs/ego-primer-selftest-http.json` 与 `docs/shots/rc.2-disease-primer-http-*.png`。这是 Ego Lite 对探针逻辑的页面复现；仓库官方 `probe-disease-primer.mjs` 进程尚未在当前受限环境独立跑通。
- EgoLite 其他交互历史证据：本仓 `http://127.0.0.1:8125/prototypes/v0.2/index.html`；十个深链 10/10，C1–C12 12/12，两套合成档案 A 2/B 13、新建临时档案 0；检索虚构样片 2/2、收藏 1、拒收 0 新写入；检查原值新增后表与图均更新，图点来源与焦点返回实测。
- 独立评审：初轮 P0=5/P1=3，修复后 P0=0/P1=0；G2 自动签认见 `docs/signoffs/G2-自动签认.md`，用户后续已追认默认值。真实候选池仍 0、生产数据库仍无写入，不能外推。
- 五件生产门禁首跑退出码均为 1：`check-data-dir` 缺生产选择器与服务端路径合同，`check-trial-chain` 检出 starter 遗留裁剪推断句，`check-patient-create` 缺生产 API/SQLite，`check-trial-snapshot` 缺快照，`check-trial-matching` 文件未落入 `scripts`。M3 起逐项解决。

## M3 · 2026-11-20

- 交付物：`schema/0001_initial.sql`、`schema/freeze-contract.md`、`scripts/check-schema.mjs`、`test/schema-isolation.test.mjs`、`docs/signoffs/G3-自动签认.md`；schema 已接入 `npm run check`，隔离反例已接入 `npm test`。
- 数据规模：19 张表、152 列；15 张个人记录表具有 `is_private`；判读类列 0 命中。冻结迁移 SHA-256 为 `ea765708719ace3e7c0ee19e8a8024fcad44671b47144363a7f6242c74eb0e81`，`PRAGMA user_version=1`。
- 正测：`node scripts/check-schema.mjs . --json` 退出 0，输出 `"tables":19,"columns":152,"pass":true`；`node scripts/check-schema-words.mjs .` 退出 0，迁移列名判读词 0、冻结合同 SHA-256 一致。
- 负测：`node scripts/check-schema.mjs . --self-test` 退出 1，只输出 `✗ C5 出现判读列：self_test_bad.risk_level` 和 `自测通过：注入的缺陷被闸门抓到`，证明 C5 真能红。另在临时 schema 删除 `care_contact.is_private` 后，checker 以 C6 失败退出 1。
- 隔离测试：`node --test test/schema-isolation.test.mjs` 退出 0，2/2 通过；跨档案记录/来源与导入批次引用被拒；私密标记随主记录同步；无来源书面计划被拒。
- 独立复核：G2 复核者曾提出四类高危问题，修复后其后续终审因 workspace credits 报错未返回；因此本条不写“独立复核已签认”。G3 自动签认仅声明 schema 合同和脚本证据，用户后续已追认默认值。
- 未验证：真实 API 事务、幂等/revision 冲突、旧库升级与恢复尚未实现；这些属于 M5，不以内存建表成功替代。

## M4 · 2026-11-20

- 交付物：`scripts/fetch-factor-vii-deficiency-trials-2026.mjs`；`research/factor-vii-deficiency/{manifest.json,trials-2026.jsonl,factor-vii-deficiency_trials_2026.sqlite,README.md}`。
- 查询口径：9 个词，覆盖中文完整名、中文常用名、拉丁字母写法、英文完整名/先天性名、`FVII deficiency`、`F7 deficiency`、`FVII`、`F7`；限定四个通道，未混入旧病种离线语料。
- 实跑结果：`node scripts/fetch-factor-vii-deficiency-trials-2026.mjs` 退出 0 并完成四件套，`records=0`、`relevant=0`、`sourceStatuses=36`。四通道均为 `FAILED`：`chinadrugtrials:CHINADRUGTRIALS_NETWORK_ERROR`；`ctv:UPSTREAM_UNKNOWN_ERROR`；`ictrp:UPSTREAM_UNKNOWN_ERROR`；`chictr_online:UPSTREAM_MCP_FAILED`。`queriedCalls=0`，FAILED 未计为“查过”。
- 沙箱外重试：自动审批拒绝，原文为 `Automatic approval review failed: Your workspace is out of credits`；命令未执行，不伪造在线成功结果。
- 对账：`node scripts/check-trial-snapshot.mjs .` 退出 0，输出 `records=0/0 sourceStatuses=36` 和 `PASS snapshot consistency: 1 snapshot(s)`；`--self-test` 退出 0，生成一组 valid fixture（0 errors）和一组故意 manifest 计数不一致 fixture（1 error），证明校验能红。`npm run check` 已移除 `--if-present`。
- 未验证：四个在线/上游通道未取得任何可查询记录；可用于 M5 的空池必须持续显示逐通道 FAILED 与“检索词命中才进池、FAILED 不算查过”，不得宣称没有研究。

## M5 · 2026-11-20

- 本地提交：`1dd4048`（M5、D1–D3 修复与 rc.2 交付证据；未推送）。
- 目录入口：DSH customFrame 顶栏「配置目录」调用 `uiWorkspace.pickDirectory()`；拿不到才尝试 `showDirectoryPicker`。客户端与 `dsh/workbench.js` 两次拒绝主目录、桌面、下载根、tmp、系统根和符号链接。真实路径写入 `app_setting`，重开回读；失败切换保留旧库。证据：`check-data-dir.mjs .` exit 0；`write-api` 的目录重开、符号链接与失败保留用例。
- 档案与记录：`POST /api/factor-vii-deficiency/subjects` 新建 `is_demo=0` 档案；八类记录走 API 与 SQLite；demo 不可修改或覆盖。更正写 `record_revision`，历史 API 返回 `[2,1]`。demo 与 SQLite 读模型的 profile/entry 字段集已加 parity 断言。证据：`check-patient-create.mjs .` exit 0；`write-api` 11/11。
- 临床试验：完整 UI 可建档、条件检索、字段对照匹配、呈现与收藏。匹配页读取真实 snapshot；local/online 分栏；四来源按固定 ID 补全，缺一条即 `FAILED/MCP_STATUS_MISSING`。无法结构化的条款显示“条目无法结构化，需人工核对”，不进入符合度分母；卡片显式显示中心数或“未提供”。saved_trial 只接受当前真实 snapshot 登记。证据：`check-trial-chain`、`check-trial-snapshot`、`check-trial-matching` 均 exit 0；`trial-line` 新增来源补全与未结构化条件反例。
- 交互修复：趋势 rail 的“显示事件与治疗节点”复选已接 change 并重绘；时间范围只保留左侧单一入口。MinerU 未知页数不再进入通过态，并写明固定 pipeline 的验收边界。品牌字改为“凝”，副标为 `NingPal · Factor VII deficiency`。
- 原生 AI：`src/client.js` 的 Panel 使用 `ownsSession(currentSession())`；`service.newSession(workspaceId)` 创建后显示原生 conversation；订阅位于 Panel 组件体内、主 return 前；无会话不 disabled；取消和失败就地提示；草稿只填入且没有 `input.submit()`/`send:true`。静态计数 `newSession=3 / subscribe=3 / ensureSession=0 / Boolean(conversation)=0`。证据：`check-agent-pane-contract.mjs .` 与 `--self-test` exit 0。
- 回归：`npm run check` exit 0，内嵌测试 19/19；`npm test` 23/23；`npm run audit` 40/40。
- 未验证：Desktop 真实目录选择器、session id 复用、取消选目录、失败提示与 AI 面板实际挂载仍需 V3；在线四通道仍为 FAILED。

## M6 · 2026-11-20

- D2 首轮独立复审为 26 通过 / 9 失败 / 21 待人工；第二轮 33/2/21；第三轮为 35 通过 / 0 失败 / 0 跳过 / 21 待人工，P0=0。三轮报告分别为 `docs/D2-INDEPENDENT-REVIEW-rc2.md`、`-r2.md`、`-r3.md`。
- D3 自动修复覆盖临床真实快照接线、四来源补全、未结构化条款、中心数缺值、rail 事件开关、MinerU 未知页数、品牌字、demo/SQLite 形状 parity 和 README/旧截图标识；修复后重跑 D1。
- 包：`release/xyb-community-factor-vii-deficiency-workbench-0.2.0-rc.2.tgz`，46 文件，SHA-256 `a0b9f5e55a57f182aed28b6e1d040ebe908309dc012807595338cf633313923a`。`dsh/`、`lib/`、`public/`、`schema/`、`demo/` 均在包内；包内 version 与 VERSION 一致；包内 33 个文本文件扫描为 0 个未替换占位符。
- 隔离装机：`factor-vii-profile-fixture` 用同一 tgz 完成 pnpm 安装和 bundle 登记；`check-profile --only factor-vii-deficiency --json` 输出 `checked=1`、1/1 通过、`version=0.2.0-rc.2`、`ui=public/`、`newSession=1/subscribe=3`。
- 目标 profile：`/Users/qinxiaoqiang/Library/Application Support/dsh-desktop/harness/profiles/web` 的 `pnpm add` 被自动审批器以 `Your workspace is out of credits` 拒绝，动作未执行。目标 profile 仍为 85 bundles，本包未登记、dependency 不存在；`check-profile` 为 `checked=0`，不能算通过。
- Desktop 未关闭或重启；AI 对话、目录选择、新建档案、取消/失败提示和重启回显均为待人工。

## M9 · 2026-11-20

- 主仓回流记录随本地提交序列保存；starter 回流本地提交 `1f14eb9`（均未推送）。
- starter `docs/LESSONS.md` 新增 L145–L151：首启不猜患者目录、realpath/符号链接校验、隐私镜像与 revision、毫秒级备份名、`demo/` 分包、按能力禁用离线控件、AI 订阅必须在 Panel 体内。
- starter `check-agent-pane-contract` 新增 Panel return 位置与无会话 disabled 反例；test 临时目录改用 `tmpdir()`，避免沙箱 EPERM。
- 回流验证：starter `npm run check` exit 0，契约自测能抓 8 条反例、订阅位置与 disabled 按钮反例；starter `npm test` 67/67、0 fail。starter 自身不使用项目型 conformance `audit` 作为交付门禁。
