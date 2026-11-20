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
